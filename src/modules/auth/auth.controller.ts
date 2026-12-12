import { Request, Response } from "express";
import * as AuthService from "./auth.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { handleError } from "../../utils/appError";

export const register = async (req: Request, res: Response) => {
  try {
    // Registro cerrado salvo que se habilite: la API es pública
    if (process.env.ALLOW_REGISTRATION !== "true") {
      return res.status(403).json(new ApiResponse(false, "Registration is disabled"));
    }
    const data = await AuthService.register(req.body);
    return res.json(new ApiResponse(true, "User registered successfully", data));
  } catch (err) {
    return handleError(res, err);
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const userAgent = req.headers["user-agent"] as string | undefined;
    const ipAddress = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || req.socket.remoteAddress || "";

    const data = await AuthService.login({ email: email, password, userAgent, ipAddress });
    return res.json(new ApiResponse(true, "Login successful", data));
  } catch (err) {
    return handleError(res, err);
  }
};

export const refreshToken = async (req: Request, res: Response) => {
  try {
    const data = await AuthService.refreshToken(req.body.refreshToken);
    return res.json(new ApiResponse(true, "Token refreshed", data));
  } catch (err) {
    return handleError(res, err);
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const data = await AuthService.forgotPassword(req.body.email);
    return res.json(new ApiResponse(true, "Reset email sent", data));
  } catch (err) {
    return handleError(res, err);
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    const data = await AuthService.resetPassword(token, password);
    return res.json(new ApiResponse(true, "Password updated successfully", data));
  } catch (err) {
    return handleError(res, err);
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    await AuthService.logout(refreshToken);
    return res.json(new ApiResponse(true, "Logout successful"));
  } catch (err) {
    return handleError(res, err);
  }
};
