import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

interface BudgetAttributes {
  idBudget?: number;
  amount: number;
  month: string; // YYYY-MM
  idCategory: number;
  idUser: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Budget extends Model<BudgetAttributes> implements BudgetAttributes {
  public idBudget!: number;
  public amount!: number;
  public month!: string;
  public idCategory!: number;
  public idUser!: number;
  public createdAt!: Date;
  public updatedAt!: Date;
}

Budget.init(
  {
    idBudget: {
      type: DataTypes.INTEGER,
      field: "id_budget",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
    },
    month: {
      type: DataTypes.STRING(7),
      allowNull: false,
    },
    idCategory: {
      type: DataTypes.INTEGER,
      field: "id_category",
      allowNull: false,
    },
    idUser: {
      type: DataTypes.INTEGER,
      field: "id_user",
      allowNull: false,
    },
    createdAt: {
      type: DataTypes.DATE,
      field: "created_at",
      allowNull: true,
    },
    updatedAt: {
      type: DataTypes.DATE,
      field: "updated_at",
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "fiz_budgets",
    timestamps: false,
    underscored: true,
  }
);
