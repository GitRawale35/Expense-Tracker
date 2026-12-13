import mongoose from "mongoose";
import SavingsGoal from "../models/SavingsGoal.js";
import { validateGoalContribution, validateSavingsGoal } from "../utils/validation.js";

function goalResponse(goal) {
  const savedAmount = goal.contributions.reduce((sum, contribution) => sum + contribution.amount, 0);
  return { ...goal.toObject(), savedAmount, remaining: Math.max(goal.targetAmount - savedAmount, 0), percent: Math.min(100, Math.round(savedAmount / goal.targetAmount * 1000) / 10) };
}

export async function listGoals(req, res, next) {
  try {
    const goals = await SavingsGoal.find({ user: req.user._id }).sort({ targetDate: 1, createdAt: -1 });
    return res.json(goals.map(goalResponse));
  } catch (error) { return next(error); }
}

export async function createGoal(req, res, next) {
  try {
    const problem = validateSavingsGoal(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const goal = await SavingsGoal.create({ user: req.user._id, title: req.body.title.trim(), targetAmount: Number(req.body.targetAmount), targetDate: new Date(req.body.targetDate), description: (req.body.description || "").trim() });
    return res.status(201).json(goalResponse(goal));
  } catch (error) { return next(error); }
}

export async function updateGoal(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid goal ID" });
    const problem = validateSavingsGoal(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const goal = await SavingsGoal.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { title: req.body.title.trim(), targetAmount: Number(req.body.targetAmount), targetDate: new Date(req.body.targetDate), description: (req.body.description || "").trim() },
      { new: true, runValidators: true }
    );
    if (!goal) return res.status(404).json({ message: "Savings goal not found" });
    return res.json(goalResponse(goal));
  } catch (error) { return next(error); }
}

export async function addContribution(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid goal ID" });
    const problem = validateGoalContribution(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const goal = await SavingsGoal.findOne({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ message: "Savings goal not found" });
    goal.contributions.push({ amount: Number(req.body.amount), date: req.body.date ? new Date(req.body.date) : new Date(), note: (req.body.note || "").trim() });
    await goal.save();
    return res.status(201).json(goalResponse(goal));
  } catch (error) { return next(error); }
}

export async function deleteGoal(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid goal ID" });
    const goal = await SavingsGoal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ message: "Savings goal not found" });
    return res.json({ message: "Savings goal deleted" });
  } catch (error) { return next(error); }
}