import { Transaction } from "../../models/transactions.model";
import { Transaction as SequelizeTransaction } from "sequelize";

// Crear transacción
export const createTransaction = async (payload: {
  type: string;
  amount: number;
  description?: string;
  transactionDate: Date;
  idUser: number;
  idAccount: number;
  idCategory?: number;
}, t?: SequelizeTransaction) => {
  const transaction = await Transaction.create({
    type: payload.type,
    amount: payload.amount,
    description: payload.description,
    transactionDate: payload.transactionDate,
    idUser: payload.idUser,
    idAccount: payload.idAccount,
    idCategory: payload.idCategory,
  }, { transaction: t });
  
  return transaction;
};

// Listar transacciones por usuario
export const getTransactionsByUser = async (idUser: number, type?: string) => {
  
  const filters: any = { idUser };
  if (type) {
    filters['type'] = type
  }
  
  return await Transaction.findAll({
    where: filters,
  });
};

// Obtener transacción por ID
export const getTransactionById = async (idTransaction: number) => {
  const transaction = await Transaction.findByPk(idTransaction);
  if (!transaction) throw new Error("Transaction not found");
  return transaction;
};

// Actualizar transacción
export const updateTransaction = async (idTransaction: number, payload: Partial<{ type: string; amount: number; description: string; transactionDate: Date; idAccount: number; idCategory: number; }>, t?: SequelizeTransaction) => {
  const transaction = await Transaction.findByPk(idTransaction);
  if (!transaction) throw new Error("Transaction not found");
  await transaction.update(payload, { transaction: t });
  return transaction;
};

// Eliminar transacción
export const deleteTransaction = async (idTransaction: number, t?: SequelizeTransaction) => {
  const transaction = await Transaction.findByPk(idTransaction);
  if (!transaction) throw new Error("Transaction not found");
  await transaction.destroy({ transaction: t });
  return true;
};

