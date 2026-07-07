import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

interface TransactionAttributes {
  idTransaction?: number;
  type: string;
  amount: number;
  description?: string | null;
  transactionDate: Date;
  createdAt?: Date;
  idUser: number;
  idAccount: number;
  idAccountTo?: number | null;
  idCategory?: number | null;
}

export class Transaction extends Model<TransactionAttributes> implements TransactionAttributes {
  public idTransaction!: number;
  public type!: string;
  public amount!: number;
  public description!: string;
  public transactionDate!: Date;
  public createdAt!: Date;
  public idUser!: number;
  public idAccount!: number;
  public idAccountTo!: number | null;
  public idCategory!: number | null;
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
    type: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    amount: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    transactionDate: {
      type: DataTypes.DATE,
      field: "transaction_date",
      allowNull: false,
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
    idAccount: {
      type: DataTypes.INTEGER,
      field: "id_account",
      allowNull: false,
    },
    idAccountTo: {
      type: DataTypes.INTEGER,
      field: "id_account_to", // cuenta destino, solo para type = TRANSFER
      allowNull: true,
    },
    idCategory: {
      type: DataTypes.INTEGER,
      field: "id_category",
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "fiz_transactions",
    timestamps: false,
    underscored: true,
  }
);
