import { Router } from "express";
// import { authGuard } from "../../middlewares/auth.middleware";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { createCategory, getCategories, updateCategory } from "./categories.controller";
const categoriesRouter = Router();

// Todas las rutas de categorías deben estar protegidas
categoriesRouter.post("/", authMiddleware, createCategory);
categoriesRouter.get("/", authMiddleware, getCategories);
categoriesRouter.put("/:id", authMiddleware, updateCategory);

export default categoriesRouter;
