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
import { sequelize } from "../../config/database";
import { paginatedResponse, parsePagination, parseSort } from "../../utils/query.helper";

const allowedTransactionTypes = ["INCOME", "EXPENSE", "TRANSFER"] as const;
type TransactionType = (typeof allowedTransactionTypes)[number];

const getUserId = (req: Request) => (req as any).user.id as number;

const parseId = (value: unknown, fieldName: string) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(`${fieldName} must be a valid id`);
  }
  return id;
};

const parseAmount = (value: unknown, fieldName = "amount") => {
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error(`${fieldName} must be greater than 0`);
  }
  return amount;
};

const parseTransactionType = (value: unknown): TransactionType => {
  const type = String(value || "").toUpperCase();
  if (!allowedTransactionTypes.includes(type as TransactionType)) {
    throw new Error("type must be INCOME, EXPENSE or TRANSFER");
  }
  return type as TransactionType;
};

const parseTransactionDate = (value: unknown) => {
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) {
    throw new Error("transactionDate must be a valid date");
  }
  return date;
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

  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`${fieldName} must be a valid date`);
  }

  return date;
};

const validateCategoryOwnership = async (
  idCategory: unknown,
  idUser: number,
) => {
  if (idCategory === undefined || idCategory === null || idCategory === "") {
    return null;
  }

  const parsedIdCategory = parseId(idCategory, "idCategory");
  await getCategoryById(parsedIdCategory, idUser);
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
  idAccount: number,
  idUser: number,
  t: SequelizeTransaction,
) => {
  if (type !== "TRANSFER") return null;

  const idAccountTo = parseId(rawIdAccountTo, "idAccountTo");
  if (idAccountTo === idAccount) {
    throw new Error("idAccountTo must be a different account");
  }
  await getAccountById(idAccountTo, idUser, t);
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
    const transactionDate = parseTransactionDate(req.body.transactionDate);

    await getAccountById(idAccount, idUser, t);
    const idAccountTo = await resolveAccountTo(type, req.body.idAccountTo, idAccount, idUser, t);

    // Las transferencias no llevan categoría (no son ingreso ni gasto)
    const idCategory = type === "TRANSFER"
      ? null
      : await validateCategoryOwnership(req.body.idCategory, idUser);

    const transaction = await createTransaction({
      type,
      amount,
      description: req.body.description,
      transactionDate,
      idUser,
      idAccount,
      idAccountTo,
      idCategory,
    }, t);

    await applyBalanceEffects({ type, amount, idAccount, idAccountTo }, 1, t);

    await t.commit();
    return res.status(201).json(new ApiResponse(true, "Transaccion creada", transaction));
  } catch (error: any) {
    await t.rollback();
    return res.status(400).json(new ApiResponse(false, error.message));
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
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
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
  } catch (error: any) {
    return res.status(404).json(new ApiResponse(false, error.message));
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
      ? parseTransactionDate(req.body.transactionDate)
      : oldData.transactionDate;

    await getAccountById(nextIdAccount, idUser, t);

    const nextIdAccountTo = await resolveAccountTo(
      nextType,
      req.body.idAccountTo !== undefined ? req.body.idAccountTo : oldData.idAccountTo,
      nextIdAccount,
      idUser,
      t,
    );

    const nextIdCategory = nextType === "TRANSFER"
      ? null
      : (req.body.idCategory !== undefined
        ? await validateCategoryOwnership(req.body.idCategory, idUser)
        : oldData.idCategory);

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
        description: req.body.description,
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
  } catch (error: any) {
    await t.rollback();
    return res.status(400).json(new ApiResponse(false, error.message));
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
  } catch (error: any) {
    await t.rollback();
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
