# Fiz Backend API

Documentacion del backend para gestion de finanzas personales. El proyecto usa Express, TypeScript, Sequelize y PostgreSQL.

## Base URL

```txt
http://localhost:3000
```

En produccion depende del host/puerto donde corra el contenedor.

## Autenticacion

Los endpoints privados usan JWT en el header:

```http
Authorization: Bearer <accessToken>
```

El `accessToken` vence en 15 minutos. El `refreshToken` vence en 7 dias y se usa para pedir un nuevo access token.

## Formato De Respuesta

Todas las respuestas usan esta estructura:

```json
{
  "success": true,
  "message": "Mensaje",
  "data": {}
}
```

En errores:

```json
{
  "success": false,
  "message": "Detalle del error"
}
```

## Paginacion, Filtros Y Orden

Los listados principales soportan:

```txt
page=1
limit=20
sortBy=createdAt
sortOrder=DESC
search=texto
```

Respuesta paginada:

```json
{
  "success": true,
  "message": "Transacciones",
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 0,
      "totalPages": 0
    }
  }
}
```

`limit` tiene maximo de 100.

## Modelos

### User

Tabla: `fiz_users`

| Campo API | Campo BD | Tipo | Descripcion |
|---|---|---|---|
| `idUser` | `id_user` | integer | ID del usuario |
| `name` | `name` | string(50) | Nombre |
| `email` | `email` | string(100) | Email unico |
| `passwordHash` | `password_hash` | string(255) | Password hasheado |
| `createdAt` | `created_at` | timestamp | Fecha de creacion |
| `updatedAt` | `updated_at` | timestamp | Fecha de actualizacion |
| `lastLoginAt` | `last_login_at` | timestamp | Ultimo login |
| `status` | `status` | string(2) | Estado del usuario |

### Account

Tabla: `fiz_accounts`

| Campo API | Campo BD | Tipo | Descripcion |
|---|---|---|---|
| `idAccount` | `id_account` | integer | ID de cuenta |
| `name` | `name` | string(100) | Nombre de cuenta |
| `type` | `type` | string(20) | Tipo de cuenta |
| `balance` | `balance` | decimal(14,2) | Saldo actual |
| `createdAt` | `created_at` | timestamp | Fecha de creacion |
| `updatedAt` | `updated_at` | timestamp | Fecha de actualizacion |
| `idUser` | `id_user` | integer | Usuario propietario |

### Category

Tabla: `fiz_categories`

| Campo API | Campo BD | Tipo | Descripcion |
|---|---|---|---|
| `idCategory` | `id_category` | integer | ID de categoria |
| `name` | `name` | string(100) | Nombre |
| `type` | `type` | string(10) | `INCOME` o `EXPENSE` |
| `color` | `color` | string(20) | Color para UI |
| `createdAt` | `created_at` | timestamp | Fecha de creacion |
| `idUser` | `id_user` | integer | Usuario propietario |

### Transaction

Tabla: `fiz_transactions`

| Campo API | Campo BD | Tipo | Descripcion |
|---|---|---|---|
| `idTransaction` | `id_transaction` | integer | ID de transaccion |
| `type` | `type` | string(10) | `INCOME` o `EXPENSE` |
| `amount` | `amount` | decimal(14,2) | Monto mayor a 0 |
| `description` | `description` | string(255) | Descripcion |
| `transactionDate` | `transaction_date` | date/timestamp | Fecha del movimiento |
| `createdAt` | `created_at` | timestamp | Fecha de creacion |
| `idUser` | `id_user` | integer | Usuario propietario |
| `idAccount` | `id_account` | integer | Cuenta afectada |
| `idCategory` | `id_category` | integer/null | Categoria |

### Session

Tabla: `fiz_user_sessions`

| Campo API | Campo BD | Tipo | Descripcion |
|---|---|---|---|
| `idSession` | `id_session` | integer | ID de sesion |
| `refreshToken` | `refresh_token` | string(255) | Token de refresco |
| `userAgent` | `user_agent` | string(255) | Navegador/app |
| `ipAddress` | `ip_address` | string(50) | IP del cliente |
| `expiresAt` | `expires_at` | timestamp | Expiracion |
| `createdAt` | `created_at` | timestamp | Creacion |
| `revokedAt` | `revoked_at` | timestamp/null | Revocacion |
| `idUser` | `id_user` | integer | Usuario |

