import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";

import {
    createAccountController,
	getAccountsByUserController,
	getAccountByIdController,
	updateAccountController,
	deleteAccountController,
} from "./accounts.controller";

const accountsRoutes = Router();
// Crear cuenta
accountsRoutes.post("/", authMiddleware, createAccountController);

// Listar cuentas por usuario
accountsRoutes.get("/", authMiddleware, getAccountsByUserController);

// Obtener cuenta por ID
accountsRoutes.get("/:id", authMiddleware, getAccountByIdController);

// Actualizar cuenta
accountsRoutes.put("/:id", authMiddleware, updateAccountController);

// Eliminar cuenta
accountsRoutes.delete("/:id", authMiddleware, deleteAccountController);

export default accountsRoutes;