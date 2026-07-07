# Fiz Backend API

Documentación completa del backend de finanzas personales **Fiz**.

**Stack:** Express 5 · TypeScript · Sequelize · PostgreSQL · JWT

**Última actualización:** 2026-07-06

---

## Índice

1. [Base URL y cómo consumir la API](#base-url-y-cómo-consumir-la-api)
2. [Autenticación](#autenticación)
3. [Formato de respuesta y códigos de estado](#formato-de-respuesta-y-códigos-de-estado)
4. [Paginación, filtros y orden](#paginación-filtros-y-orden)
5. [Modelos](#modelos)
6. [Reglas de negocio](#reglas-de-negocio)
7. [Endpoints](#endpoints)
   - [Health](#health) · [Auth](#auth) · [Users](#users) · [Accounts](#accounts) · [Categories](#categories) · [Transactions](#transactions) · [Budgets](#budgets) · [Dashboard](#dashboard)
8. [Guía rápida: flujo típico](#guía-rápida-flujo-típico)
9. [Variables de entorno](#variables-de-entorno)
10. [Base de datos](#base-de-datos)

---

## Base URL y cómo consumir la API

```txt
http://localhost:3000          (desarrollo)
http://<host>:3000             (producción: contenedor Docker fiz-backend)
```

Todas las peticiones con body usan JSON:

```http
Content-Type: application/json
```

Los endpoints privados requieren además:

```http
Authorization: Bearer <accessToken>
```

Ejemplo genérico con `curl`:

```bash
curl -X POST http://localhost:3000/transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"type":"EXPENSE","amount":25.5,"idAccount":1,"transactionDate":"2026-07-06"}'
```

Ejemplo con `fetch` (frontend):

```js
const res = await fetch("http://localhost:3000/transactions", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  },
  body: JSON.stringify({
    type: "EXPENSE",
    amount: 25.5,
    idAccount: 1,
    transactionDate: "2026-07-06",
  }),
});
const json = await res.json(); // { success, message, data? }
```

---

## Autenticación

Flujo basado en dos tokens JWT:

| Token | Vida útil | Uso |
|---|---|---|
| `accessToken` | **15 minutos** | Header `Authorization: Bearer ...` en cada request privado |
| `refreshToken` | **7 días** | Solo para `POST /auth/refresh` y `POST /auth/logout` |

**Rotación de refresh token:** cada llamada a `/auth/refresh` invalida el refresh token usado y devuelve **uno nuevo**. El cliente DEBE reemplazar el que tenía guardado. Si se usa un refresh token viejo/revocado la respuesta es `401`.

Los refresh tokens se guardan **hasheados (SHA-256)** en la tabla de sesiones: nunca viajan ni se almacenan en claro del lado del servidor.

**Rate limiting (por IP):**

| Rutas | Límite | Al excederse |
|---|---|---|
| `/auth/register`, `/auth/login` | 20 requests / 15 min | `429` `"Too many attempts, try again later"` |
| `/auth/refresh` | 60 requests / 15 min | `429` |

**Flujo recomendado del cliente:**

1. `POST /auth/login` → guardar `accessToken` y `refreshToken`.
2. Usar `accessToken` en cada request.
3. Si un request devuelve `401` con `"Invalid token"` → `POST /auth/refresh` → guardar ambos tokens nuevos → reintentar.
4. Si el refresh devuelve `401` → sesión muerta, volver al login.
5. Al cerrar sesión: `POST /auth/logout` con el refresh token.

---

## Formato de respuesta y códigos de estado

Todas las respuestas (éxito y error) tienen la misma envoltura:

```json
{ "success": true,  "message": "Mensaje", "data": {} }
```

```json
{ "success": false, "message": "Detalle del error" }
```

### Códigos de estado

| Código | Cuándo |
|---|---|
| `200` | Operación exitosa |
| `201` | Recurso creado (`POST /accounts`, `/categories`, `/transactions`, `/budgets`) |
| `400` | Validación o regla de negocio incumplida (el `message` dice exactamente qué) |
| `401` | Sin token, token inválido/vencido, credenciales incorrectas, refresh token inválido |
| `403` | Usuario deshabilitado (`status` ≠ `'A'`) |
| `404` | Recurso inexistente **o de otro usuario** (no se distingue, a propósito), o ruta no registrada |
| `429` | Rate limit excedido |
| `500` | Error interno. El `message` es siempre `"Internal server error"` — el detalle queda solo en los logs del servidor, nunca se expone al cliente |

Notas:

- Un body con JSON malformado responde `400` `"Invalid JSON body"`.
- Una ruta inexistente responde `404` `"Route not found"` (en JSON, no HTML).
- Los mensajes de error de negocio/validación están en inglés (ej. `"amount must be greater than 0"`); algunos mensajes de éxito están en español. El frontend debe usar `success` + código HTTP para la lógica, no el texto.

### ⚠️ Montos como string

Sequelize devuelve las columnas `NUMERIC` como **string** (`"balance": "1000.00"`, `"amount": "25.50"`) en los endpoints CRUD. Convertir con `Number()` en el cliente. Excepción: los endpoints de **dashboard** y **budgets** ya devuelven números.

---

## Paginación, filtros y orden

Los listados (`GET /accounts`, `/categories`, `/transactions`) aceptan:

| Query param | Default | Notas |
|---|---|---|
| `page` | `1` | Mínimo 1 |
| `limit` | `20` | Máximo **100** (se recorta en silencio) |
| `sortBy` | según módulo | Solo campos de la lista permitida del módulo; otro valor usa el default |
| `sortOrder` | `DESC` | `ASC` o `DESC` |
| `search` | — | Búsqueda parcial case-insensitive (nombre o descripción según módulo) |

Respuesta paginada:

```json
{
  "success": true,
  "message": "Transacciones",
  "data": {
    "items": [],
    "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 }
  }
}
```

---

## Modelos

Los campos de la API van en **camelCase**; en la BD en snake_case.

### User — `fiz_users`

| Campo API | BD | Tipo | Notas |
|---|---|---|---|
| `idUser` | `id_user` | integer | PK |
| `name` | `name` | string(50) | Requerido |
| `email` | `email` | string(100) | Único, se normaliza a minúsculas |
| `passwordHash` | `password_hash` | string(255) | bcrypt — nunca se devuelve en la API |
| `createdAt` / `updatedAt` | — | timestamp | |
| `lastLoginAt` | `last_login_at` | timestamp | Se actualiza en cada login |
| `status` | `status` | string(2) | `'A'` activo, `'I'` inactivo (bloquea login con `403`) |

### Account — `fiz_accounts`

| Campo API | BD | Tipo | Notas |
|---|---|---|---|
| `idAccount` | `id_account` | integer | PK |
| `name` | `name` | string(100) | Requerido, **único por usuario** |
| `type` | `type` | string(20) | Libre (ej. `BANK`, `CASH`, `CARD`), se normaliza a MAYÚSCULAS |
| `balance` | `balance` | decimal(14,2) | Saldo persistido; lo mueven las transacciones |
| `currency` | `currency` | string(3) | Código ISO 4217, default `USD` |
| `createdAt` / `updatedAt` | — | timestamp | |
| `idUser` | `id_user` | integer | FK propietario |

### Category — `fiz_categories`

| Campo API | BD | Tipo | Notas |
|---|---|---|---|
| `idCategory` | `id_category` | integer | PK |
| `name` | `name` | string(100) | Requerido, **único por usuario** |
| `type` | `type` | string(10) | `INCOME` o `EXPENSE` |
| `color` | `color` | string(20) | Hex opcional (`#4caf50` o `#4cf`) |
| `createdAt` | `created_at` | timestamp | |
| `idUser` | `id_user` | integer | FK propietario |

Al registrarse, cada usuario recibe **10 categorías default** (2 INCOME, 8 EXPENSE) con colores.

### Transaction — `fiz_transactions`

| Campo API | BD | Tipo | Notas |
|---|---|---|---|
| `idTransaction` | `id_transaction` | integer | PK |
| `type` | `type` | string(10) | `INCOME`, `EXPENSE` o `TRANSFER` |
| `amount` | `amount` | decimal(14,2) | > 0, máx `999999999999.99`, se redondea a 2 decimales |
| `description` | `description` | string(255) | Opcional (`null`/`""` la limpia) |
| `transactionDate` | `transaction_date` | timestamp | Fecha del movimiento |
| `createdAt` | `created_at` | timestamp | |
| `idUser` | `id_user` | integer | FK propietario |
| `idAccount` | `id_account` | integer | Cuenta origen |
| `idAccountTo` | `id_account_to` | integer/null | Cuenta destino — **solo** `TRANSFER` |
| `idCategory` | `id_category` | integer/null | **Nunca** en `TRANSFER`; el tipo debe coincidir con `type` |

### Budget — `fiz_budgets`

| Campo API | BD | Tipo | Notas |
|---|---|---|---|
| `idBudget` | `id_budget` | integer | PK |
| `amount` | `amount` | decimal(14,2) | > 0 |
| `month` | `month` | string(7) | Formato `YYYY-MM` |
| `idCategory` | `id_category` | integer | Solo categorías **EXPENSE**; único por categoría+mes |
| `idUser` | `id_user` | integer | FK propietario |
| `createdAt` / `updatedAt` | — | timestamp | |

### Session — `fiz_user_sessions` (interno, sin endpoints propios)

Guarda los refresh tokens **hasheados** con `userAgent`, `ipAddress`, `expiresAt` y `revokedAt`. Al hacer login se limpian las sesiones vencidas/revocadas del usuario.

### Password Reset Token — `fiz_password_reset_tokens` (interno, flujo deshabilitado)

Las rutas `/auth/forgot-password` y `/auth/reset-password` existen en el código pero están **deshabilitadas** (requieren envío de email, no implementado).

---

## Reglas de negocio

**Aislamiento por usuario.** Toda consulta filtra por el `idUser` del token. Un recurso de otro usuario responde `404` (indistinguible de inexistente).

**Efectos sobre balances.** Cada transacción mueve el balance persistido de la(s) cuenta(s) de forma atómica (transacción de BD):

| Tipo | Efecto |
|---|---|
| `INCOME` | `+amount` en `idAccount` |
| `EXPENSE` | `-amount` en `idAccount` |
| `TRANSFER` | `-amount` en `idAccount`, `+amount` en `idAccountTo` |

- **Crear** aplica el efecto. **Eliminar** lo revierte. **Editar** revierte el efecto viejo y aplica el nuevo (incluye mover entre cuentas).
- Las transferencias **no cuentan** como ingreso ni gasto en dashboard/presupuestos.

**Coherencia de datos (validado en código y con constraints en la BD):**

- Transferencias: `idAccountTo` obligatorio, distinto del origen, del mismo usuario y con **la misma moneda** (no hay conversión de divisas). No llevan categoría.
- La categoría de una transacción debe ser del **mismo tipo** (`INCOME`/`EXPENSE`) que la transacción.
- Presupuestos solo sobre categorías `EXPENSE` (uno por categoría y mes).
- Nombres de cuentas y de categorías **únicos por usuario**.
- No se puede cambiar el `type` de una categoría que ya tiene transacciones o presupuestos.
- Los montos se redondean a 2 decimales al entrar (enviar `50.559` guarda `50.56`).

**Borrados:**

- Eliminar una **categoría** no borra transacciones: quedan con `idCategory: null`. Sus presupuestos se borran (cascade en BD).
- Eliminar una **cuenta** borra sus transacciones, incluidas las transferencias que la tienen como destino. ⚠️ El efecto de esas transferencias sobre la otra cuenta **no se revierte** (decisión de diseño: el dinero realmente entró/salió de la cuenta sobreviviente).
- Eliminar una **transacción** siempre revierte su efecto en balances.

---

## Endpoints

### Health

#### GET `/health` — público

Healthcheck para Docker/monitoreo. Responde `200` `{"ok": true}`.

---

### Auth

#### POST `/auth/register` — público, rate limit 20/15min

Crea un usuario con sus 10 categorías default (operación atómica).

Validaciones: `name` requerido ≤50 · `email` válido ≤100 (se normaliza a minúsculas) y no registrado · `password` 8–72 caracteres.

```json
// Request
{ "name": "Freddy", "email": "freddy@example.com", "password": "secret123" }

// Response 200
{
  "success": true,
  "message": "User registered successfully",
  "data": { "id_user": 1, "name": "Freddy", "email": "freddy@example.com" }
}
```

> Nota: este endpoint devuelve `id_user` (snake_case), a diferencia del resto de la API.

Errores: `400` (`"Invalid email"`, `"Email already exists"`, `"Password must be between 8 and 72 characters"`, `"Name is required (max 50 characters)"`) · `429`.

#### POST `/auth/login` — público, rate limit 20/15min

```json
// Request
{ "email": "freddy@example.com", "password": "secret123" }

// Response 200
{
  "success": true,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "users": { "idUser": 1, "name": "Freddy", "email": "freddy@example.com" }
  }
}
```

> Nota: la clave del usuario es `users` (plural).

Errores: `401` `"Invalid credentials"` (email o password incorrectos, sin distinguir) · `403` `"User account is disabled"` · `429`.

#### POST `/auth/refresh` — público, rate limit 60/15min

**Rota el token:** el refresh usado queda inválido y se entrega uno nuevo. Guardar **ambos** tokens de la respuesta.

```json
// Request
{ "refreshToken": "eyJ..." }

// Response 200
{
  "success": true,
  "message": "Token refreshed",
  "data": { "accessToken": "eyJ...", "refreshToken": "eyJ..." }
}
```

Errores: `401` `"Invalid refresh token"` (vencido, revocado, ya rotado o desconocido) · `429`.

#### POST `/auth/logout` — público (el refresh token ES la credencial)

Revoca la sesión del refresh token.

```json
// Request
{ "refreshToken": "eyJ..." }

// Response 200
{ "success": true, "message": "Logout successful" }
```

Errores: `401` `"Invalid refresh token"`.

---

### Users

#### GET `/users/me` — privado

```json
// Response 200
{
  "success": true,
  "message": "OK",
  "data": { "idUser": 1, "name": "Freddy", "email": "freddy@example.com" }
}
```

#### PUT `/users/me` — privado

Actualización parcial: enviar solo lo que cambia (`name` y/o `email`).

```json
// Request
{ "name": "Freddy Actualizado", "email": "freddy2@example.com" }

// Response 200
{
  "success": true,
  "message": "Perfil actualizado",
  "data": { "idUser": 1, "name": "Freddy Actualizado", "email": "freddy2@example.com" }
}
```

Errores: `400` (`"Invalid email"`, `"Email already exists"`, `"Name is required (max 50 characters)"`).

---

### Accounts

Todos privados.

#### POST `/accounts` — `201`

| Campo | Requerido | Validación |
|---|---|---|
| `name` | ✅ | ≤100, único por usuario |
| `type` | ✅ | ≤20, se guarda en MAYÚSCULAS (ej. `BANK`, `CASH`, `CARD`) |
| `balance` | — | Default `0`. Número, puede ser negativo (deudas), rango ±999 999 999 999.99 |
| `currency` | — | Default `USD`. ISO 3 letras |

```json
// Request
{ "name": "Banco Principal", "type": "BANK", "balance": 1000, "currency": "USD" }

// Response 201
{
  "success": true,
  "message": "Cuenta creada",
  "data": {
    "idAccount": 1, "name": "Banco Principal", "type": "BANK",
    "balance": 1000, "currency": "USD", "idUser": 1,
    "createdAt": "2026-07-06T22:00:00.000Z", "updatedAt": "2026-07-06T22:00:00.000Z"
  }
}
```

Errores: `400` (`"name is required (max 100 characters)"`, `"An account with that name already exists"`, `"balance must be a valid number"`, `"currency must be a 3-letter ISO code (e.g. USD, EUR, COP)"`).

#### GET `/accounts`

Query: paginación estándar + `type=BANK` + `search=ban` (por nombre).
`sortBy` permitido: `name`, `type`, `balance`, `createdAt` (default), `updatedAt`.

```json
// Response 200 — ⚠️ balance llega como string
{
  "success": true,
  "message": "Cuentas",
  "data": {
    "items": [
      { "idAccount": 1, "name": "Banco Principal", "type": "BANK",
        "balance": "1000.00", "currency": "USD", "idUser": 1,
        "createdAt": "...", "updatedAt": "..." }
    ],
    "pagination": { "page": 1, "limit": 20, "total": 1, "totalPages": 1 }
  }
}
```

#### GET `/accounts/:id`

`200` con la cuenta · `404` `"Account not found"`.

#### PUT `/accounts/:id`

Parcial: `name`, `type`, `balance` y/o `currency` (mismas validaciones del create).

⚠️ Editar `balance` a mano es un "ajuste manual": desalinea el balance del historial de transacciones. Preferir registrar una transacción.

#### DELETE `/accounts/:id`

Borra la cuenta **y todas sus transacciones** (incluidas transferencias que la tienen como destino). `200` `"Cuenta eliminada"` · `404`.

---

### Categories

Todos privados.

#### POST `/categories` — `201`

| Campo | Requerido | Validación |
|---|---|---|
| `name` | ✅ | ≤100, único por usuario |
| `type` | ✅ | `INCOME` o `EXPENSE` (acepta minúsculas, se normaliza) |
| `color` | — | Hex `#RRGGBB` o `#RGB` |

```json
// Request
{ "name": "Supermercado", "type": "EXPENSE", "color": "#00aa88" }

// Response 201
{
  "success": true,
  "message": "Categoria creada",
  "data": { "idCategory": 11, "name": "Supermercado", "type": "EXPENSE",
            "color": "#00aa88", "idUser": 1, "createdAt": "..." }
}
```

Errores: `400` (`"Ya existe una categoria con ese nombre para este usuario"`, `"type must be INCOME or EXPENSE"`, `"color must be a hex color like #4caf50"`).

#### GET `/categories`

Query: paginación estándar + `type=EXPENSE` + `search=com` (por nombre).
`sortBy` permitido: `name`, `type`, `createdAt` (default).

#### GET `/categories/:id`

`200` · `404` `"Category not found"`.

#### PUT `/categories/:id`

Parcial: `name`, `type` y/o `color`. Se puede editar solo el color sin enviar el resto.

Regla: si la categoría ya tiene transacciones o presupuestos, **no se puede cambiar su `type`** (`400` `"Cannot change the type of a category that has transactions"` / `"...budgets"`).

#### DELETE `/categories/:id`

Las transacciones que la usaban quedan con `idCategory: null`; sus presupuestos se borran. `200` · `404`.

---

### Transactions

Todos privados.

#### POST `/transactions` — `201`

| Campo | Requerido | Validación |
|---|---|---|
| `type` | ✅ | `INCOME`, `EXPENSE` o `TRANSFER` |
| `amount` | ✅ | > 0, máx 999 999 999 999.99, se redondea a 2 decimales |
| `idAccount` | ✅ | Cuenta del usuario |
| `transactionDate` | ✅ | Fecha válida (`"2026-07-06"` o ISO completo) |
| `description` | — | ≤255 |
| `idAccountTo` | solo `TRANSFER` | Cuenta del usuario, ≠ origen, **misma moneda** |
| `idCategory` | — (nunca en `TRANSFER`) | Categoría del usuario **del mismo tipo** que la transacción |

```json
// Gasto
{ "type": "EXPENSE", "amount": 25.5, "description": "Almuerzo",
  "transactionDate": "2026-07-06", "idAccount": 1, "idCategory": 3 }

// Transferencia
{ "type": "TRANSFER", "amount": 100, "idAccount": 1, "idAccountTo": 2,
  "transactionDate": "2026-07-06", "description": "Retiro cajero" }
```

```json
// Response 201 — amount llega como número en el create
{
  "success": true,
  "message": "Transaccion creada",
  "data": {
    "idTransaction": 1, "type": "EXPENSE", "amount": 25.5,
    "description": "Almuerzo", "transactionDate": "2026-07-06T00:00:00.000Z",
    "idUser": 1, "idAccount": 1, "idAccountTo": null, "idCategory": 3,
    "createdAt": "..."
  }
}
```

Errores `400` más comunes: `"type must be INCOME, EXPENSE or TRANSFER"` · `"amount must be greater than 0"` · `"amount is too large"` · `"transactionDate must be a valid date"` · `"idAccountTo must be a different account"` · `"Both accounts must have the same currency"` · `"idCategory must be a EXPENSE category"`. `404` si la cuenta/categoría no es del usuario.

#### GET `/transactions`

Query: paginación estándar +

```txt
type=EXPENSE            INCOME | EXPENSE | TRANSFER
idAccount=1             incluye transferencias RECIBIDAS por esa cuenta
idCategory=2            idCategory=null → sin categoría
startDate=2026-07-01    filtra por transactionDate
endDate=2026-07-31
search=almuerzo         busca en description
```

`sortBy` permitido: `transactionDate` (default), `createdAt`, `amount`, `type`.

⚠️ En el listado `amount` llega como **string** (`"25.50"`).

#### GET `/transactions/:id`

`200` · `404` `"Transaction not found"`.

#### PUT `/transactions/:id`

Parcial: cualquier campo del create. El backend revierte el efecto viejo sobre los balances y aplica el nuevo (sirve para cambiar monto, tipo, cuenta, etc.).

Reglas extra: si cambia el `type`, la categoría (nueva o heredada) se revalida contra el nuevo tipo; si pasa a `TRANSFER` exige `idAccountTo` válido y la categoría queda en `null`.

#### DELETE `/transactions/:id`

Revierte el efecto en balances y borra. `200` · `404`.

---

### Budgets

Todos privados. Presupuesto mensual por categoría de gasto (uno por categoría y mes).

#### POST `/budgets` — `201`

| Campo | Requerido | Validación |
|---|---|---|
| `amount` | ✅ | > 0 |
| `month` | ✅ | `YYYY-MM` |
| `idCategory` | ✅ | Categoría **EXPENSE** del usuario, sin presupuesto ese mes |

```json
// Request
{ "amount": 400, "month": "2026-07", "idCategory": 3 }
```

Errores `400`: `"month must have the format YYYY-MM"` · `"Budgets can only be created for EXPENSE categories"` · `"A budget for that category and month already exists"`.

#### GET `/budgets?month=2026-07`

Sin `month` usa el mes actual. Devuelve cada presupuesto con el gasto real del mes (los `TRANSFER` no cuentan):

```json
{
  "success": true,
  "message": "Presupuestos",
  "data": [
    {
      "idBudget": 1, "month": "2026-07",
      "amount": 400, "spent": 150.5, "remaining": 249.5, "percentage": 38,
      "category": { "idCategory": 3, "name": "Comida", "color": "#ff9800" }
    }
  ]
}
```

#### GET `/budgets/:id` · PUT `/budgets/:id` · DELETE `/budgets/:id`

`PUT` solo acepta `{ "amount": 500 }`. `404` `"Budget not found"`.

---

### Dashboard

Todos privados. `startDate`/`endDate` opcionales (default: mes actual); fecha inválida → `400`. Aquí los montos llegan como **números**.

#### GET `/dashboard/summary?startDate=&endDate=`

```json
{
  "success": true,
  "message": "Resumen del dashboard",
  "data": {
    "totalBalance": 1500,
    "totalBalanceByCurrency": { "USD": 1349.5, "COP": 150000 },
    "monthlyIncome": 2000,
    "monthlyExpenses": 500,
    "monthlyBalance": 1500,
    "incomeChangePercent": 10,
    "expensesChangePercent": -5,
    "savingsPercent": 75
  }
}
```

- `totalBalance` suma todas las cuentas sin importar moneda → con más de una moneda usar `totalBalanceByCurrency`.
- `incomeChangePercent`/`expensesChangePercent`: variación vs el período anterior de igual duración; `null` si no hay datos previos.

#### GET `/dashboard/expenses-by-category?startDate=&endDate=`

Gastos agrupados por categoría, ordenados de mayor a menor:

```json
{
  "data": [
    { "idCategory": 3, "categoryName": "Comida", "color": "#ff9800",
      "total": 250, "percentage": 50 }
  ]
}
```

Transacciones sin categoría aparecen como `"Sin categoría"`.

#### GET `/dashboard/income-by-category?startDate=&endDate=`

Igual que el anterior pero con ingresos.

#### GET `/dashboard/recent-transactions?limit=5`

Últimas N transacciones con su categoría embebida (`category: {...} | null`). `limit` entre 1 y 100, default 5 (valores inválidos usan el default).

#### GET `/dashboard/accounts`

Todas las cuentas del usuario con `balance` numérico.

#### GET `/dashboard/monthly-evolution?startDate=&endDate=`

Para gráficos de línea/barras:

```json
{
  "data": [
    { "month": "2026-06", "income": 2000, "expense": 500 },
    { "month": "2026-07", "income": 1800, "expense": 650 }
  ]
}
```

---

## Guía rápida: flujo típico

```bash
BASE=http://localhost:3000

# 1. Registrarse
curl -s -X POST $BASE/auth/register -H "Content-Type: application/json" \
  -d '{"name":"Freddy","email":"freddy@example.com","password":"secret123"}'

# 2. Login → guardar tokens
curl -s -X POST $BASE/auth/login -H "Content-Type: application/json" \
  -d '{"email":"freddy@example.com","password":"secret123"}'
# → data.accessToken, data.refreshToken
TOKEN="<accessToken>"

# 3. Crear una cuenta
curl -s -X POST $BASE/accounts -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Banco","type":"BANK","balance":1000,"currency":"USD"}'

# 4. Ver categorías default y registrar un gasto
curl -s "$BASE/categories?type=EXPENSE" -H "Authorization: Bearer $TOKEN"
curl -s -X POST $BASE/transactions -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"type":"EXPENSE","amount":25.5,"idAccount":1,"idCategory":3,"transactionDate":"2026-07-06"}'

# 5. Dashboard del mes
curl -s $BASE/dashboard/summary -H "Authorization: Bearer $TOKEN"

# 6. Renovar tokens cuando el access venza (guardar AMBOS de la respuesta)
curl -s -X POST $BASE/auth/refresh -H "Content-Type: application/json" \
  -d '{"refreshToken":"<refreshToken>"}'
```

---

## Variables de entorno

Ver `.env.example`. El servidor **valida al arranque** y no inicia si falta alguna requerida o si los dos secretos JWT son iguales (sale con mensaje claro en consola).

| Variable | Requerida | Descripción |
|---|---|---|
| `PORT` | — | Default `3000` |
| `CORS_ORIGIN` | — | Orígenes permitidos separados por comas. Vacío = abierto (solo desarrollo) |
| `DB_NAME` `DB_USER` `DB_PASS` `DB_HOST` `DB_PORT` | ✅ | Conexión PostgreSQL |
| `JWT_SECRET` | ✅ | Firma de access tokens |
| `JWT_REFRESH_SECRET` | ✅ | Firma de refresh tokens — **distinto** de `JWT_SECRET` |

---

## Base de datos

- El esquema completo está en **`docs/schema.sql`** (fuente de verdad — el proyecto no usa migraciones y `sequelize.sync()` está deshabilitado). Aplicar sobre una base vacía:

```bash
psql -h <host> -U <user> -d <db> -f docs/schema.sql
```

- Incluye FKs con `ON DELETE CASCADE`/`SET NULL`, índices para los listados, y constraints que respaldan las reglas de negocio: tipos válidos, `amount > 0`, transfer siempre con destino y nunca con categoría, formato de moneda y de mes, nombres únicos por usuario, un presupuesto por usuario+categoría+mes, y tokens/sesiones únicos.
- Si se cambia un modelo de `src/models/`, actualizar `schema.sql` en el mismo cambio.
