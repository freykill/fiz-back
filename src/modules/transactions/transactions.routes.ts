import { Router } from "express";
import { authMiddleware } from "../../middlewares/auth.middleware";
import {
  createTransaction,
  getTransactions,
  updateTransaction,
} from "./transactions.controller";

const transactionsRouter = Router();

transactionsRouter.post("/", authMiddleware, createTransaction);
transactionsRouter.get("/", authMiddleware, getTransactions);
transactionsRouter.put("/:id", authMiddleware, updateTransaction);

export default transactionsRouter;
