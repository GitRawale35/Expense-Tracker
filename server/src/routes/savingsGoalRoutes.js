import { Router } from "express";
import { addContribution, createGoal, deleteGoal, listGoals, updateGoal } from "../controllers/savingsGoalController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);
router.route("/").get(listGoals).post(createGoal);
router.route("/:id").put(updateGoal).delete(deleteGoal);
router.post("/:id/contributions", addContribution);
export default router;