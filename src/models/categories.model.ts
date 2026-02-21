import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

interface CategoryAttributes {
  idCategory?: number;
  name: string;
  type: string;
  color?: string;
  createdAt?: Date;
  idUser: number;
}

export class Category extends Model<CategoryAttributes> implements CategoryAttributes {
  public idCategory!: number;
  public name!: string;
  public type!: string;
  public color!: string;
  public createdAt!: Date;
  public idUser!: number;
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
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(10),
      allowNull: false,
    },
    color: {
      type: DataTypes.STRING(20),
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
    tableName: "fiz_categories",
    timestamps: false,
    underscored: true,
  }
);
