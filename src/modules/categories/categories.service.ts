import { Category } from "../../models/categories.model";
import { Transaction } from "../../models/transactions.model";

// Crear categoría
export const createCategory = async (payload: {
  name: string;
  type: string;
  color?: string;
  idUser: number;
}) => {
  
  const category = await Category.create({
    name: payload.name,
    type: payload.type,
    color: payload.color,
    idUser: payload.idUser,
    createdAt:new Date(),
  });
  return category;
};

// Listar categorías por usuario
export const getCategoriesByUser = async (idUser: number, type?: string) => {
  
  const whereClause: any = { idUser };
  if (type) {
    whereClause.type = type;
  }
  return await Category.findAll({
    where: whereClause,
    order: [["createdAt", "DESC"]],
  });
};

// Obtener categoría por ID
export const getCategoryById = async (idCategory: number) => {
  const category = await Category.findByPk(idCategory);
  if (!category) throw new Error("Category not found");
  return category;
};


// Actualizar categoría
export const updateCategory = async (idCategory: number, payload: Partial<{ name: string; type: string; color: string; }>) => {
  const category = await Category.findByPk(idCategory);
  if (!category) throw new Error("Category not found");
  await category.update(payload);
  return category;
};

// Eliminar categoría
export const deleteCategory = async (idCategory: number) => {
  const category = await Category.findByPk(idCategory);
  if (!category) throw new Error("Category not found");
  await Transaction.update({ idCategory: null }, { where: { idCategory } });
  await category.destroy();
  return true;
};

