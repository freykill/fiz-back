import { Transaction } from "../../models/transactions.model";
import { Op, Transaction as SequelizeTransaction } from "sequelize";
import { AppError } from "../../utils/appError";
import type { PaginationOptions, SortOrder } from "../../utils/query.helper";

const transactionEditableFields = [
  "type",
  "amount",
  "description",
  "transactionDate",
  "idAccount",
  "idAccountTo",
  "idCategory",
] as const;

const pickTransactionPayload = (
  payload: Partial<{
    type: string;
    amount: number;
    description: string | null;
    transactionDate: Date;
    idAccount: number;
    idAccountTo: number | null;
    idCategory: number | null;
  }>,
) => {
  const cleanPayload: Partial<{
    type: string;
    amount: number;
    description: string | null;
    transactionDate: Date;
    idAccount: number;
    idAccountTo: number | null;
    idCategory: number | null;
  }> = {};

  for (const field of transactionEditableFields) {
    if (payload[field] !== undefined) {
      (cleanPayload as any)[field] = payload[field];
    }
  }

  return cleanPayload;
};

// Crear transacción
export const createTransaction = async (payload: {
  type: string;
  amount: number;
  description?: string | null;
  transactionDate: Date;
  idUser: number;
  idAccount: number;
  idAccountTo?: number | null;
  idCategory?: number | null;
}, t?: SequelizeTransaction) => {
  const transaction = await Transaction.create({
    type: payload.type,
    amount: payload.amount,
    description: payload.description,
    transactionDate: payload.transactionDate,
    idUser: payload.idUser,
    idAccount: payload.idAccount,
    idAccountTo: payload.idAccountTo,
    idCategory: payload.idCategory,
    createdAt: new Date(),
  }, { transaction: t });

  return transaction;
};

// Listar transacciones por usuario
export const getTransactionsByUser = async (
  idUser: number,
  options: {
    type?: string;
    idAccount?: number;
    idCategory?: number | null;
    startDate?: Date;
    endDate?: Date;
    search?: string;
    pagination: PaginationOptions;
    sort: [string, SortOrder];
  },
) => {
  const filters: any = { idUser };

  if (options.type) {
    filters.type = options.type;
  }

  if (options.idAccount) {
    // Incluye también las transferencias recibidas por esa cuenta
    filters[Op.or] = [
      { idAccount: options.idAccount },
      { idAccountTo: options.idAccount },
    ];
  }

  if (options.idCategory !== undefined) {
    filters.idCategory = options.idCategory;
  }

  if (options.startDate || options.endDate) {
    filters.transactionDate = {};

    if (options.startDate) {
      filters.transactionDate[Op.gte] = options.startDate;
    }

    if (options.endDate) {
      filters.transactionDate[Op.lte] = options.endDate;
    }
  }

  if (options.search) {
    filters.description = { [Op.iLike]: `%${options.search}%` };
  }
  
  return await Transaction.findAndCountAll({
    where: filters,
    order: [options.sort],
    limit: options.pagination.limit,
    offset: options.pagination.offset,
  });
};

// Obtener transacción por ID
export const getTransactionById = async (
  idTransaction: number,
  idUser?: number,
  t?: SequelizeTransaction,
) => {
  const transaction = await Transaction.findOne({
    where: idUser ? { idTransaction, idUser } : { idTransaction },
    transaction: t,
  });
  if (!transaction) throw new AppError("Transaction not found", 404);
  return transaction;
};

// Actualizar transacción
export const updateTransaction = async (
  idTransaction: number,
  payload: Partial<{
    type: string;
    amount: number;
    description: string | null;
    transactionDate: Date;
    idAccount: number;
    idAccountTo: number | null;
    idCategory: number | null;
  }>,
  t?: SequelizeTransaction,
  idUser?: number,
) => {
  const transaction = await getTransactionById(idTransaction, idUser, t);
  await transaction.update(pickTransactionPayload(payload), { transaction: t });
  return transaction;
};

// Eliminar transacción
export const deleteTransaction = async (
  idTransaction: number,
  t?: SequelizeTransaction,
  idUser?: number,
) => {
  const transaction = await getTransactionById(idTransaction, idUser, t);
  await transaction.destroy({ transaction: t });
  return true;
};

