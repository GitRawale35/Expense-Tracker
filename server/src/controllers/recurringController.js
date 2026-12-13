import mongoose from "mongoose";
import Account from "../models/Account.js";
import RecurringTransaction from "../models/RecurringTransaction.js";
import { validateRecurringTransaction } from "../utils/validation.js";

export async function listRecurring(req, res, next) {
  try { return res.json(await RecurringTransaction.find({ user: req.user._id }).sort({ active: -1, nextRunAt: 1 })); }
  catch (error) { return next(error); }
}

export async function createRecurring(req, res, next) {
  try {
    const problem = validateRecurringTransaction(req.body);
    if (problem) return res.status(400).json({ message: problem });
    if (req.body.account && !await Account.exists({ _id: req.body.account, user: req.user._id })) return res.status(404).json({ message: "Account not found" });
    const rule = await RecurringTransaction.create({
      user: req.user._id, title: req.body.title.trim(), amount: Number(req.body.amount), type: req.body.type,
      category: req.body.category.trim(), description: (req.body.description || "").trim(), account: req.body.account || null,
      frequency: req.body.frequency, nextRunAt: new Date(req.body.nextRunAt), active: true
    });
    return res.status(201).json(rule);
  } catch (error) { return next(error); }
}

export async function updateRecurring(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid recurring transaction ID" });
    if (req.body.active !== undefined) {
      if (typeof req.body.active !== "boolean") return res.status(400).json({ message: "Active must be true or false" });
      const rule = await RecurringTransaction.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { active: req.body.active }, { new: true });
      if (!rule) return res.status(404).json({ message: "Recurring transaction not found" });
      return res.json(rule);
    }
    const problem = validateRecurringTransaction(req.body);
    if (problem) return res.status(400).json({ message: problem });
    if (req.body.account && !await Account.exists({ _id: req.body.account, user: req.user._id })) return res.status(404).json({ message: "Account not found" });
    const rule = await RecurringTransaction.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, {
      title: req.body.title.trim(), amount: Number(req.body.amount), type: req.body.type, category: req.body.category.trim(),
      description: (req.body.description || "").trim(), account: req.body.account || null, frequency: req.body.frequency,
      nextRunAt: new Date(req.body.nextRunAt)
    }, { new: true, runValidators: true });
    if (!rule) return res.status(404).json({ message: "Recurring transaction not found" });
    return res.json(rule);
  } catch (error) { return next(error); }
}

export async function deleteRecurring(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid recurring transaction ID" });
    const rule = await RecurringTransaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!rule) return res.status(404).json({ message: "Recurring transaction not found" });
    return res.json({ message: "Recurring transaction cancelled" });
  } catch (error) { return next(error); }
}