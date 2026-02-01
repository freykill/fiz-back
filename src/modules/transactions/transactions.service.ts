import { Op } from "sequelize";
import { TransactionPayload } from "../../types";
import { Transaction } from "../../models/transactions.model";

export const createTransaction = async (idUser: number, payload: TransactionPayload) => {
  return await Transaction.create({
    ...payload,
    idUser,
    createdAt: new Date(),
  });
};

export const getTransactions = async (idUser: number, filters: any = {}) => {
  const where: any = { idUser };

  if (filters.type) where.type = filters.type;
  if (filters.category) where.idCategorie = filters.category;
  if (filters.search) {
    where.description = { [Op.iLike]: `%${filters.search}%` };
  }

  const limit = filters.limit ? Number(filters.limit) : 10;
  const page = filters.page ? Number(filters.page) : 1;
  const offset = (page - 1) * limit;

  return await Transaction.findAndCountAll({
    where,
    limit,
    offset,
    order: [["created_at", "DESC"]],
  });
};

export const updateTransaction = async (idUser: number, idTransaction: number, payload: any) => {
  const record = await Transaction.findOne({
    where: { idTransaction, idUser },
  });

  if (!record) throw new Error("Transaction not found");

  await record.update(payload);
  return record;
};
