import { Request, Response } from "express";
import type { Transaction as SequelizeTransaction } from "sequelize";

import {
  createTransaction,
  getTransactionsByUser,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} from "./transactions.service";

import {
  getAccountById,
  adjustBalance,
} from "../accounts/accounts.service";

import { getCategoryById } from "../categories/categories.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { AppError, handleError } from "../../utils/appError";
import { sequelize } from "../../config/database";
import { parseAmount, parseDate, parseId, validateOptionalString } from "../../utils/validation";
import { paginatedResponse, parsePagination, parseSort } from "../../utils/query.helper";

const allowedTransactionTypes = ["INCOME", "EXPENSE", "TRANSFER"] as const;
type TransactionType = (typeof allowedTransactionTypes)[number];

const getUserId = (req: Request) => (req as any).user.id as number;

const parseTransactionType = (value: unknown): TransactionType => {
  const type = String(value || "").toUpperCase();
  if (!allowedTransactionTypes.includes(type as TransactionType)) {
    throw new AppError("type must be INCOME, EXPENSE or TRANSFER");
  }
  return type as TransactionType;
};

const parseOptionalId = (value: unknown, fieldName: string) => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return parseId(value, fieldName);
};

const parseOptionalDate = (value: unknown, fieldName: string) => {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return parseDate(value, fieldName);
};

// Valida propiedad Y coherencia: un gasto no puede colgar de una
// categoría INCOME (ensucia presupuestos y reportes por categoría)
const validateCategoryOwnership = async (
  idCategory: unknown,
  idUser: number,
  transactionType: TransactionType,
) => {
  if (idCategory === undefined || idCategory === null || idCategory === "") {
    return null;
  }

  const parsedIdCategory = parseId(idCategory, "idCategory");
  const category = await getCategoryById(parsedIdCategory, idUser);
  if (category.type !== transactionType) {
    throw new AppError(`idCategory must be a ${transactionType} category`);
  }
  return parsedIdCategory;
};

// ─── Efectos sobre balances ──────────────────────────────────────────
// Cada transacción se traduce en uno o dos ajustes de balance:
//   INCOME   → +amount en la cuenta
//   EXPENSE  → -amount en la cuenta
//   TRANSFER → -amount en origen, +amount en destino
// Crear aplica los efectos, borrar los revierte y editar revierte los
// viejos y aplica los nuevos.
type TransactionEffectSource = {
  type: string;
  amount: number;
  idAccount: number;
  idAccountTo?: number | null;
};

const getBalanceEffects = (tx: TransactionEffectSource) => {
  if (tx.type === "TRANSFER") {
    return [
      { idAccount: tx.idAccount, delta: -tx.amount },
      { idAccount: tx.idAccountTo!, delta: tx.amount },
    ];
  }
  const delta = tx.type === "INCOME" ? tx.amount : -tx.amount;
  return [{ idAccount: tx.idAccount, delta }];
};

const applyBalanceEffects = async (
  tx: TransactionEffectSource,
  sign: 1 | -1,
  t: SequelizeTransaction,
) => {
  for (const effect of getBalanceEffects(tx)) {
    await adjustBalance(effect.idAccount, sign * effect.delta, t);
  }
};

// Valida y resuelve la cuenta destino de una transferencia
const resolveAccountTo = async (
  type: TransactionType,
  rawIdAccountTo: unknown,
  sourceAccount: { idAccount: number; currency: string },
  idUser: number,
  t: SequelizeTransaction,
) => {
  if (type !== "TRANSFER") return null;

  const idAccountTo = parseId(rawIdAccountTo, "idAccountTo");
  if (idAccountTo === sourceAccount.idAccount) {
    throw new AppError("idAccountTo must be a different account");
  }
  const accountTo = await getAccountById(idAccountTo, idUser, t);

  // Sin conversión de divisas, transferir entre monedas distintas
  // movería el mismo número en dos monedas diferentes
  if (accountTo.currency !== sourceAccount.currency) {
    throw new AppError("Both accounts must have the same currency");
  }
  return idAccountTo;
};

export const createTransactionController = async (
  req: Request,
  res: Response,
) => {
  const t = await sequelize.transaction();

  try {
    const idUser = getUserId(req);
    const type = parseTransactionType(req.body.type);
    const amount = parseAmount(req.body.amount);
    const idAccount = parseId(req.body.idAccount, "idAccount");
    const transactionDate = parseDate(req.body.transactionDate, "transactionDate");
    const description = validateOptionalString(req.body.description, "description", 255);

    const sourceAccount = await getAccountById(idAccount, idUser, t);
    const idAccountTo = await resolveAccountTo(type, req.body.idAccountTo, sourceAccount, idUser, t);

    // Las transferencias no llevan categoría (no son ingreso ni gasto)
    const idCategory = type === "TRANSFER"
      ? null
      : await validateCategoryOwnership(req.body.idCategory, idUser, type);

    const transaction = await createTransaction({
      type,
      amount,
      description,
      transactionDate,
      idUser,
      idAccount,
      idAccountTo,
      idCategory,
    }, t);

    await applyBalanceEffects({ type, amount, idAccount, idAccountTo }, 1, t);

    await t.commit();
    return res.status(201).json(new ApiResponse(true, "Transaccion creada", transaction));
  } catch (error) {
    await t.rollback();
    return handleError(res, error);
  }
};

