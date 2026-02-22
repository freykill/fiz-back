import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes";
import dotenv from "dotenv";
// import categoriesRouter from "./modules/categories/categories.routes";
// import transactionsRouter from "./modules/transactions/transactions.routes";
import userRoutes from "./modules/users/users.routes";
import accountsRoutes from "./modules/accounts/accounts.routes";
import categoriesRoutes from "./modules/categories/categories.routes";
import transactionsRoutes from "./modules/transactions/transactions.routes";
import dashboardRoutes from "./modules/dashboard/dashboard.routes";

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rutas
app.use("/auth", authRoutes);
app.use("/accounts", accountsRoutes);
app.use("/categories", categoriesRoutes);
app.use("/transactions", transactionsRoutes);
app.use("/dashboard", dashboardRoutes);
app.use("/users", userRoutes);

// app.use("/users", userRoutes);

export default app;