### Password Reset Token

Tabla: `fiz_password_reset_tokens`

| Campo API | Campo BD | Tipo | Descripcion |
|---|---|---|---|
| `idToken` | `id_token` | integer | ID del token |
| `token` | `token` | string(255) | Token |
| `expiresAt` | `expires_at` | timestamp | Expiracion |
| `usedAt` | `used_at` | timestamp/null | Fecha de uso |
| `createdAt` | `created_at` | timestamp | Creacion |
| `idUser` | `id_user` | integer | Usuario |

## Auth

### POST `/auth/register`

Crea un usuario.

Body:

```json
{
  "name": "Freddy",
  "email": "freddy@example.com",
  "password": "secret123"
}
```

Response:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id_user": 1,
    "name": "Freddy",
    "email": "freddy@example.com"
  }
}
```

### POST `/auth/login`

Inicia sesion.

Body:

```json
{
  "email": "freddy@example.com",
  "password": "secret123"
}
```

Response:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "jwt",
    "refreshToken": "jwt",
    "users": {
      "idUser": 1,
      "name": "Freddy",
      "email": "freddy@example.com"
    }
  }
}
```

### POST `/auth/refresh`

Genera un nuevo access token.

Body:

```json
{
  "refreshToken": "jwt"
}
```

Response:

```json
{
  "success": true,
  "message": "Token refreshed",
  "data": {
    "accessToken": "jwt"
  }
}
```

### POST `/auth/logout`

Revoca un refresh token.

Body:

```json
{
  "refreshToken": "jwt"
}
```

Response:

```json
{
  "success": true,
  "message": "Logout successful"
}
```

## Users

### GET `/users/me`

Privado. Devuelve el usuario autenticado.

