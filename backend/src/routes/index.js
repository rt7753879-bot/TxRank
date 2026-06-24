import { Router } from "express";
import {
  createTransaction,
  getUserSummary,
  getRanking,
} from "../controllers/transactionController.js";

const router = Router();

router.post("/transaction", createTransaction);
router.get("/summary/:userId", getUserSummary);
router.get("/ranking", getRanking);

export default router;
