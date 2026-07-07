import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";

import { ApiResponse } from "./utils/apiResponse.helper";

import authRoutes from "./modules/auth/auth.routes";
import dotenv from "dotenv";
// import categoriesRouter from "./modules/categories/categories.routes";
// import transactionsRouter from "./modules/transactions/transactions.routes";
import userRoutes from "./modules/users/users.routes";
import accountsRoutes from "./modules/accounts/accounts.routes";
import categoriesRoutes from "./modules/categories/categories.routes";
import transactionsRoutes from "./modules/transactions/transactions.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";
import budgetsRoutes from "./modules/budgets/budgets.routes";

dotenv.config();

const app = express();

// Detrás de un reverse proxy: necesario para que req.ip y el rate
// limiting vean la IP real del cliente y no la del proxy
app.set("trust proxy", 1);

// Middlewares
app.use(helmet());

// Si CORS_ORIGIN está definido (lista separada por comas) solo se
// aceptan esos orígenes; si no, queda abierto (útil en desarrollo)
const corsOrigins = (process.env.CORS_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors(corsOrigins.length ? { origin: corsOrigins } : {}));
app.use(express.json());

// Healthcheck (para Docker / monitoreo)
app.get("/health", (_req, res) => res.json({ ok: true }));

// Rutas
app.use("/auth", authRoutes);
app.use("/accounts", accountsRoutes);
app.use("/categories", categoriesRoutes);
app.use("/transactions", transactionsRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/budgets", budgetsRoutes);
app.use("/users", userRoutes);

// 404 para rutas no registradas (en JSON, no el HTML default de Express)
app.use((_req: Request, res: Response) => {
  res.status(404).json(new ApiResponse(false, "Route not found"));
});

// Manejador global: JSON malformado en el body y cualquier error que se
// escape de los controllers. Nunca filtra detalles internos al cliente.
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json(new ApiResponse(false, "Invalid JSON body"));
  }
  console.error(err);
  return res.status(500).json(new ApiResponse(false, "Internal server error"));
});

export default app;
