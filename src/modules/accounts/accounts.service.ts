import { Account } from "../../models/accounts.model";
import { Transaction as SequelizeTransaction } from "sequelize";
import { Transaction } from "../../models/transactions.model";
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
export const  getAccountsByUser = async (idUser: number) => {
  return await Account.findAll({
    where: { idUser },
  });
};

// Obtener cuenta por ID
export const getAccountById = async (idAccount: number) => {
  const account = await Account.findByPk(idAccount);
  if (!account) throw new Error("Account not found");
  return account;
};



// Actualizar cuenta
export const updateAccount = async (
  idAccount: number,
  payload: Partial<{ name: string; type: string; balance: number, updatedAt: Date }>,
  t?: SequelizeTransaction,
) => {
  const account = await Account.findByPk(idAccount);
  if (!account) throw new Error("Account not found");
  payload.updatedAt = new Date();
  await account.update(payload, { transaction: t });
  return account;
};

// Eliminar cuenta
export const deleteAccount = async (idAccount: number) => {
  const account = await Account.findByPk(idAccount);
  if (!account) throw new Error("Account not found");
  await Transaction.destroy({ where: { idAccount } });
  await account.destroy();
  return true;
};
