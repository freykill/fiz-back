import { Request, Response } from "express";

import {
  createCategory,
  getCategoriesByUser,
  getCategoryById,
  updateCategory,
  deleteCategory,
} from "./categories.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { handleError } from "../../utils/appError";
import { AppError } from "../../utils/appError";
import { Category } from "../../models/categories.model";
import { parseId } from "../../utils/validation";
import { paginatedResponse, parsePagination, parseSort } from "../../utils/query.helper";

// Nombre único por usuario (respaldado por UNIQUE en la BD). Solo se
// chequea cuando el body trae name: un where con undefined revienta.
const assertNameAvailable = async (
  idUser: number,
  name: string,
  excludeIdCategory?: number,
) => {
  const categoryExists = await Category.findOne({
    where: { name, idUser },
  });

  if (categoryExists && categoryExists.dataValues.idCategory !== excludeIdCategory) {
    throw new AppError("Ya existe una categoria con ese nombre para este usuario");
  }
};

export const createCategoryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    if (req.body.name !== undefined) {
      await assertNameAvailable(idUser, String(req.body.name).trim());
    }

    const category = await createCategory({
      name: req.body.name,
      type: req.body.type,
      color: req.body.color,
      idUser,
    });

    return res.status(201).json(new ApiResponse(true, "Categoria creada", category));
  } catch (error) {
    return handleError(res, error);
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
  } catch (error) {
    return handleError(res, error);
  }
};

export const getCategoryByIdController = async (req: Request, res: Response) => {
  try {
    const category = await getCategoryById(parseId(req.params.id, "idCategory"), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Categoria", category));
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateCategoryController = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const idCategory = parseId(req.params.id, "idCategory");

    if (req.body.name !== undefined) {
      await assertNameAvailable(idUser, String(req.body.name).trim(), idCategory);
    }

    const category = await updateCategory(idCategory, idUser, req.body);
    return res.status(200).json(new ApiResponse(true, "Categoria actualizada", category));
  } catch (error) {
    return handleError(res, error);
  }
};

export const deleteCategoryController = async (req: Request, res: Response) => {
  try {
    await deleteCategory(parseId(req.params.id, "idCategory"), (req as any).user.id);
    return res.status(200).json(new ApiResponse(true, "Categoria eliminada"));
  } catch (error) {
    return handleError(res, error);
  }
};
