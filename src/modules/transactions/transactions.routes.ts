import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import {
  createTransactionController,
  getTransactionsByUserController,
  getTransactionByIdController,
  updateTransactionController,
  deleteTransactionController,
} from "./transactions.controller";

const transactionsRoutes = Router();

// Crear transacción
transactionsRoutes.post("/", authMiddleware, createTransactionController);

// Listar transacciones por usuario
transactionsRoutes.get("/", authMiddleware, getTransactionsByUserController);

// Obtener transacción por ID
transactionsRoutes.get("/:id", authMiddleware, getTransactionByIdController);

// Actualizar transacción
transactionsRoutes.put("/:id", authMiddleware, updateTransactionController);

// Eliminar transacción
transactionsRoutes.delete("/:id", authMiddleware, deleteTransactionController);

export default transactionsRoutes;