Response:

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "idUser": 1,
    "name": "Freddy",
    "email": "freddy@example.com"
  }
}
```

### PUT `/users/me`

Privado. Actualiza solo `name` y `email`.

Body:

```json
{
  "name": "Freddy Actualizado",
  "email": "freddy2@example.com"
}
```

## Accounts

### POST `/accounts`

Privado. Crea una cuenta.

Body:

```json
{
  "name": "Banco",
  "type": "BANK",
  "balance": 1000
}
```

### GET `/accounts`

Privado. Lista cuentas del usuario.

Query soportado:

```txt
page=1
limit=20
type=BANK
search=ban
sortBy=createdAt
sortOrder=DESC
```

`sortBy` permitido:

```txt
name, type, balance, createdAt, updatedAt
```

Response:

```json
{
  "success": true,
  "message": "Cuentas",
  "data": {
    "items": [
      {
        "idAccount": 1,
        "name": "Banco",
        "type": "BANK",
        "balance": "1000.00",
        "createdAt": "2026-06-08T00:00:00.000Z",
        "updatedAt": "2026-06-08T00:00:00.000Z",
        "idUser": 1
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

### GET `/accounts/:id`

Privado. Devuelve una cuenta del usuario autenticado.

### PUT `/accounts/:id`

Privado. Actualiza `name`, `type` y/o `balance`.

Body:

```json
{
  "name": "Banco Principal",
  "type": "BANK",
  "balance": 1200
}
```

### DELETE `/accounts/:id`

Privado. Elimina la cuenta del usuario y sus transacciones asociadas.

Nota: para un sistema financiero mas estricto, se puede cambiar esta regla para impedir borrar cuentas con movimientos.

## Categories

### POST `/categories`

Privado. Crea una categoria.

Body:

```json
{
  "name": "Comida",
  "type": "EXPENSE",
  "color": "#ff9900"
}
```

### GET `/categories`

Privado. Lista categorias del usuario.

Query soportado:

```txt
page=1
limit=20
type=EXPENSE
search=com
sortBy=createdAt
sortOrder=DESC
```

`sortBy` permitido:

```txt
name, type, createdAt
```

### GET `/categories/:id`

Privado. Devuelve una categoria del usuario autenticado.

### PUT `/categories/:id`

Privado. Actualiza `name`, `type` y/o `color`.

Body:

```json
{
  "name": "Supermercado",
  "type": "EXPENSE",
  "color": "#00aa88"
}
```

### DELETE `/categories/:id`

Privado. Elimina la categoria del usuario. Las transacciones del mismo usuario que usen esa categoria quedan con `idCategory: null`.

## Transactions

### POST `/transactions`

Privado. Crea una transaccion y actualiza el balance de la cuenta.

Reglas:

- `type` debe ser `INCOME` o `EXPENSE`.
- `amount` debe ser mayor a 0.
- `idAccount` debe pertenecer al usuario autenticado.
- `idCategory`, si se envia, debe pertenecer al usuario autenticado.

Body:

```json
{
  "type": "EXPENSE",
  "amount": 25.5,
  "description": "Almuerzo",
  "transactionDate": "2026-06-08",
  "idAccount": 1,
  "idCategory": 2
}
```

Efecto en balance:

- `INCOME`: suma el monto a la cuenta.
- `EXPENSE`: resta el monto a la cuenta.

### GET `/transactions`

Privado. Lista transacciones del usuario.

Query soportado:

```txt
page=1
limit=20
type=EXPENSE
idAccount=1
idCategory=2
startDate=2026-06-01
endDate=2026-06-30
search=almuerzo
sortBy=transactionDate
sortOrder=DESC
```

Para transacciones sin categoria:

```txt
idCategory=null
```

`sortBy` permitido:

```txt
transactionDate, createdAt, amount, type
```

Response:

```json
{
  "success": true,
  "message": "Transacciones",
  "data": {
    "items": [
      {
        "idTransaction": 1,
        "type": "EXPENSE",
        "amount": "25.50",
        "description": "Almuerzo",
        "transactionDate": "2026-06-08T00:00:00.000Z",
        "createdAt": "2026-06-08T00:00:00.000Z",
        "idUser": 1,
        "idAccount": 1,
        "idCategory": 2
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
}
```

### GET `/transactions/:id`

Privado. Devuelve una transaccion del usuario autenticado.

### PUT `/transactions/:id`

Privado. Actualiza una transaccion y corrige balances.

Body parcial permitido:

```json
{
  "type": "INCOME",
  "amount": 50,
  "description": "Devolucion",
  "transactionDate": "2026-06-09",
  "idAccount": 1,
  "idCategory": null
}
```

Si cambia de cuenta, el backend revierte el efecto en la cuenta anterior y aplica el nuevo efecto en la nueva cuenta.

### DELETE `/transactions/:id`

Privado. Elimina una transaccion y revierte su efecto en el balance de la cuenta.

## Dashboard

Todos los endpoints de dashboard son privados.

### GET `/dashboard/summary`

Resumen general.

Query:

```txt
startDate=2026-06-01
endDate=2026-06-30
```

Si no se envian fechas, usa el mes actual.

Response:

```json
{
  "success": true,
  "message": "Resumen del dashboard",
  "data": {
    "totalBalance": 1500,
    "monthlyIncome": 2000,
    "monthlyExpenses": 500,
    "monthlyBalance": 1500,
    "incomeChangePercent": 10,
    "expensesChangePercent": -5,
    "savingsPercent": 75
  }
}
```

### GET `/dashboard/expenses-by-category`

Gastos agrupados por categoria.

Query:

```txt
startDate=2026-06-01
endDate=2026-06-30
```

Response:

```json
{
  "success": true,
  "message": "Gastos por categoria",
  "data": [
    {
      "idCategory": 2,
      "categoryName": "Comida",
      "color": "#ff9900",
      "total": 250,
      "percentage": 50
    }
  ]
}
```

### GET `/dashboard/income-by-category`

Ingresos agrupados por categoria.

### GET `/dashboard/recent-transactions`

Ultimas transacciones.

Query:

```txt
limit=5
```

### GET `/dashboard/accounts`

Lista cuentas con `balance` convertido a numero.

### GET `/dashboard/monthly-evolution`

Evolucion mensual de ingresos y gastos.

Query:

```txt
startDate=2026-01-01
endDate=2026-12-31
```

Response:

```json
{
  "success": true,
  "message": "Evolucion mensual",
  "data": [
    {
      "month": "2026-06",
      "income": 2000,
      "expense": 500
    }
  ]
}
```

## Variables De Entorno

```env
DB_NAME=fiz
DB_USER=egeek
DB_PASS=egeek_password
DB_HOST=192.168.0.108
DB_PORT=5432
JWT_SECRET=stsyafsdkiw_secret
JWT_SECRET_PUBLIC=stsyafsdkiw_public
JWT_REFRESH_SECRET=stsyafsdkiw_refresh
```

## Reglas De Negocio Principales

- Un usuario solo puede ver, crear, editar o borrar sus propios recursos.
- Las cuentas mantienen un balance persistido.
- Crear una transaccion actualiza el balance de la cuenta.
- Editar una transaccion revierte el efecto anterior y aplica el nuevo.
- Mover una transaccion entre cuentas corrige ambos balances.
- Eliminar una transaccion revierte su efecto.
- Eliminar una categoria no borra transacciones; deja `idCategory` en `null`.
- Eliminar una cuenta actualmente borra sus transacciones asociadas.

## Notas Pendientes Recomendadas

- Agregar migraciones formales para crear tablas, constraints e indices.
- Agregar foreign keys entre usuarios, cuentas, categorias y transacciones.
- Agregar tests de balance para crear, editar, mover y borrar transacciones.
- Decidir si se permite borrar cuentas con movimientos o si debe bloquearse.
- Agregar validacion formal con una libreria tipo Zod/Joi si el proyecto crece.

---

## Actualizacion Julio 2026

Cambios nuevos del backend. Lo anterior del documento sigue vigente salvo lo indicado aca.

### Cambios que afectan al frontend (breaking)

1. **`POST /auth/refresh` ahora rota el refresh token.** La respuesta incluye `refreshToken` nuevo ademas de `accessToken`. El cliente DEBE guardar el nuevo y descartar el viejo (el anterior queda invalido).

```json
{
  "success": true,
  "message": "Token refreshed",
  "data": { "accessToken": "...", "refreshToken": "..." }
}
```

2. **Validaciones nuevas en auth**: password de 8 a 72 caracteres, email con formato valido (se normaliza a minusculas), nombre requerido (max 50). `PUT /users/me` valida que el email nuevo no este en uso.

3. **Rate limiting**: `/auth/login` y `/auth/register` permiten 20 intentos por IP cada 15 minutos (HTTP 429 al excederse).

### Multi-moneda

`Account` tiene campo `currency` (codigo ISO de 3 letras, default `"USD"`). Se acepta en `POST /accounts` y `PUT /accounts/:id`.

`GET /dashboard/summary` ahora incluye `totalBalanceByCurrency`:

```json
{
  "totalBalance": 1849.5,
  "totalBalanceByCurrency": { "USD": 1349.5, "EUR": 500 }
}
```

`totalBalance` suma todas las cuentas sin importar moneda (usar `totalBalanceByCurrency` si hay mas de una).

### Transferencias entre cuentas

`POST /transactions` acepta `type: "TRANSFER"` con `idAccountTo` (cuenta destino, obligatoria y distinta de `idAccount`). Resta de la cuenta origen y suma a la destino. Las transferencias no llevan categoria y NO cuentan como ingreso ni gasto en el dashboard.

```json
{
  "type": "TRANSFER",
  "amount": 100,
  "idAccount": 1,
  "idAccountTo": 2,
  "transactionDate": "2026-07-03",
  "description": "Retiro cajero"
}
```

El filtro `GET /transactions?idAccount=X` incluye tambien las transferencias recibidas por esa cuenta.

### Presupuestos: `/budgets`

Presupuesto mensual por categoria (un presupuesto por categoria y mes).

- `POST /budgets` — body: `{ "amount": 400, "month": "2026-07", "idCategory": 3 }`
- `GET /budgets?month=2026-07` — por defecto el mes actual. Devuelve cada presupuesto con el gasto real:

```json
[
  {
    "idBudget": 1,
    "month": "2026-07",
    "amount": 400,
    "spent": 150.5,
    "remaining": 249.5,
    "percentage": 38,
    "category": { "idCategory": 3, "name": "Comida", "color": "#ff9800" }
  }
]
```

- `GET /budgets/:id`, `PUT /budgets/:id` (solo `amount`), `DELETE /budgets/:id`.

### Otros

- **Categorias por defecto**: al registrarse, el usuario recibe 10 categorias iniciales (2 de ingreso, 8 de gasto) con colores.
- **`GET /health`**: healthcheck publico, responde `{ "ok": true }`.
- **`CORS_ORIGIN`** (env, opcional): lista de origenes permitidos separados por comas. Vacio = abierto (solo desarrollo).
- **Category `type`** ahora se valida: solo `INCOME` o `EXPENSE`.
- El esquema completo de la base esta en `docs/schema.sql` (fuente de verdad, incluye FKs, CHECKs e indices).
