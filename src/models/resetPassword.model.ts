import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

interface TokenAttributes {
  idToken?: number;
  token: string;
  expiresAt: Date;
  usedAt?: Date | null;
  createdAt?: Date;
  idUser: number;
}



export class ResetPassword extends Model<TokenAttributes> implements TokenAttributes  {
  declare idToken: number;
  declare token: string;
  declare expiresAt: Date;
  declare usedAt: Date | null;
  declare createdAt: Date;
  declare idUser: number; 
}

ResetPassword.init(
  {
    idToken: {
      type: DataTypes.INTEGER,
      field: "id_token",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    token: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    expiresAt: {
      type: DataTypes.DATE,
      field: "expires_at",
      allowNull: false,
    },
    usedAt: {
      type: DataTypes.DATE,
      field: "used_at",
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
  },
  {
    sequelize,
    tableName: "fiz_password_reset_tokens",
    timestamps: false,
    underscored: true,
  }
);
