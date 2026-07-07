import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

interface AccountAttributes {
  idAccount?: number;
  name: string;
  type: string;
  balance: number;
  currency?: string;
  createdAt?: Date;
  updatedAt?: Date;
  idUser: number;
}

export class Account extends Model<AccountAttributes> implements AccountAttributes {
  public idAccount!: number;
  public name!: string;
  public type!: string;
  public balance!: number;
  public currency!: string;
  public createdAt!: Date;
  public updatedAt!: Date;
  public idUser!: number;
}

Account.init(
  {
    idAccount: {
      type: DataTypes.INTEGER,
      field: "id_account",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    balance: {
      type: DataTypes.DECIMAL(14, 2),
      allowNull: false,
      defaultValue: 0,
    },
    currency: {
      type: DataTypes.STRING(3),
      allowNull: false,
      defaultValue: "USD",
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
    idUser: {
      type: DataTypes.INTEGER,
      field: "id_user",
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: "fiz_accounts",
    timestamps: false,
    underscored: true,
  }
);
