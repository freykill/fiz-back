import { Account } from "../../models/accounts.model";
import { Op, Transaction as SequelizeTransaction } from "sequelize";
import { Transaction } from "../../models/transactions.model";
import { sequelize } from "../../config/database";
import type { PaginationOptions, SortOrder } from "../../utils/query.helper";

const accountEditableFields = ["name", "type", "balance"] as const;

const pickAccountPayload = (
  payload: Partial<{ name: string; type: string; balance: number }>,
) => {
  const cleanPayload: Partial<{ name: string; type: string; balance: number; updatedAt: Date }> = {};

  for (const field of accountEditableFields) {
    if (payload[field] !== undefined) {
      (cleanPayload as any)[field] = payload[field];
    }
  }

  return cleanPayload;
};

// Crear cuenta
export const createAccount = async (payload: {
  name: string;
  type: string;
  balance?: number;
  idUser: number;
  
}) => {
  const account = await Account.create({
    name: payload.name,
    type: payload.type,
    balance: payload.balance ?? 0,
    idUser: payload.idUser,
    updatedAt: new Date(),
    createdAt: new Date(),
  });
  return account;
};

// Listar cuentas por usuario
export const getAccountsByUser = async (
  idUser: number,
  options: {
    type?: string;
    search?: string;
    pagination: PaginationOptions;
    sort: [string, SortOrder];
  },
) => {
  const whereClause: any = { idUser };

  if (options.type) {
    whereClause.type = options.type;
  }

  if (options.search) {
    whereClause.name = { [Op.iLike]: `%${options.search}%` };
  }

  return await Account.findAndCountAll({
    where: whereClause,
    order: [options.sort],
    limit: options.pagination.limit,
    offset: options.pagination.offset,
  });
};

// Obtener cuenta por ID
export const getAccountById = async (
  idAccount: number,
  idUser?: number,
  t?: SequelizeTransaction,
) => {
  const account = await Account.findOne({
    where: idUser ? { idAccount, idUser } : { idAccount },
    transaction: t,
  });
  if (!account) throw new Error("Account not found");
  return account;
};



// Actualizar cuenta
export const updateAccount = async (
  idAccount: number,
  payload: Partial<{ name: string; type: string; balance: number }>,
  t?: SequelizeTransaction,
  idUser?: number,
) => {
  const account = await getAccountById(idAccount, idUser, t);
  const cleanPayload = pickAccountPayload(payload);
  cleanPayload.updatedAt = new Date();
  await account.update(cleanPayload, { transaction: t });
  return account;
};

// Eliminar cuenta
export const deleteAccount = async (idAccount: number, idUser: number) => {
  return await sequelize.transaction(async (t) => {
    const account = await getAccountById(idAccount, idUser, t);
    await Transaction.destroy({ where: { idAccount, idUser }, transaction: t });
    await account.destroy({ transaction: t });
    return true;
  });
};
