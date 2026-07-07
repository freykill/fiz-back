import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import {
  createBudgetController,
  getBudgetsByUserController,
  getBudgetByIdController,
  updateBudgetController,
  deleteBudgetController,
} from "./budgets.controller";

const budgetsRoutes = Router();

// Crear presupuesto (categoría + mes + monto)
budgetsRoutes.post("/", authMiddleware, createBudgetController);

// Listar presupuestos del mes con gasto real y % de avance
budgetsRoutes.get("/", authMiddleware, getBudgetsByUserController);

// Obtener presupuesto por ID
budgetsRoutes.get("/:id", authMiddleware, getBudgetByIdController);

// Actualizar monto del presupuesto
budgetsRoutes.put("/:id", authMiddleware, updateBudgetController);

// Eliminar presupuesto
budgetsRoutes.delete("/:id", authMiddleware, deleteBudgetController);

export default budgetsRoutes;
