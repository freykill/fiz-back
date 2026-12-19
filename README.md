<div align="center">

<!--
  Logo: cuando tengas el archivo, descomenta este bloque y elimina el "# Fiz" de abajo.
  Cambia solo si defines versión clara y oscura (se adapta al tema de GitHub).
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/logo-dark.svg">
    <img src="docs/logo-light.svg" alt="Fiz" width="170">
  </picture>
-->

# Fiz

### API de finanzas personales

Backend REST para cuentas, transacciones, presupuestos y un dashboard de métricas.

![Node.js](https://img.shields.io/badge/Node.js-161616?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-161616?style=flat-square&logo=express&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-161616?style=flat-square&logo=typescript&logoColor=white)
![Sequelize](https://img.shields.io/badge/Sequelize-161616?style=flat-square&logo=sequelize&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-161616?style=flat-square&logo=postgresql&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-161616?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-161616?style=flat-square&logo=docker&logoColor=white)

</div>

<!--
  Captura del producto. Sugerido: una petición/respuesta en Postman o Insomnia,
  o un cliente consumiendo el dashboard. Coloca la imagen en docs/ y descomenta:
  <p align="center">
    <img src="docs/screenshot.png" alt="Fiz en uso" width="720">
  </p>
-->

## Sobre el proyecto

Fiz gestiona finanzas personales sobre una API REST. Registra cuentas en distintas
monedas, carga ingresos, gastos y transferencias, define presupuestos mensuales por
categoría y expone métricas agregadas en un dashboard. Está construido como un monolito
modular en Express 5 y TypeScript, con Sequelize sobre PostgreSQL y autenticación JWT
con refresh tokens rotativos.

## Características

- **Autenticación JWT** — Access token de 15 min y refresh de 7 días, rotado en cada uso y almacenado con hash SHA-256.
- **Aislamiento por usuario** — Cada consulta está acotada al usuario autenticado; nadie accede a datos de otro.
- **Integridad de saldos** — El balance de cada cuenta se muta de forma atómica dentro de transacciones de base de datos; editar o borrar revierte el efecto anterior antes de aplicar el nuevo.
- **Presupuestos** — Límites mensuales por categoría de gasto, con gasto real y porcentaje de avance.
- **Dashboard** — Resumen general, gastos e ingresos por categoría, evolución mensual y variación porcentual.
- **Reglas de dominio** — Transferencias con misma moneda y sin categoría, categoría coherente con el tipo de movimiento y nombres únicos por usuario; respaldadas por restricciones en la base de datos.
- **Endurecimiento** — Helmet, CORS por allowlist, rate limiting en las rutas de autenticación y un manejador de errores que no filtra detalles internos.
- **Validación de entorno** — El servidor no arranca si falta una variable o si ambos secretos JWT coinciden.

## Stack

| Capa          | Tecnologías              |
| ------------- | ------------------------ |
| Runtime       | Node.js 20               |
| Framework     | Express 5                |
| Lenguaje      | TypeScript               |
| ORM           | Sequelize 6              |
| Base de datos | PostgreSQL               |
| Autenticación | JSON Web Tokens, bcryptjs |
| Contenedor    | Docker                   |

## Instalación

Requisitos: Node.js 20+ y PostgreSQL 13+ en ejecución.

```bash
git clone https://github.com/usuario/fiz.git
cd fiz
npm install

# Configuración: copia el ejemplo y completa credenciales y secretos
cp .env.example .env

# Servidor de desarrollo con recarga en caliente
npm run dev
```

La API queda en `http://localhost:3000`. Estado del servicio en `GET /health`.

## Scripts

| Comando         | Descripción                                            |
| --------------- | ------------------------------------------------------ |
| `npm run dev`   | Desarrollo con ts-node-dev y recarga en caliente.      |
| `npm run build` | Compila TypeScript a `dist/`.                          |
| `npm start`     | Ejecuta la salida compilada (`dist/server.js`).        |

## Estructura

```
src/
├── app.ts          # App Express y middleware global (helmet, cors, rutas)
├── server.ts       # Valida entorno, conecta a la BD y levanta el servidor
├── config/         # Variables de entorno y conexión Sequelize
├── middlewares/    # authMiddleware: verifica el JWT y expone req.user
├── models/         # Modelos Sequelize, una tabla por archivo (prefijo fiz_)
├── modules/        # Features autocontenidas: routes + controller + service
│                   #   auth · users · accounts · categories · transactions
│                   #   budgets · dashboard
├── utils/          # ApiResponse, AppError, validación y helpers de query
└── types/          # Tipos compartidos
```

## Despliegue

Imagen Docker multi-stage (deps → build → runner): corre como usuario sin privilegios,
incluye solo `dist/` y dependencias de producción, y trae healthcheck sobre `/health`.

```bash
docker build -t fiz-back .
docker run --rm -p 3000:3000 --env-file .env fiz-back
```

### Despliegue automático (GitHub Actions + runner self-hosted)

Cada servidor tiene su propio runner, identificado por una etiqueta, y un workflow por rama:

| Rama      | Workflow          | Servidor (etiqueta del runner) | Entorno    |
| --------- | ----------------- | ------------------------------ | ---------- |
| `develop` | `deploy-dev.yml`  | homelab (`homelab`)            | Desarrollo |
| `main`    | `deploy-prod.yml` | VPS (`vps`)                    | Producción |

Ambos usan el mismo `compose.yml`. También se pueden lanzar a mano desde la pestaña
**Actions → Run workflow**.

Convención en cada servidor (los secretos nunca pasan por GitHub):

- Las variables de `.env.example` van en `/srv/apps/fiz-back/.env`, con valores propios de ese servidor.
- Existe la red de Docker `backend`, compartida con PostgreSQL (`DB_HOST` = nombre del contenedor de la base).
- La app **no publica puertos** en el servidor. Un proxy Caddy (`/srv/apps/proxy`, en la misma red `backend`) la
  alcanza como `fiz-back:3000` y la expone en la ruta `/fiz`; Cloudflare Tunnel apunta al proxy. Por ejemplo,
  `https://api-dev.egeek.shop/fiz/health` llega a `/health` del backend (el proxy recorta el prefijo).

El esquema de la base no se crea solo (no hay `sync`, migraciones ni seeds):
hay que aplicarlo a mano con `psql` antes del primer arranque.

<div align="center">
<sub>Desarrollado por <b>Ivan Díaz</b></sub>
</div>
