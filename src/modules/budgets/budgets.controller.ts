import { Request, Response } from "express";

import {
  createBudget,
  getBudgetsByUser,
  getBudgetById,
  updateBudget,
  deleteBudget,
} from "./budgets.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { handleError } from "../../utils/appError";
import { parseAmount, parseId, validateMonth } from "../../utils/validation";

const getUserId = (req: Request) => (req as any).user.id as number;

// Crear presupuesto
export const createBudgetController = async (req: Request, res: Response) => {
  try {
    const budget = await createBudget({
      amount: parseAmount(req.body.amount),
      month: validateMonth(req.body.month),
      idCategory: parseId(req.body.idCategory, "idCategory"),
      idUser: getUserId(req),
    });
    return res.status(201).json(new ApiResponse(true, "Presupuesto creado", budget));
  } catch (error) {
    return handleError(res, error);
  }
};

// Listar presupuestos del mes con gasto real y % de avance
// GET /budgets?month=2026-07 (por defecto, el mes actual)
export const getBudgetsByUserController = async (req: Request, res: Response) => {
  try {
    const month = req.query.month
      ? validateMonth(req.query.month)
      : new Date().toISOString().slice(0, 7);

    const budgets = await getBudgetsByUser(getUserId(req), month);
    return res.status(200).json(new ApiResponse(true, "Presupuestos", budgets));
  } catch (error) {
    return handleError(res, error);
  }
};

// Obtener presupuesto por ID
export const getBudgetByIdController = async (req: Request, res: Response) => {
  try {
    const budget = await getBudgetById(parseId(req.params.id, "idBudget"), getUserId(req));
    return res.status(200).json(new ApiResponse(true, "Presupuesto", budget));
  } catch (error) {
    return handleError(res, error);
  }
};

// Actualizar monto
export const updateBudgetController = async (req: Request, res: Response) => {
  try {
    const budget = await updateBudget(
      parseId(req.params.id, "idBudget"),
      getUserId(req),
      { amount: parseAmount(req.body.amount) },
    );
    return res.status(200).json(new ApiResponse(true, "Presupuesto actualizado", budget));
  } catch (error) {
    return handleError(res, error);
  }
};

// Eliminar presupuesto
export const deleteBudgetController = async (req: Request, res: Response) => {
  try {
    await deleteBudget(parseId(req.params.id, "idBudget"), getUserId(req));
    return res.status(200).json(new ApiResponse(true, "Presupuesto eliminado"));
  } catch (error) {
    return handleError(res, error);
  }
};
