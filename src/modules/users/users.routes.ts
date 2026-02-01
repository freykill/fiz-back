import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { getMe, updateMe } from "./users.controller";

const userRoutes = Router();

userRoutes.get("/me", authMiddleware, getMe);
userRoutes.put("/me", authMiddleware, updateMe);

export default userRoutes;
