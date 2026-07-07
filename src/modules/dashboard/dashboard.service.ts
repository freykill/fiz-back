import { Op, fn, col, literal } from "sequelize";
import { Transaction } from "../../models/transactions.model";
import { Account } from "../../models/accounts.model";
import { Category } from "../../models/categories.model";

// ─── Resumen general del dashboard ───────────────────────────────────────────
// Devuelve: balance total de cuentas, ingresos, gastos y balance del período,
// además de la variación porcentual respecto al período anterior equivalente.
export const getDashboardSummary = async (
  idUser: number,
  startDate: Date,
  endDate: Date
) => {
  // Período anterior de igual duración (para calcular la variación %)
  const duration = endDate.getTime() - startDate.getTime();
  const prevStartDate = new Date(startDate.getTime() - duration);
  const prevEndDate   = new Date(startDate.getTime() - 1);

  // Balance total: suma de balances de todas las cuentas del usuario
  const accounts = await Account.findAll({ where: { idUser }, raw: true });

  //total balance dinero incial
  const totalBalance = accounts.reduce((sum: number, acc: any) => sum + Number(acc.balance), 0);

  // Balance separado por moneda (sumar USD con COP no tiene sentido)
  const totalBalanceByCurrency: Record<string, number> = {};
  for (const acc of accounts as any[]) {
    const currency = acc.currency || "USD";
    totalBalanceByCurrency[currency] = (totalBalanceByCurrency[currency] || 0) + Number(acc.balance);
  }

  // Agregados del período actual y anterior en paralelo
  const [currentIncome, currentExpenses, prevIncome, prevExpenses] = await Promise.all([

    Transaction.sum("amount", {
      where: { idUser, type: "INCOME", transactionDate: { [Op.between]: [startDate, endDate] } },
    }),
    Transaction.sum("amount", {
      where: { idUser, type: "EXPENSE", transactionDate: { [Op.between]: [startDate, endDate] } },
    }),
    Transaction.sum("amount", {
      where: { idUser, type: "INCOME", transactionDate: { [Op.between]: [prevStartDate, prevEndDate] } },
    }),
    Transaction.sum("amount", {
      where: { idUser, type: "EXPENSE", transactionDate: { [Op.between]: [prevStartDate, prevEndDate] } },
    }),
  ]);

  const income   = Number(currentIncome)   || 0;
  const expenses = Number(currentExpenses) || 0;
  const pIncome  = Number(prevIncome)      || 0;
  const pExpenses = Number(prevExpenses)   || 0;

  // Variación porcentual vs período anterior (null si no hay datos previos)
  const incomeChangePercent   = pIncome   > 0 ? Math.round(((income   - pIncome)   / pIncome)   * 100) : null;
  const expensesChangePercent = pExpenses > 0 ? Math.round(((expenses - pExpenses) / pExpenses) * 100) : null;

  // Porcentaje del ingreso que queda como balance (ahorro)
  const savingsPercent = income > 0 ? Math.round(((income - expenses) / income) * 100) : 0;

  return {
    totalBalance,
    totalBalanceByCurrency,
    monthlyIncome:          income,
    monthlyExpenses:        expenses,
    monthlyBalance:         income - expenses,
    incomeChangePercent,
    expensesChangePercent,
    savingsPercent,
  };
};

