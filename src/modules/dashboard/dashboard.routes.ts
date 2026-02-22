import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import {
  getDashboardSummaryController,
  getExpensesByCategoryController,
  getIncomeByCategoryController,
  getRecentTransactionsController,
  getAccountsSummaryController,
  getMonthlyEvolutionController,
} from "./dashboard.controller";

const dashboardRoutes = Router();

// Resumen general: balance total, ingresos, gastos, balance mensual + variación %
// GET /dashboard/summary?startDate=2026-02-01&endDate=2026-02-28
dashboardRoutes.get("/summary", authMiddleware, getDashboardSummaryController);

// Gastos agrupados por categoría con porcentaje
// GET /dashboard/expenses-by-category?startDate=&endDate=
dashboardRoutes.get("/expenses-by-category", authMiddleware, getExpensesByCategoryController);

// Ingresos agrupados por categoría con porcentaje
// GET /dashboard/income-by-category?startDate=&endDate=
dashboardRoutes.get("/income-by-category", authMiddleware, getIncomeByCategoryController);

// Últimas N transacciones con info de categoría
// GET /dashboard/recent-transactions?limit=5
dashboardRoutes.get("/recent-transactions", authMiddleware, getRecentTransactionsController);

// Listado de cuentas con balance (número, no string)
// GET /dashboard/accounts
dashboardRoutes.get("/accounts", authMiddleware, getAccountsSummaryController);

// Evolución mensual de ingresos y gastos (para gráficos)
// GET /dashboard/monthly-evolution?startDate=2026-01-01&endDate=2026-12-31
dashboardRoutes.get("/monthly-evolution", authMiddleware, getMonthlyEvolutionController);

export default dashboardRoutes;
