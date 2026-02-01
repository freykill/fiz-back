import { Request, Response } from "express";

import * as UserService from "./users.service";
import { ApiResponse } from "../../utils/apiResponse.helper";

export const getMe = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const data = await UserService.getMe(idUser);

    return res.status(200).json(new ApiResponse(true, "OK", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};

export const updateMe = async (req: Request, res: Response) => {
  try {
    const idUser = (req as any).user.id;

    const data = await UserService.updateMe(idUser, req.body);

    return res.status(200).json(new ApiResponse(true, "Perfil actualizado", data));
  } catch (error: any) {
    return res.status(400).json(new ApiResponse(false, error.message));
  }
};
