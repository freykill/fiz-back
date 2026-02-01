import { Request, Response } from "express";
import * as CategoryService from "./categories.service";
import { ApiResponse } from "../../utils/apiResponse.helper";

export const createCategory = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const data = await CategoryService.createCategory(idUser, req.body);
    return res.status(201).json(new ApiResponse(true, "Categoría creada", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const getCategories = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const filters = req?.query;

    const data = await CategoryService.getCategories(idUser, filters);
    return res.status(200).json(new ApiResponse(true, "OK", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;
    const idCategory = Number(req.params.id);

    const data = await CategoryService.updateCategory(idUser, idCategory, req.body);
    return res.status(200).json(new ApiResponse(true, "Categoría actualizada", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};