export const getTransactionsByUserController = async (
  req: Request,
  res: Response,
) => {
  try {
    const type = req.query.type ? parseTransactionType(req.query.type) : undefined;
    const pagination = parsePagination(req);
    const sort = parseSort(
      req,
      ["transactionDate", "createdAt", "amount", "type"],
      "transactionDate",
    );
    const idCategory = req.query.idCategory === "null"
      ? null
      : parseOptionalId(req.query.idCategory, "idCategory");

    const { rows, count } = await getTransactionsByUser(getUserId(req), {
      type,
      idAccount: parseOptionalId(req.query.idAccount, "idAccount"),
      idCategory,
      startDate: parseOptionalDate(req.query.startDate, "startDate"),
      endDate: parseOptionalDate(req.query.endDate, "endDate"),
      search: req.query.search as string | undefined,
      pagination,
      sort,
    });

    return res.status(200).json(new ApiResponse(true, "Transacciones", paginatedResponse(rows, count, pagination)));
  } catch (error) {
    return handleError(res, error);
  }
};

export const getTransactionByIdController = async (
  req: Request,
  res: Response,
) => {
  try {
    const idTransaction = parseId(req.params.id, "idTransaction");
    const transaction = await getTransactionById(idTransaction, getUserId(req));
    return res.status(200).json(new ApiResponse(true, "Transaccion", transaction));
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateTransactionController = async (
  req: Request,
  res: Response,
) => {
  const t = await sequelize.transaction();

  try {
    const idUser = getUserId(req);
    const idTransaction = parseId(req.params.id, "idTransaction");
    const oldData = await getTransactionById(idTransaction, idUser, t);

    const nextType = req.body.type !== undefined
      ? parseTransactionType(req.body.type)
      : (oldData.type as TransactionType);
    const nextAmount = req.body.amount !== undefined
      ? parseAmount(req.body.amount)
      : Number(oldData.amount);
    const nextIdAccount = req.body.idAccount !== undefined
      ? parseId(req.body.idAccount, "idAccount")
      : oldData.idAccount;
    const nextTransactionDate = req.body.transactionDate !== undefined
      ? parseDate(req.body.transactionDate, "transactionDate")
      : oldData.transactionDate;
    const nextDescription = validateOptionalString(req.body.description, "description", 255);

    const sourceAccount = await getAccountById(nextIdAccount, idUser, t);

    const nextIdAccountTo = await resolveAccountTo(
      nextType,
      req.body.idAccountTo !== undefined ? req.body.idAccountTo : oldData.idAccountTo,
      sourceAccount,
      idUser,
      t,
    );

    // Se revalida la categoría aunque venga de la transacción vieja:
    // si cambió el type, la categoría anterior puede dejar de ser válida
    const nextIdCategory = nextType === "TRANSFER"
      ? null
      : await validateCategoryOwnership(
        req.body.idCategory !== undefined ? req.body.idCategory : oldData.idCategory,
        idUser,
        nextType,
      );

    // Revertir el efecto viejo y aplicar el nuevo
    await applyBalanceEffects({
      type: oldData.type,
      amount: Number(oldData.amount),
      idAccount: oldData.idAccount,
      idAccountTo: oldData.idAccountTo,
    }, -1, t);

    const transaction = await updateTransaction(
      idTransaction,
      {
        type: nextType,
        amount: nextAmount,
        description: nextDescription,
        transactionDate: nextTransactionDate,
        idAccount: nextIdAccount,
        idAccountTo: nextIdAccountTo,
        idCategory: nextIdCategory,
      },
      t,
      idUser,
    );

    await applyBalanceEffects({
      type: nextType,
      amount: nextAmount,
      idAccount: nextIdAccount,
      idAccountTo: nextIdAccountTo,
    }, 1, t);

    await t.commit();
    return res.status(200).json(new ApiResponse(true, "Transaccion actualizada", transaction));
  } catch (error) {
    await t.rollback();
    return handleError(res, error);
  }
};

export const deleteTransactionController = async (
  req: Request,
  res: Response,
) => {
  const t = await sequelize.transaction();

  try {
    const idUser = getUserId(req);
    const idTransaction = parseId(req.params.id, "idTransaction");
    const oldData = await getTransactionById(idTransaction, idUser, t);
    await getAccountById(oldData.idAccount, idUser, t);

    await applyBalanceEffects({
      type: oldData.type,
      amount: Number(oldData.amount),
      idAccount: oldData.idAccount,
      idAccountTo: oldData.idAccountTo,
    }, -1, t);

    await deleteTransaction(idTransaction, t, idUser);

    await t.commit();
    return res.status(200).json(new ApiResponse(true, "Transaccion eliminada"));
  } catch (error) {
    await t.rollback();
    return handleError(res, error);
  }
};
