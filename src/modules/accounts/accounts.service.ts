import { Account } from "../../models/accounts.model";
import { Op, Transaction as SequelizeTransaction } from "sequelize";
import { Transaction } from "../../models/transactions.model";
import { sequelize } from "../../config/database";
import { validateCurrency } from "../../utils/validation";
import type { PaginationOptions, SortOrder } from "../../utils/query.helper";

const accountEditableFields = ["name", "type", "balance", "currency"] as const;

const pickAccountPayload = (
  payload: Partial<{ name: string; type: string; balance: number; currency: string }>,
) => {
  const cleanPayload: Partial<{ name: string; type: string; balance: number; currency: string; updatedAt: Date }> = {};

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
  currency?: string;
  idUser: number;
}) => {
  const account = await Account.create({
    name: payload.name,
    type: payload.type,
    balance: payload.balance ?? 0,
    currency: payload.currency ? validateCurrency(payload.currency) : "USD",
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



// Ajustar balance de forma atómica (la suma la hace Postgres sobre el
// NUMERIC, sin leer-modificar-escribir desde JS: evita carreras y floats)
export const adjustBalance = async (
  idAccount: number,
  delta: number,
  t?: SequelizeTransaction,
) => {
  await Account.increment(
    { balance: delta },
    { where: { idAccount }, transaction: t },
  );
};

// Actualizar cuenta
export const updateAccount = async (
  idAccount: number,
  payload: Partial<{ name: string; type: string; balance: number; currency: string }>,
  t?: SequelizeTransaction,
  idUser?: number,
) => {
  const account = await getAccountById(idAccount, idUser, t);
  const cleanPayload = pickAccountPayload(payload);
  if (cleanPayload.currency !== undefined) {
    cleanPayload.currency = validateCurrency(cleanPayload.currency);
  }
  cleanPayload.updatedAt = new Date();
  await account.update(cleanPayload, { transaction: t });
  return account;
};

// Eliminar cuenta
export const deleteAccount = async (idAccount: number, idUser: number) => {
  return await sequelize.transaction(async (t) => {
    const account = await getAccountById(idAccount, idUser, t);
    // Borra su historial, incluyendo transferencias que la tienen como destino
    await Transaction.destroy({
      where: {
        idUser,
        [Op.or]: [{ idAccount }, { idAccountTo: idAccount }],
      },
      transaction: t,
    });
    await account.destroy({ transaction: t });
    return true;
  });
};
