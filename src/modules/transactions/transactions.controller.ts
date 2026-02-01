import { Request, Response } from "express";
import * as TransactionService from "./transactions.service";
import { ApiResponse } from "../../utils/apiResponse.helper";

export const createTransaction = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const data = await TransactionService.createTransaction(idUser, req.body);

    return res.status(201).json(new ApiResponse(true, "Transacción creada", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const getTransactions = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const data = await TransactionService.getTransactions(idUser, req.query);

    return res.status(200).json(new ApiResponse(true, "OK", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const updateTransaction = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const idTransaction = Number(req.params.id);

    const data = await TransactionService.updateTransaction(idUser, idTransaction, req.body);

    return res.status(200).json(new ApiResponse(true, "Transacción actualizada", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};
