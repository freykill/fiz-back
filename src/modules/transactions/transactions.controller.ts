import { Request, Response } from "express";

import * as UserService from "./transactions.service";
import {
  createTransaction,
  getTransactionsByUser,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} from "./transactions.service";

import {
  createAccount,
  getAccountsByUser,
  getAccountById,
  updateAccount,
  deleteAccount,
} from "../accounts/accounts.service";

import { ApiResponse } from "../../utils/apiResponse.helper";
import { sequelize } from "../../config/database";

// Crear transacción
export const createTransactionController = async (
  req: Request,
  res: Response,
) => {
  const t = await sequelize.transaction();
  try {
    const transaction = await createTransaction({
      type: req.body.type,
      amount: req.body.amount,
      description: req.body.description,
      transactionDate: req.body.transactionDate,
      idUser: (req as any).user.id,
      idAccount: req.body.idAccount,
      idCategory: req.body.idCategory,
    }, t);

    const account = await getAccountById(transaction.idAccount);
    // Actualizar balance de la cuenta
    const newBalance =
      transaction.type === "INCOME"
        ? Number(account.balance) + Number(transaction.amount)
        : Number(account.balance) - Number(transaction.amount);
    await updateAccount(account.idAccount, { balance: newBalance }, t);

    await t.commit();
    return res
      .status(201)
      .json(new ApiResponse(true, "Transacción creada", transaction));
  } catch (error: any) {
    await t.rollback();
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
  const t = await sequelize.transaction();
  try {
    const oldData = await getTransactionById(Number(req.params.id));

    const transaction = await updateTransaction(
      Number(req.params.id),
      req.body,
      t,
    );

    const account = await getAccountById(transaction.idAccount);

    // Revertir el efecto de la transacción anterior y aplicar la nueva
    const oldAmount = Number(oldData.amount);
    const oldType = oldData.type;

    let newBalance = Number(account.balance);

    if (oldType === "INCOME") newBalance -= oldAmount;
    if (oldType === "EXPENSE") newBalance += oldAmount;

    if (transaction.type === "INCOME") newBalance += Number(transaction.amount);
    if (transaction.type === "EXPENSE") newBalance -= Number(transaction.amount);

    await updateAccount(account.idAccount, { balance: newBalance }, t);

    await t.commit();
    return res
      .status(200)
      .json(new ApiResponse(true, "Transacción actualizada", transaction));
  } catch (error: any) {
    await t.rollback();
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Eliminar transacción
export const deleteTransactionController = async (
  req: Request,
  res: Response,
) => {
  const t = await sequelize.transaction();
  try {
    const oldData = await getTransactionById(Number(req.params.id));
    const account = await getAccountById(oldData.idAccount);

    // Revertir el efecto de la transacción en el balance
    const oldAmount = Number(oldData.amount);
    const oldType = oldData.type;

    let newBalance = Number(account.balance);

    if (oldType === "INCOME") newBalance -= oldAmount;
    if (oldType === "EXPENSE") newBalance += oldAmount;

    await updateAccount(account.idAccount, { balance: newBalance }, t);
    await deleteTransaction(Number(req.params.id), t);

    await t.commit();
    return res.status(200).json(new ApiResponse(true, "Transacción eliminada"));
  } catch (error: any) {
    await t.rollback();
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
