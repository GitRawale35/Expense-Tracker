import mongoose from "mongoose";
import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";
import { parseDateRange, validateTransaction } from "../utils/validation.js";

export async function listTransactions(req, res, next) {
  try {
    const filter = { user: req.user._id };
    if (req.query.type) {
      if (!["income", "expense"].includes(req.query.type)) return res.status(400).json({ message: "Type must be income or expense" });
      filter.type = req.query.type;
    }
    if (req.query.category !== undefined && typeof req.query.category !== "string") return res.status(400).json({ message: "Category filter must be a string" });
    if (req.query.search !== undefined && typeof req.query.search !== "string") return res.status(400).json({ message: "Search must be a string" });
    if (req.query.category) filter.category = req.query.category.slice(0, 40);
    if (req.query.account !== undefined) {
      if (typeof req.query.account !== "string" || (req.query.account && req.query.account !== "unassigned" && !mongoose.isValidObjectId(req.query.account))) return res.status(400).json({ message: "Invalid account filter" });
      filter.account = req.query.account === "unassigned" ? null : req.query.account;
    }
    if (req.query.search) filter.$or = [
      { title: { $regex: escapeRegex(req.query.search), $options: "i" } },
      { category: { $regex: escapeRegex(req.query.search), $options: "i" } },
      { description: { $regex: escapeRegex(req.query.search), $options: "i" } }
    ];
    const { range, error } = parseDateRange(req.query);
    if (error) return res.status(400).json({ message: error });
    if (range) filter.date = range;
    const paginated = ["page", "limit", "sortBy", "sortOrder"].some(key => req.query[key] !== undefined);
    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 25 : Number(req.query.limit);
    const sortBy = req.query.sortBy || "date";
    const sortOrder = req.query.sortOrder || "desc";
    if (paginated && (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100)) return res.status(400).json({ message: "Page must be positive and limit must be between 1 and 100" });
    if (!["date", "createdAt", "amount", "title", "category"].includes(sortBy)) return res.status(400).json({ message: "Unsupported sort field" });
    if (!["asc", "desc"].includes(sortOrder)) return res.status(400).json({ message: "Sort order must be asc or desc" });
    const sort = { [sortBy]: sortOrder === "asc" ? 1 : -1, _id: -1 };
    if (!paginated) return res.json(await Transaction.find(filter).sort({ date: -1, createdAt: -1 }).limit(500));
    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Transaction.countDocuments(filter)
    ]);
    return res.json({ items: transactions, total, page, limit, pages: Math.ceil(total / limit) });
  } catch (error) { return next(error); }
}

function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").slice(0, 100); }

export async function createTransaction(req, res, next) {
  try {
    const problem = validateTransaction(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const { title, amount, type, category, description = "", date, accountId } = req.body;
    if (accountId && !await Account.exists({ _id: accountId, user: req.user._id })) return res.status(404).json({ message: "Account not found" });
    const transaction = await Transaction.create({ user: req.user._id, account: accountId || null, title: title.trim(), amount: Number(amount), type, category: category.trim(), description: description.trim(), date: date || new Date() });
    return res.status(201).json(transaction);
  } catch (error) { return next(error); }
}

export async function updateTransaction(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid transaction ID" });
    const problem = validateTransaction(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const { title, amount, type, category, description = "", date, accountId } = req.body;
    if (accountId && !await Account.exists({ _id: accountId, user: req.user._id })) return res.status(404).json({ message: "Account not found" });
    const transaction = await Transaction.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { account: accountId || null, title: title.trim(), amount: Number(amount), type, category: category.trim(), description: description.trim(), date: date || new Date() },
      { new: true, runValidators: true }
    );
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    return res.json(transaction);
  } catch (error) { return next(error); }
}

export async function deleteTransaction(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid transaction ID" });
    const transaction = await Transaction.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!transaction) return res.status(404).json({ message: "Transaction not found" });
    return res.json({ message: "Transaction deleted" });
  } catch (error) { return next(error); }
}

export async function summary(req, res, next) {
  try {
    const rows = await Transaction.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } }
    ]);
    const income = rows.find(row => row._id === "income")?.total || 0;
    const expenses = rows.find(row => row._id === "expense")?.total || 0;
    return res.json({ income, expenses, balance: income - expenses });
  } catch (error) { return next(error); }
}
