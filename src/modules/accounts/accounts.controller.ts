import { Request, Response } from "express";

import * as UserService from "./accounts.service";
import {
  createAccount,
  getAccountsByUser,
  getAccountById,
  updateAccount,
  deleteAccount,
} from "./accounts.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { paginatedResponse, parsePagination, parseSort } from "../../utils/query.helper";


// Crear cuenta
export const createAccountController = async (req: Request, res: Response) => {
  try {
    const account = await createAccount({
      name: req.body.name,
      type: req.body.type,
      balance: req.body.balance,
      currency: req.body.currency,
      idUser: (req as any).user.id,
    });
    return res.status(201).json(new ApiResponse(true, "Cuenta creada", account));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Listar cuentas por usuario
export const getAccountsByUserController = async (req: Request, res: Response) => {
  try {
    const pagination = parsePagination(req);
    const sort = parseSort(req, ["name", "type", "balance", "createdAt", "updatedAt"], "createdAt");
    const { rows, count } = await getAccountsByUser((req as any).user.id, {
      type: req.query.type as string | undefined,
      search: req.query.search as string | undefined,
      pagination,
      sort,
    });

    return res.status(200).json(new ApiResponse(true, "Cuentas", paginatedResponse(rows, count, pagination)));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Obtener cuenta por ID
export const getAccountByIdController = async (req: Request, res: Response) => {
  try {
    const account = await getAccountById(Number(req.params.id), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Cuenta", account));
  } catch (error: any) {
    return res.status(404).json(new ApiResponse(false, error.message));
  }
};

// Actualizar cuenta
export const updateAccountController = async (req: Request, res: Response) => {
  try {
    const account = await updateAccount(Number(req.params.id), req.body, undefined, (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Cuenta actualizada", account));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Eliminar cuenta
export const deleteAccountController = async (req: Request, res: Response) => {
  try {
    await deleteAccount(Number(req.params.id), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Cuenta eliminada"));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
