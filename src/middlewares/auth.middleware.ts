import { Request, Response, NextFunction } from "express";
import { ApiResponse } from "../utils/apiResponse.helper";
import jwt from "jsonwebtoken";

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json(new ApiResponse(false, "No token provided"));
  }
  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json(new ApiResponse(false, "No token provided"));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!);
    (req as any).user = decoded;
    next();
  } catch (err) {
    return res.status(401).json(new ApiResponse(false, "Invalid token"));
  }
};
