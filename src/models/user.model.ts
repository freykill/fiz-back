import { DataTypes, Model, Optional } from "sequelize";
import { sequelize } from "../config/database";

interface UserAttributes {
  idUser?: number;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt?: Date;
  status: string;
}


export class User extends Model<UserAttributes> implements UserAttributes {
  public idUser!: number;
  public name!: string;
  public email!: string;
  public passwordHash!: string;
  public createdAt!: Date;
  public updatedAt!: Date;
  public lastLoginAt!: Date;
  public status!: string;
}

User.init(
  {
    idUser: {
      type: DataTypes.INTEGER,
      field: "id_user", // nombre real en la BD
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(100),
      unique: true,
      allowNull: false,
    },
    passwordHash: {
      type: DataTypes.STRING(255),
      field: "password_hash",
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
    lastLoginAt: {
      type: DataTypes.DATE,
      field: "last_login_at",
      allowNull: true,
    },
    status: {
      type: DataTypes.STRING(2),
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: "fiz_users",
    timestamps: false,
    underscored: true,
  }
);