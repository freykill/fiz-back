import { Request, Response } from "express";

import {
  createCategory,
  getCategoriesByUser,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "./categories.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { Category } from "../../models/categories.model";
import { paginatedResponse, parsePagination, parseSort } from "../../utils/query.helper";

export const createCategoryController = async (req: Request, res: Response) => {
  try {
    const categoryExists = await Category.findOne({
      where: {
        name: req.body.name,
        idUser: (req as any).user.id,
      },
    });

    if (categoryExists) {
      throw new Error("Ya existe una categoria con ese nombre para este usuario");
    }

    const category = await createCategory({
      name: req.body.name,
      type: req.body.type,
      color: req.body.color,
      idUser: (req as any).user.id,
    });

    return res.status(201).json(new ApiResponse(true, "Categoria creada", category));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

export const getCategoriesByUserController = async (req: Request, res: Response) => {
  try {
    const pagination = parsePagination(req);
    const sort = parseSort(req, ["name", "type", "createdAt"], "createdAt");
    const { rows, count } = await getCategoriesByUser((req as any).user.id, {
      type: req.query.type as string | undefined,
      search: req.query.search as string | undefined,
      pagination,
      sort,
    });

    return res.status(200).json(new ApiResponse(true, "Categorias", paginatedResponse(rows, count, pagination)));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

export const getCategoryByIdController = async (req: Request, res: Response) => {
  try {
    const category = await getCategoryById(Number(req.params.id), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Categoria", category));
  } catch (error: any) {
    return res.status(404).json(new ApiResponse(false, error.message));
  }
};

export const updateCategoryController = async (req: Request, res: Response) => {
  try {
    const categoryExists = await Category.findOne({
      where: {
        name: req.body.name,
        idUser: (req as any).user.id,
      },
    });

    if (categoryExists && categoryExists.dataValues.idCategory !== Number(req.params.id)) {
      throw new Error("Ya existe una categoria con ese nombre para este usuario");
    }

    const category = await updateCategory(Number(req.params.id), (req as any).user.id, req.body);
    return res.status(200).json(new ApiResponse(true, "Categoria actualizada", category));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

export const deleteCategoryController = async (req: Request, res: Response) => {
  try {
    await deleteCategory(Number(req.params.id), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Categoria eliminada"));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
