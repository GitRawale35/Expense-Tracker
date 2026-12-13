import mongoose from "mongoose";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";

export async function getAdminStats(_req, res, next) {
  try {
    const activeSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [totalUsers, activeUsers, totalTransactions, totals, recentUsers, categoryStats] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ lastLoginAt: { $gte: activeSince }, isActive: { $ne: false } }),
      Transaction.countDocuments(),
      Transaction.aggregate([{ $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } }]),
      User.countDocuments({ createdAt: { $gte: activeSince } }),
      Transaction.aggregate([
        { $match: { type: "expense" } },
        { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ])
    ]);
    return res.json({ totalUsers, activeUsers, recentUsers, totalTransactions, incomeRecords: totals.find(row => row._id === "income")?.count || 0, expenseRecords: totals.find(row => row._id === "expense")?.count || 0, categoryStats: categoryStats.map(row => ({ category: row._id, total: row.total, count: row.count })) });
  } catch (error) { return next(error); }
}

export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const [users, total] = await Promise.all([
      User.find().select("name email role isActive createdAt lastLoginAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments()
    ]);
    return res.json({ users: users.map(user => ({ ...user, role: user.role || "user", isActive: user.isActive !== false })), total, page, limit, pages: Math.ceil(total / limit) });
  } catch (error) { return next(error); }
}

export async function updateUserStatus(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid user ID" });
    if (String(req.user._id) === req.params.id && req.body.isActive === false) return res.status(400).json({ message: "You cannot disable your own account" });
    if (typeof req.body.isActive !== "boolean") return res.status(400).json({ message: "isActive must be true or false" });
    const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true }).select("name email role isActive");
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.json(user);
  } catch (error) { return next(error); }
}