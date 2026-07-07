import { Op } from "sequelize";
import { Budget } from "../../models/budgets.model";
import { Category } from "../../models/categories.model";
import { Transaction } from "../../models/transactions.model";
import { getCategoryById } from "../categories/categories.service";
import { AppError } from "../../utils/appError";

// Rango de fechas [inicio de mes, inicio del mes siguiente) para un "YYYY-MM".
// En UTC, igual que como se parsean las fechas "YYYY-MM-DD" al crear
// transacciones — si no, los gastos de fin/inicio de mes caen fuera.
const monthRange = (month: string) => {
  const [year, mon] = month.split("-").map(Number);
  const start = new Date(Date.UTC(year!, mon! - 1, 1));
  const end = new Date(Date.UTC(year!, mon!, 1));
  return { start, end };
};

// Crear presupuesto (uno por categoría y mes)
export const createBudget = async (payload: {
  amount: number;
  month: string;
  idCategory: number;
  idUser: number;
}) => {
  const category = await getCategoryById(payload.idCategory, payload.idUser);

  // El avance del presupuesto solo suma transacciones EXPENSE: un
  // presupuesto sobre una categoría INCOME jamás registraría gasto
  if (category.type !== "EXPENSE") {
    throw new AppError("Budgets can only be created for EXPENSE categories");
  }

  const exists = await Budget.findOne({
    where: { idUser: payload.idUser, idCategory: payload.idCategory, month: payload.month },
  });
  if (exists) throw new AppError("A budget for that category and month already exists");

  return await Budget.create({
    amount: payload.amount,
    month: payload.month,
    idCategory: payload.idCategory,
    idUser: payload.idUser,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
};

// Listar presupuestos de un mes con el gasto real y % de avance
export const getBudgetsByUser = async (idUser: number, month: string) => {
  const budgets = await Budget.findAll({
    where: { idUser, month },
    raw: true,
  }) as any[];

  if (!budgets.length) return [];

  const { start, end } = monthRange(month);
  const categoryIds = budgets.map((b) => b.idCategory);

  const [categories, amounts] = await Promise.all([
    Category.findAll({ where: { idCategory: categoryIds, idUser }, raw: true }) as Promise<any[]>,
    Transaction.findAll({
      attributes: ["idCategory", "amount"],
      where: {
        idUser,
        type: "EXPENSE",
        idCategory: categoryIds,
        transactionDate: { [Op.gte]: start, [Op.lt]: end },
      },
      raw: true,
    }) as Promise<any[]>,
  ]);

  // Suma de gastos por categoría (los DECIMAL llegan como string)
  const spentByCategory: Record<number, number> = {};
  for (const row of amounts) {
    spentByCategory[row.idCategory] = (spentByCategory[row.idCategory] || 0) + Number(row.amount);
  }

  const categoryMap: Record<number, any> = {};
  for (const cat of categories) categoryMap[cat.idCategory] = cat;

  return budgets.map((b) => {
    const amount = Number(b.amount);
    const spent = spentByCategory[b.idCategory] || 0;
    const cat = categoryMap[b.idCategory];
    return {
      idBudget: b.idBudget,
      month: b.month,
      amount,
      spent,
      remaining: amount - spent,
      percentage: amount > 0 ? Math.round((spent / amount) * 100) : 0,
      category: cat
        ? { idCategory: cat.idCategory, name: cat.name, color: cat.color }
        : null,
    };
  });
};

// Obtener presupuesto por ID
export const getBudgetById = async (idBudget: number, idUser: number) => {
  const budget = await Budget.findOne({ where: { idBudget, idUser } });
  if (!budget) throw new AppError("Budget not found", 404);
  return budget;
};

// Actualizar monto del presupuesto
export const updateBudget = async (
  idBudget: number,
  idUser: number,
  payload: { amount: number },
) => {
  const budget = await getBudgetById(idBudget, idUser);
  await budget.update({ amount: payload.amount, updatedAt: new Date() });
  return budget;
};

// Eliminar presupuesto
export const deleteBudget = async (idBudget: number, idUser: number) => {
  const budget = await getBudgetById(idBudget, idUser);
  await budget.destroy();
  return true;
};
