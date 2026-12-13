import { Router } from "express";
import { createAccount, createTransfer, deleteAccount, deleteTransfer, listAccounts, listTransfers, updateAccount } from "../controllers/accountController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();
router.use(protect);
router.get("/transfers", listTransfers);
router.post("/transfers", createTransfer);
router.delete("/transfers/:id", deleteTransfer);
router.route("/").get(listAccounts).post(createAccount);
router.route("/:id").put(updateAccount).delete(deleteAccount);
export default router;