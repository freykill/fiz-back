# Despliegue de Fiz Backend (VPS)

Fiz corre en el VPS como **segundo backend**, detrás del **Caddy que ya usa egeek**
(no levanta su propio proxy). El deploy es automático en cada push a `main` vía el
runner self-hosted de GitHub Actions.

## Piezas

| Archivo | Rol |
|---|---|
| `Dockerfile` | Imagen multi-stage; corre como usuario `node`, con healthcheck a `/health`. |
| `.dockerignore` | Evita copiar `node_modules` local y el `.env` con secretos a la imagen. |
| `docker-compose.prod.yml` | Servicio `backend` (`fiz-back`), en `egeek-net`, publicado en `127.0.0.1:3001`. |
| `.github/workflows/deploy-backend.yml` | Pipeline: checkout → env → build → recrea contenedor → health check → prune. |

El contenedor se llama **`fiz-back`** y expone `3000` adentro. En el host solo se
publica `127.0.0.1:3001 → 3000` (para el health check del workflow); a internet
entra **por Caddy**, no por ese puerto.

## Requisitos en el VPS (una sola vez)

### 1. Archivo de entorno

Crear `/home/fabricio/envs/fiz-back.env` con las variables de producción:

```env
PORT=3000
CORS_ORIGIN=https://fiz.tudominio.com
DB_NAME=fiz_db
DB_USER=fiz_user
DB_PASS=********
DB_HOST=...        # ver nota abajo
DB_PORT=5432
JWT_SECRET=<secreto largo y aleatorio>
JWT_REFRESH_SECRET=<otro secreto distinto>
```

> El server **valida el env al arrancar**: si falta una variable requerida o si
> `JWT_SECRET` == `JWT_REFRESH_SECRET`, el contenedor no inicia (y entra en
> restart-loop). Revisá los logs con `docker logs fiz-back`.

**Nota sobre `DB_HOST`:** el valor debe ser alcanzable **desde dentro del
contenedor**. `localhost` NO sirve (apunta al propio contenedor). Opciones válidas:
la IP pública del VPS, o —si tu Postgres es un contenedor en `egeek-net`— el
**nombre de ese contenedor** (recordá conectarlo a la red una vez:
`docker network connect egeek-net <contenedor-postgres>`).

### 2. Esquema de la base (Fiz no usa migraciones)

Aplicar `docs/schema.sql` una vez sobre la base vacía:

```bash
psql -h <host> -U fiz_user -d fiz_db -f docs/schema.sql
```

Es idempotente para tablas (`CREATE TABLE IF NOT EXISTS`), pero **agregar/cambiar
constraints en tablas ya creadas requiere aplicar el `ALTER` a mano**. Cada cambio
de modelo en `src/models/` debe reflejarse en `schema.sql` en el mismo commit.

### 3. Enrutar el dominio en el Caddy de egeek

Agregar este bloque al `Caddyfile` de egeek (el mismo que ya enruta egeek-back) y
recargar Caddy:

```caddyfile
fiz.tudominio.com {
    reverse_proxy fiz-back:3000
}
```

Recargar sin downtime:

```bash
docker exec egeek-caddy caddy reload --config /etc/caddy/Caddyfile
```

Caddy y `fiz-back` se ven porque ambos están en `egeek-net`. Reemplazá
`fiz.tudominio.com` por tu dominio real y apuntá su DNS (A/AAAA) al VPS.

## Cómo desplegar

- **Automático:** push a `main`.
- **Manual:** pestaña *Actions* → *Deploy Fiz Backend* → *Run workflow*.

El workflow copia el env, construye la imagen, reemplaza el contenedor y espera a
que `/health` responda (hasta ~60s). Si no responde, falla e imprime los últimos
100 logs.

## Operación

```bash
docker logs -f fiz-back            # ver logs en vivo
docker ps --filter name=fiz-back   # estado / healthy
curl -fsS http://127.0.0.1:3001/health   # probar en el VPS
```

**Rollback:** el deploy no versiona imágenes (usa `:latest`). Para volver atrás,
hacé `git revert` del commit y push a `main` (re-dispara el deploy con el código
anterior).
