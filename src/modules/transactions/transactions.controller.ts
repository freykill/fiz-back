import { Request, Response } from "express";

import {
  createTransaction,
  getTransactionsByUser,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
} from "./transactions.service";

import {
  getAccountById,
  updateAccount,
} from "../accounts/accounts.service";

import { getCategoryById } from "../categories/categories.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { sequelize } from "../../config/database";
import { paginatedResponse, parsePagination, parseSort } from "../../utils/query.helper";

const allowedTransactionTypes = ["INCOME", "EXPENSE"] as const;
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
    throw new Error("type must be INCOME or EXPENSE");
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

const toBalanceDelta = (type: string, amount: number) => {
  return type === "INCOME" ? amount : -amount;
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
    const idCategory = await validateCategoryOwnership(req.body.idCategory, idUser);
    const transactionDate = parseTransactionDate(req.body.transactionDate);

    const account = await getAccountById(idAccount, idUser, t);

    const transaction = await createTransaction({
      type,
      amount,
      description: req.body.description,
      transactionDate,
      idUser,
      idAccount,
      idCategory,
    }, t);

    const newBalance = Number(account.balance) + toBalanceDelta(type, amount);
    await updateAccount(account.idAccount, { balance: newBalance }, t);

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
      : oldData.type;
    const nextAmount = req.body.amount !== undefined
      ? parseAmount(req.body.amount)
      : Number(oldData.amount);
    const nextIdAccount = req.body.idAccount !== undefined
      ? parseId(req.body.idAccount, "idAccount")
      : oldData.idAccount;
    const nextIdCategory = req.body.idCategory !== undefined
      ? await validateCategoryOwnership(req.body.idCategory, idUser)
      : oldData.idCategory;
    const nextTransactionDate = req.body.transactionDate !== undefined
      ? parseTransactionDate(req.body.transactionDate)
      : oldData.transactionDate;

    const oldAccount = await getAccountById(oldData.idAccount, idUser, t);
    const nextAccount = await getAccountById(nextIdAccount, idUser, t);

    const oldDelta = toBalanceDelta(oldData.type, Number(oldData.amount));
    const nextDelta = toBalanceDelta(nextType, nextAmount);

    const transaction = await updateTransaction(
      idTransaction,
      {
        type: nextType,
        amount: nextAmount,
        description: req.body.description,
        transactionDate: nextTransactionDate,
        idAccount: nextIdAccount,
        idCategory: nextIdCategory,
      },
      t,
      idUser,
    );

    if (oldAccount.idAccount === nextAccount.idAccount) {
      const newBalance = Number(oldAccount.balance) - oldDelta + nextDelta;
      await updateAccount(oldAccount.idAccount, { balance: newBalance }, t);
    } else {
      const oldAccountBalance = Number(oldAccount.balance) - oldDelta;
      const nextAccountBalance = Number(nextAccount.balance) + nextDelta;
      await updateAccount(oldAccount.idAccount, { balance: oldAccountBalance }, t);
      await updateAccount(nextAccount.idAccount, { balance: nextAccountBalance }, t);
    }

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
    const account = await getAccountById(oldData.idAccount, idUser, t);

    const oldDelta = toBalanceDelta(oldData.type, Number(oldData.amount));
    const newBalance = Number(account.balance) - oldDelta;

    await updateAccount(account.idAccount, { balance: newBalance }, t);
    await deleteTransaction(idTransaction, t, idUser);

    await t.commit();
    return res.status(200).json(new ApiResponse(true, "Transaccion eliminada"));
  } catch (error: any) {
    await t.rollback();
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
