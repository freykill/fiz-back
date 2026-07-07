import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login, refreshToken, forgotPassword, resetPassword, logout } from "./auth.controller";

// Frena fuerza bruta sobre credenciales: 20 intentos por IP cada 15 min
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later" },
});

const authRoutes = Router();

// Rutas del módulo AUTH
authRoutes.post("/register", authLimiter, register);
authRoutes.post("/login", authLimiter, login);
authRoutes.post("/refresh", refreshToken);
// authRoutes.post("/forgot-password", forgotPassword);
// authRoutes.post("/reset-password", resetPassword);
authRoutes.post("/logout", logout);

export default authRoutes;
