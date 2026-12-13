import { Router } from "express";
import { createRecurring, deleteRecurring, listRecurring, updateRecurring } from "../controllers/recurringController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);
router.route("/").get(listRecurring).post(createRecurring);
router.route("/:id").put(updateRecurring).delete(deleteRecurring);
export default router;