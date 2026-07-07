import { Request, Response } from "express";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { handleError } from "../../utils/appError";
import { parseDate } from "../../utils/validation";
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
    ? parseDate(req.query.startDate, "startDate")
    : new Date(now.getFullYear(), now.getMonth(), 1);

  const endDate = req.query.endDate
    ? parseDate(req.query.endDate, "endDate")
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
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /dashboard/expenses-by-category?startDate=&endDate=
export const getExpensesByCategoryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getExpensesByCategory(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Gastos por categoría", data));
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /dashboard/income-by-category?startDate=&endDate=
export const getIncomeByCategoryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getIncomeByCategory(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Ingresos por categoría", data));
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /dashboard/recent-transactions?limit=5
export const getRecentTransactionsController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    // Clamp 1..100: un limit gigante (o NaN) no debe tumbar la consulta
    const rawLimit = parseInt(req.query.limit as string, 10);
    const limit = Math.min(Math.max(Number.isNaN(rawLimit) ? 5 : rawLimit, 1), 100);
    const data   = await getRecentTransactions(idUser, limit);
    return res.status(200).json(new ApiResponse(true, "Transacciones recientes", data));
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /dashboard/accounts
export const getAccountsSummaryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const data   = await getAccountsSummary(idUser);
    return res.status(200).json(new ApiResponse(true, "Cuentas", data));
  } catch (error) {
    return handleError(res, error);
  }
};

// GET /dashboard/monthly-evolution?startDate=&endDate=
export const getMonthlyEvolutionController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const { startDate, endDate } = getDateRange(req);
    const data = await getMonthlyEvolution(idUser, startDate, endDate);
    return res.status(200).json(new ApiResponse(true, "Evolución mensual", data));
  } catch (error) {
    return handleError(res, error);
  }
};
