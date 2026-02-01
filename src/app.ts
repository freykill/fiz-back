import express from "express";
import cors from "cors";

import authRoutes from "./modules/auth/auth.routes";
import dotenv from "dotenv";
import categoriesRouter from "./modules/categories/categories.routes";
import transactionsRouter from "./modules/transactions/transactions.routes";
import userRoutes from "./modules/users/users.routes";

dotenv.config();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Rutas
app.use("/auth", authRoutes);
app.use("/categories", categoriesRouter);
app.use("/transactions", transactionsRouter )
app.use("/users", userRoutes);

// app.use("/users", userRoutes);

export default app;
