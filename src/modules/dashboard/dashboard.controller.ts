import { Request, Response } from "express";
import { ApiResponse } from "../../utils/apiResponse.helper";
import {
  getDashboardSummary,
  getExpensesByCategory,
  getIncomeByCategory,
  getRecentTransactions,
  getAccountsSummary,
  getMonthlyEvolution,
} from "./dashboard.service";

// Helpers ─────────────────────────────────────────────────────────────────────

// Devuelve el primer y último día del mes actual si no se pasan fechas por query
const getDateRange = (req: Request): { startDate: Date; endDate: Date } => {
  const now = new Date();

  const startDate = req.query.startDate
    ? new Date(req.query.startDate as string)
    : new Date(now.getFullYear(), now.getMonth(), 1);

  const endDate = req.query.endDate
    ? new Date(req.query.endDate as string)
    : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  return { startDate, endDate };
};

// Controllers ─────────────────────────────────────────────────────────────────

// GET /dashboard/summary?startDate=&endDate=
export const getDashboardSummaryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getDashboardSummary(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Resumen del dashboard", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// GET /dashboard/expenses-by-category?startDate=&endDate=
export const getExpensesByCategoryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getExpensesByCategory(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Gastos por categoría", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// GET /dashboard/income-by-category?startDate=&endDate=
export const getIncomeByCategoryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getIncomeByCategory(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Ingresos por categoría", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// GET /dashboard/recent-transactions?limit=5
export const getRecentTransactionsController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const limit  = req.query.limit ? parseInt(req.query.limit as string, 10) : 5;
    const data   = await getRecentTransactions(idUser, limit);
    return res.status(200).json(new ApiResponse(true, "Transacciones recientes", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// GET /dashboard/accounts
export const getAccountsSummaryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const data   = await getAccountsSummary(idUser);
    return res.status(200).json(new ApiResponse(true, "Cuentas", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// GET /dashboard/monthly-evolution?startDate=&endDate=
export const getMonthlyEvolutionController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getMonthlyEvolution(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Evolución mensual", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
