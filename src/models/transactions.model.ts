import { DataTypes, Model } from "sequelize";
import type { Optional } from "sequelize";
import { sequelize } from "../config/database";

// Definición de los atributos en camelCase
interface TransactionAttributes {
  idTransaction?: number;
  
  
  createdAt: Date;
  idUser: number;
  amount: number;
  type: 'income' | 'expense';
  description: string;
  idCategory: number;
}

// idTransaction y createdAt son opcionales al crear

export class Transaction extends Model<TransactionAttributes> {
  public idTransaction?: number;
  public amount!: number;
  public type!: 'income' | 'expense';
  public description!: string;
  public createdAt!: Date;
  public idUser!: number;
  public idCategory!: number;
}

Transaction.init(
  {
    idTransaction: {
      type: DataTypes.INTEGER,
      field: "id_transaction",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      field: "created_at",
      allowNull: true,
    },
    idUser: {
      type: DataTypes.INTEGER,
      field: "id_user",
      allowNull: false,
    },
    idCategory: {
      type: DataTypes.INTEGER,
      field: "id_category",
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: "fiz_transactions",
    timestamps: false,
    underscored: true,
  }
);
