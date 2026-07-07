import { Category } from "../../models/categories.model";
import { Transaction } from "../../models/transactions.model";
import { Op, Transaction as SequelizeTransaction } from "sequelize";
import { sequelize } from "../../config/database";
import { validateCategoryType } from "../../utils/validation";
import type { PaginationOptions, SortOrder } from "../../utils/query.helper";

const categoryEditableFields = ["name", "type", "color"] as const;

const pickCategoryPayload = (
  payload: Partial<{ name: string; type: string; color: string }>,
) => {
  const cleanPayload: Partial<{ name: string; type: string; color: string }> = {};

  for (const field of categoryEditableFields) {
    if (payload[field] !== undefined) {
      cleanPayload[field] = payload[field] as any;
    }
  }

  return cleanPayload;
};

// Crear categoría
export const createCategory = async (payload: {
  name: string;
  type: string;
  color?: string;
  idUser: number;
}) => {
  
  const category = await Category.create({
    name: payload.name,
    type: validateCategoryType(payload.type),
    color: payload.color,
    idUser: payload.idUser,
    createdAt: new Date(),
  });
  return category;
};

// Listar categorías por usuario
export const getCategoriesByUser = async (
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

  return await Category.findAndCountAll({
    where: whereClause,
    order: [options.sort],
    limit: options.pagination.limit,
    offset: options.pagination.offset,
  });
};

// Obtener categoría por ID
export const getCategoryById = async (
  idCategory: number,
  idUser?: number,
  t?: SequelizeTransaction,
) => {
  const category = await Category.findOne({
    where: idUser ? { idCategory, idUser } : { idCategory },
    transaction: t,
  });
  if (!category) throw new Error("Category not found");
  return category;
};


// Actualizar categoría
export const updateCategory = async (
  idCategory: number,
  idUser: number,
  payload: Partial<{ name: string; type: string; color: string; }>,
) => {
  const category = await getCategoryById(idCategory, idUser);
  const cleanPayload = pickCategoryPayload(payload);
  if (cleanPayload.type !== undefined) {
    cleanPayload.type = validateCategoryType(cleanPayload.type);
  }
  await category.update(cleanPayload);
  return category;
};

// Eliminar categoría
export const deleteCategory = async (idCategory: number, idUser: number) => {
  return await sequelize.transaction(async (t) => {
    const category = await getCategoryById(idCategory, idUser, t);
    await Transaction.update(
      { idCategory: null },
      { where: { idCategory, idUser }, transaction: t },
    );
    await category.destroy({ transaction: t });
    return true;
  });
};

