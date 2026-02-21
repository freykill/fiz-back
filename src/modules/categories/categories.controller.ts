import { Request, Response } from "express";

import * as UserService from "./categories.service";
import {
  createCategory,
  getCategoriesByUser,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "./categories.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { Category } from "../../models/categories.model";


// Crear categoría
export const createCategoryController = async (req: Request, res: Response) => {
  try {

    const categoryExists = await Category.findOne({
      where: {
        name: req.body.name,
        idUser: (req as any).user.id,
      },
    });

    if (categoryExists) {
      throw new Error(
        "Ya existe una categoría con ese nombre para este usuario",
      );
    }

    const category = await createCategory({
      name: req.body.name,
      type: req.body.type,
      color: req.body.color,
      idUser: (req as any).user.id,
      
    });
    return res
      .status(201)
      .json(new ApiResponse(true, "Categoría creada", category));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Listar categorías por usuario
export const getCategoriesByUserController = async (req: Request, res: Response) => {
  try {
    
    const categories = await getCategoriesByUser((req as any).user.id, req.query.type as string);
    return res.status(200).json(new ApiResponse(true, "Categorías", categories));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Obtener categoría por ID
export const getCategoryByIdController = async (req: Request, res: Response) => {
  try {
    const category = await getCategoryById(Number(req.params.id));
    return res.status(200).json(new ApiResponse(true, "Categoría", category));
  } catch (error: any) {
    return res.status(404).json(new ApiResponse(false, error.message));
  }
};

// Actualizar categoría
export const updateCategoryController = async (req: Request, res: Response) => {
  try {

    const categoryExists = await Category.findOne({
      where: {
        name: req.body.name,
        idUser: (req as any).user.id,
      },
    });

    if(categoryExists && categoryExists.dataValues.idCategory !== Number(req.params.id)) {
      throw new Error(
        "Ya existe una categoría con ese nombre para este usuario",
      );
    }


    const category = await updateCategory(Number(req.params.id), req.body);
    return res.status(200).json(new ApiResponse(true, "Categoría actualizada", category));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

// Eliminar categoría
export const deleteCategoryController = async (req: Request, res: Response) => {
  try {
    await deleteCategory(Number(req.params.id));
    return res.status(200).json(new ApiResponse(true, "Categoría eliminada"));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
