import { Account } from "../../models/accounts.model";
import { Op, Transaction as SequelizeTransaction } from "sequelize";
import { Transaction } from "../../models/transactions.model";
import { sequelize } from "../../config/database";
import { validateCurrency, validateRequiredString } from "../../utils/validation";
import { AppError } from "../../utils/appError";
import type { PaginationOptions, SortOrder } from "../../utils/query.helper";

// El balance inicial puede ser 0 o negativo (ej. deuda de tarjeta),
// pero debe ser un número válido dentro del rango de NUMERIC(14,2)
const validateBalance = (value: unknown) => {
  const balance = Number(value);
  if (!Number.isFinite(balance) || Math.abs(balance) > 999_999_999_999.99) {
    throw new AppError("balance must be a valid number");
  }
  return Math.round(balance * 100) / 100;
};

// Nombre único por usuario (respaldado por UNIQUE en la BD)
const assertNameAvailable = async (
  idUser: number,
  name: string,
  excludeIdAccount?: number,
) => {
  const where: any = { idUser, name };
  if (excludeIdAccount) {
    where.idAccount = { [Op.ne]: excludeIdAccount };
  }
  const exists = await Account.findOne({ where });
  if (exists) throw new AppError("An account with that name already exists");
};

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
  const name = validateRequiredString(payload.name, "name", 100);
  const type = validateRequiredString(payload.type, "type", 20).toUpperCase();

  await assertNameAvailable(payload.idUser, name);

  const account = await Account.create({
    name,
    type,
    balance: payload.balance !== undefined ? validateBalance(payload.balance) : 0,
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
  if (!account) throw new AppError("Account not found", 404);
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
  if (cleanPayload.name !== undefined) {
    cleanPayload.name = validateRequiredString(cleanPayload.name, "name", 100);
    await assertNameAvailable(account.idUser, cleanPayload.name, account.idAccount);
  }
  if (cleanPayload.type !== undefined) {
    cleanPayload.type = validateRequiredString(cleanPayload.type, "type", 20).toUpperCase();
  }
  if (cleanPayload.balance !== undefined) {
    cleanPayload.balance = validateBalance(cleanPayload.balance);
  }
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
