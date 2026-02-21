import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import {
  createCategoryController,
  getCategoriesByUserController,
  getCategoryByIdController,
  updateCategoryController,
  deleteCategoryController,
} from "./categories.controller";

const categoriesRoutes = Router();

// Crear categoría
categoriesRoutes.post("/", authMiddleware, createCategoryController);

// Listar categorías por usuario
categoriesRoutes.get("/", authMiddleware, getCategoriesByUserController);

// Obtener categoría por ID
categoriesRoutes.get("/:id", authMiddleware, getCategoryByIdController);

// Actualizar categoría
categoriesRoutes.put("/:id", authMiddleware, updateCategoryController);

// Eliminar categoría
categoriesRoutes.delete("/:id", authMiddleware, deleteCategoryController);

export default categoriesRoutes;
