import { Category } from "../../models/categories.model";
import { CategoryPayload } from "../../types";
import { Op } from "sequelize";



export const createCategory = async (idUser: number, payload: CategoryPayload) => {
  if (!payload.name) throw new Error("Name is required");

  const category = await Category.create({
    idUser,
    name: payload.name,
    icon: payload.icon || "",
    createdAt: new Date(),
    status: "A",
  });

  return category;
};

export const getCategories = async (idUser: number, filters: Partial<Category & { page?: string; limit?: string }> = {}) => {
  const filtros: any = {};

  if (filters?.name) {
    filtros["name"] = { [Op.like]: `%${filters.name}%` };
  }

  if (filters?.icon) {
    filtros["icon"] = filters.icon;
  }

  filtros["idUser"] = idUser;

  const offset = filters?.page && filters?.limit ? (Number(filters.page) - 1) * Number(filters.limit) : 0;
  const limit = filters.limit ? Number(filters.limit) : 10;

  const resp = await Category.findAndCountAll({
    where: filtros,
    offset,
    limit,
  });

  return resp;
};

export const updateCategory = async (idUser: number, idCategorie: number, payload: CategoryPayload) => {
  const category = await Category.findOne({
    where: { idCategory: idCategorie, idUser },
  });

  if (!category) throw new Error("Category not found");

  await category.update({
    name: payload.name ?? category.name,
    icon: payload.icon ?? category.icon,
    status: payload.status ?? category.status,
  });

  return category;
};


