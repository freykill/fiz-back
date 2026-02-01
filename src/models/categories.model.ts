import { DataTypes, Model } from "sequelize";
import type { Optional } from "sequelize";
import { sequelize } from "../config/database";

// Definición de los atributos en camelCase
interface CategoryAttributes {
  idCategory?: number;
  name: string;
  icon: string;
  createdAt: Date;
  idUser: number;
  status: string;
}

export class Category extends Model<CategoryAttributes> implements CategoryAttributes {
  public idCategory?: number;
  public name!: string;
  public icon!: string;
  public createdAt!: Date;
  public idUser!: number;
public status!: string;
}

Category.init(
  {
    idCategory: {
      type: DataTypes.INTEGER,
      field: "id_category",
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    icon: {
      type: DataTypes.STRING(50),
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
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
    }
  },
  {
    sequelize,
    tableName: "fiz_categories",
    timestamps: false,
    underscored: true,
  }
);
