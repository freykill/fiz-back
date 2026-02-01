import { Request, Response } from "express";
import * as AuthService from "./auth.service";
import { ApiResponse } from "../../utils/apiResponse.helper";
import { User } from "../../models/user.model";

export const register = async (req: Request, res: Response) => {
  try {
    const data = await AuthService.register(req.body);
    return res.json(new ApiResponse(true, "User registered successfully", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const userAgent = req.headers["user-agent"] as string | undefined;
    const ipAddress = (req.headers["x-forwarded-for"] as string | undefined)?.split(",")[0]?.trim() || req.ip || req.socket.remoteAddress || "";

    const data = await AuthService.login({ email: email, password, userAgent, ipAddress });
    return res.json(new ApiResponse(true, "Login successful", data));
  } catch (err: any) {
    return res.status(401).json(new ApiResponse(false, err.message));
  }
};

export const refreshToken = async (req: Request, res: Response) => {
  try {
    const data = await AuthService.refreshToken(req.body.refreshToken);
    return res.json(new ApiResponse(true, "Token refreshed", data));
  } catch (err: any) {
    return res.status(401).json(new ApiResponse(false, err.message));
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const data = await AuthService.forgotPassword(req.body.email);
    return res.json(new ApiResponse(true, "Reset email sent", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const resetPassword = async (req: Request, res: Response) => {
  try {
    const { token, password } = req.body;
    const data = await AuthService.resetPassword(token, password);
    return res.json(new ApiResponse(true, "Password updated successfully", data));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    await AuthService.logout(refreshToken);
    return res.json(new ApiResponse(true, "Logout successful"));
  } catch (err: any) {
    return res.status(400).json(new ApiResponse(false, err.message));
  }
};
