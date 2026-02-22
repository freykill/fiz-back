import { Router } from "express";
import { register, login, refreshToken, forgotPassword, resetPassword, logout } from "./auth.controller";

const authRoutes = Router();

// Rutas del módulo AUTH
authRoutes.post("/register", register);
authRoutes.post("/login", login);
authRoutes.post("/refresh", refreshToken);
// authRoutes.post("/forgot-password", forgotPassword);
// authRoutes.post("/reset-password", resetPassword);
authRoutes.post("/logout", logout);

export default authRoutes;
