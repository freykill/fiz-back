import { Request, Response } from "express";

import * as UserService from "./transactions.service";
import {
  createTransaction,
  getTransactionsByUser,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} from "./transactions.service";
import { ApiResponse } from "../../utils/apiResponse.helper";

// Crear transacción
export const createTransactionController = async (
  req: Request,
  res: Response,
) => {
  try {
    const transaction = await createTransaction({
      type: req.body.type,
      amount: req.body.amount,
      description: req.body.description,
      transactionDate: req.body.transactionDate,
      idUser: (req as any).user.id,
      idAccount: req.body.idAccount,
      idCategory: req.body.idCategory,
    });
    return res
      .status(201)
      .json(new ApiResponse(true, "Transacción creada", transaction));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Listar transacciones por usuario
export const getTransactionsByUserController = async (
  req: Request,
  res: Response,
) => {
  try {
    const transactions = await getTransactionsByUser((req as any).user.id, req.query.type as string);
    return res
      .status(200)
      .json(new ApiResponse(true, "Transacciones", transactions));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Obtener transacción por ID
export const getTransactionByIdController = async (
  req: Request,
  res: Response,
) => {
  try {
    const transaction = await getTransactionById(Number(req.params.id));
    return res
      .status(200)
      .json(new ApiResponse(true, "Transacción", transaction));
  } catch (error: any) {
    return res.status(404).json(new ApiResponse(false, error.message));
  }
};

// Actualizar transacción
export const updateTransactionController = async (
  req: Request,
  res: Response,
) => {
  try {
    const transaction = await updateTransaction(
      Number(req.params.id),
      req.body,
    );
    return res
      .status(200)
      .json(new ApiResponse(true, "Transacción actualizada", transaction));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Eliminar transacción
export const deleteTransactionController = async (
  req: Request,
  res: Response,
) => {
  try {
    await deleteTransaction(Number(req.params.id));
    return res.status(200).json(new ApiResponse(true, "Transacción eliminada"));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
