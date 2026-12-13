import { Router } from "express";
import { rates } from "../controllers/currencyController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);
router.get("/rates", rates);
export default router;