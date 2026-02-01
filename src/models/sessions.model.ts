import { DataTypes, Model } from "sequelize";
import type { Optional } from "sequelize";
import { sequelize } from "../config/database";

// Definición de los atributos en camelCase
interface SessionAttributes {
  idSession?: number;
  refreshToken: string;
  userAgent: string;
  ipAddress: string;
  expiresAt: Date;
  createdAt: Date;
  revokedAt: Date | null;
  idUser: number;
}

export class Session extends Model<SessionAttributes> implements SessionAttributes {
  public idSession!: number;
  public refreshToken!: string;
  public userAgent!: string;
  public ipAddress!: string;
  public expiresAt!: Date;
  public createdAt!: Date;
  public revokedAt!: Date;
  public idUser!: number;
}

Session.init(
  {
    idSession: {
      type: DataTypes.INTEGER,
      field: "id_session",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    refreshToken: {
      type: DataTypes.STRING(255),
      field: "refresh_token",
      allowNull: false,
    },
    userAgent: {
      type: DataTypes.STRING(255),
      field: "user_agent",
      allowNull: true,
    },
    ipAddress: {
      type: DataTypes.STRING(50),
      field: "ip_address",
      allowNull: true,
    },
    expiresAt: {
      type: DataTypes.DATE,
      field: "expires_at",
      allowNull: true,
    },
    createdAt: {
      type: DataTypes.DATE,
      field: "created_at",
      allowNull: true,
    },
    revokedAt: {
      type: DataTypes.DATE,
      field: "revoked_at",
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
    tableName: "fiz_user_sessions",
    timestamps: false,
    underscored: true,
  }
);
