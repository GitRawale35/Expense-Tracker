import { Router } from "express";
import { register, login, me, updateProfilePhoto, updateProfile, changePassword } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.get("/me", protect, me);
router.put("/profile-photo", protect, updateProfilePhoto);
router.patch("/profile", protect, updateProfile);
router.put("/password", protect, changePassword);
export default router;
