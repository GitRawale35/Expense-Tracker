import { Router } from "express";
import { getAdminStats, listUsers, updateUserStatus } from "../controllers/adminController.js";
import { protect, requireAdmin } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect, requireAdmin);
router.get("/stats", getAdminStats);
router.get("/users", listUsers);
router.patch("/users/:id/status", updateUserStatus);
export default router;