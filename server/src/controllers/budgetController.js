import mongoose from "mongoose";
import Budget from "../models/Budget.js";
import Notification from "../models/Notification.js";
import Transaction from "../models/Transaction.js";
import { parseBudgetPeriod, validateBudget } from "../utils/validation.js";

export async function listBudgets(req, res, next) {
  try {
    const { year, month, error } = parseBudgetPeriod(req.query);
    if (error) return res.status(400).json({ message: error });

    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    const [budgets, totals] = await Promise.all([
      Budget.find({ user: req.user._id, year, month }).sort({ category: 1 }),
      Transaction.aggregate([
        { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
        { $group: { _id: "$category", used: { $sum: "$amount" } } }
      ])
    ]);

    const usedByCategory = new Map(totals.map(row => [row._id, row.used]));
    const totalUsed = totals.reduce((sum, row) => sum + row.used, 0);
    const notificationWrites = [];
    const budgetRows = budgets.map(budget => {
      const used = budget.category ? usedByCategory.get(budget.category) || 0 : totalUsed;
      const percent = budget.amount ? used / budget.amount * 100 : 0;
      const status = percent >= 100 ? "reached" : percent >= 80 ? "warning" : "on-track";
      if (status !== "on-track") {
        const label = budget.category || "Overall spending";
        const eventKey = `budget:${budget._id}:${status}`;
        notificationWrites.push(Notification.updateOne(
          { user: req.user._id, eventKey },
          { $setOnInsert: { user: req.user._id, eventKey, type: "budget", title: status === "reached" ? "Budget limit reached" : "Budget is 80% used", message: `${label} is at ${Math.round(percent)}% of its ${month}/${year} limit.` } },
          { upsert: true }
        ));
      }
      return {
        _id: budget._id,
        category: budget.category,
        year: budget.year,
        month: budget.month,
        amount: budget.amount,
        used,
        remaining: Math.max(budget.amount - used, 0),
        percent: Math.round(percent * 10) / 10,
        status
      };
    });
    await Promise.all(notificationWrites);
    return res.json(budgetRows);
  } catch (error) { return next(error); }
}

export async function setBudget(req, res, next) {
  try {
    const problem = validateBudget(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const { year, month, amount } = req.body;
    const category = req.body.category.trim();
    const budget = await Budget.findOneAndUpdate(
      { user: req.user._id, year, month, category },
      { $set: { amount: Number(amount) } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    return res.status(200).json(budget);
  } catch (error) { return next(error); }
}

export async function deleteBudget(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid budget ID" });
    const budget = await Budget.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!budget) return res.status(404).json({ message: "Budget not found" });
    return res.json({ message: "Budget deleted" });
  } catch (error) { return next(error); }
}