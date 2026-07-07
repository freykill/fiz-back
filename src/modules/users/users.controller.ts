import { Request, Response } from "express";

import * as UserService from "./users.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { handleError } from "../../utils/appError";

export const getMe = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const data = await UserService.getMe(idUser);

    return res.status(200).json(new ApiResponse(true, "OK", data));
  } catch (error) {
    return handleError(res, error);
  }
};

export const updateMe = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const data = await UserService.updateMe(idUser, req.body);

    return res.status(200).json(new ApiResponse(true, "Perfil actualizado", data));
  } catch (error) {
    return handleError(res, error);
  }
};
