import { Router } from "express";
import {
  listTransactions, createTransaction, updateTransaction, deleteTransaction, summary
} from "../controllers/transactionController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);
router.get("/summary", summary);
router.route("/").get(listTransactions).post(createTransaction);
router.route("/:id").put(updateTransaction).delete(deleteTransaction);
export default router;
