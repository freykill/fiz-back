import { Request, Response } from "express";

import {
  createAccount,
  getAccountsByUser,
  getAccountById,
  updateAccount,
  deleteAccount,
} from "./accounts.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { handleError } from "../../utils/appError";
import { parseId } from "../../utils/validation";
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
  } catch (error) {
    return handleError(res, error);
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
  } catch (error) {
    return handleError(res, error);
  }
};

// Obtener cuenta por ID
export const getAccountByIdController = async (req: Request, res: Response) => {
  try {
    const account = await getAccountById(parseId(req.params.id, "idAccount"), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Cuenta", account));
  } catch (error) {
    return handleError(res, error);
  }
};

// Actualizar cuenta
export const updateAccountController = async (req: Request, res: Response) => {
  try {
    const account = await updateAccount(parseId(req.params.id, "idAccount"), req.body, undefined, (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Cuenta actualizada", account));
  } catch (error) {
    return handleError(res, error);
  }
};

// Eliminar cuenta
export const deleteAccountController = async (req: Request, res: Response) => {
  try {
    await deleteAccount(parseId(req.params.id, "idAccount"), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Cuenta eliminada"));
  } catch (error) {
    return handleError(res, error);
  }
};
