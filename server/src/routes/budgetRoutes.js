import { Router } from "express";
import { deleteBudget, listBudgets, setBudget } from "../controllers/budgetController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);
router.route("/").get(listBudgets).put(setBudget);
router.delete("/:id", deleteBudget);
export default router;