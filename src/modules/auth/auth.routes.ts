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

// El refresh es legítimo cada ~15 min por sesión: 60 por IP cada 15 min
// alcanza de sobra y frena el abuso contra la tabla de sesiones
const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts, try again later" },
});

const authRoutes = Router();

// Rutas del módulo AUTH
authRoutes.post("/register", authLimiter, register);
authRoutes.post("/login", authLimiter, login);
authRoutes.post("/refresh", refreshLimiter, refreshToken);
// authRoutes.post("/forgot-password", forgotPassword);
// authRoutes.post("/reset-password", resetPassword);
authRoutes.post("/logout", logout);

export default authRoutes;