// ─── Gastos por categoría ─────────────────────────────────────────────────────
// Agrupa los gastos del período por categoría con monto y porcentaje.
export const getExpensesByCategory = async (
  idUser: number,
  startDate: Date,
  endDate: Date
) => {
  const rows: any[] = await Transaction.findAll({
    attributes: ["idCategory", [fn("SUM", col("amount")), "total"]],
    where: {
      idUser,
      type: "EXPENSE",
      transactionDate: { [Op.between]: [startDate, endDate] },
    },
    group: ["idCategory"],
    raw: true,
  });

  const grandTotal = rows.reduce((sum, r) => sum + Number(r.total), 0);

  // Obtener info de las categorías en una sola consulta
  const categoryIds = rows.map((r) => r.idCategory).filter(Boolean);
  const categories: any[] = await Category.findAll({
    where: { idCategory: categoryIds, idUser },
    raw: true,
  });

  const categoryMap: Record<number, any> = categories.reduce((map, cat) => {
    map[cat.idCategory] = cat;
    return map;
  }, {});

  return rows
    .map((r) => {
      const cat = categoryMap[r.idCategory];
      return {
        idCategory:   r.idCategory,
        categoryName: cat?.name  || "Sin categoría",
        color:        cat?.color || "#cccccc",
        total:        Number(r.total),
        percentage:   grandTotal > 0 ? Math.round((Number(r.total) / grandTotal) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total); // de mayor a menor gasto
};

// ─── Ingresos por categoría ───────────────────────────────────────────────────
export const getIncomeByCategory = async (
  idUser: number,
  startDate: Date,
  endDate: Date
) => {
  const rows: any[] = await Transaction.findAll({
    attributes: ["idCategory", [fn("SUM", col("amount")), "total"]],
    where: {
      idUser,
      type: "INCOME",
      transactionDate: { [Op.between]: [startDate, endDate] },
    },
    group: ["idCategory"],
    raw: true,
  });

  const grandTotal = rows.reduce((sum, r) => sum + Number(r.total), 0);

  const categoryIds = rows.map((r) => r.idCategory).filter(Boolean);
  const categories: any[] = await Category.findAll({
    where: { idCategory: categoryIds, idUser },
    raw: true,
  });

  const categoryMap: Record<number, any> = categories.reduce((map, cat) => {
    map[cat.idCategory] = cat;
    return map;
  }, {});

  return rows
    .map((r) => {
      const cat = categoryMap[r.idCategory];
      return {
        idCategory:   r.idCategory,
        categoryName: cat?.name  || "Sin categoría",
        color:        cat?.color || "#cccccc",
        total:        Number(r.total),
        percentage:   grandTotal > 0 ? Math.round((Number(r.total) / grandTotal) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
};

// ─── Transacciones recientes ──────────────────────────────────────────────────
// Devuelve las últimas N transacciones del usuario con info de categoría incluida.
export const getRecentTransactions = async (idUser: number, limit: number = 5) => {
  const transactions: any[] = await Transaction.findAll({
    where: { idUser },
    order: [["transactionDate", "DESC"]],
    limit,
    raw: true,
  });

  const categoryIds = [...new Set(transactions.map((t) => t.idCategory).filter(Boolean))];
  const categories: any[] = categoryIds.length
    ? await Category.findAll({ where: { idCategory: categoryIds, idUser }, raw: true })
    : [];

  const categoryMap: Record<number, any> = categories.reduce((map, cat) => {
    map[cat.idCategory] = cat;
    return map;
  }, {});

  return transactions.map((t) => ({
    ...t,
    amount:   Number(t.amount),
    category: t.idCategory ? (categoryMap[t.idCategory] ?? null) : null,
  }));
};

// ─── Resumen de cuentas ───────────────────────────────────────────────────────
// Lista de cuentas con balance como número (fix del DECIMAL → string de Sequelize).
export const getAccountsSummary = async (idUser: number) => {
  const accounts: any[] = await Account.findAll({ where: { idUser }, raw: true });
  return accounts.map((acc) => ({ ...acc, balance: Number(acc.balance) }));
};

// ─── Evolución mensual ────────────────────────────────────────────────────────
// Devuelve ingresos y gastos agrupados por mes dentro de un rango de fechas.
// Útil para gráficos de línea / barra mensual.
export const getMonthlyEvolution = async (
  idUser: number,
  startDate: Date,
  endDate: Date
) => {
  const monthExpression = fn("TO_CHAR", col("transaction_date"), literal("'YYYY-MM'"));

  const rows: any[] = await Transaction.findAll({
    attributes: [
      [monthExpression, "month"],
      "type",
      [fn("SUM", col("amount")), "total"],
    ],
    where: {
      idUser,
      transactionDate: { [Op.between]: [startDate, endDate] },
    },
    group: [monthExpression, "type"],
    order: [[monthExpression, "ASC"]],
    raw: true,
  });

  // Normalizar en un mapa mes → { income, expense }
  const monthMap: Record<string, { month: string; income: number; expense: number }> = {};
  for (const row of rows) {
    
    if (!monthMap[row.month]) {
      monthMap[row.month] = { month: row.month, income: 0, expense: 0 };
    }

    if (row.type === "INCOME") {
      monthMap[row.month]!.income = Number(row.total);
    }

    if (row.type === "EXPENSE") {
      monthMap[row.month]!.expense = Number(row.total);
    }
  }

  return Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));
};
