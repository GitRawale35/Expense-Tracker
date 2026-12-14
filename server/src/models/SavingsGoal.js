import mongoose from "mongoose";

const contributionSchema = new mongoose.Schema({
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true, default: Date.now },
  note: { type: String, trim: true, maxlength: 160, default: "" }
}, { timestamps: true });

const savingsGoalSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  seedKey: { type: String, trim: true, select: false },
  title: { type: String, required: true, trim: true, maxlength: 80 },
  targetAmount: { type: Number, required: true, min: 0.01 },
  targetDate: { type: Date, required: true },
  description: { type: String, trim: true, maxlength: 300, default: "" },
  contributions: { type: [contributionSchema], default: [] }
}, { timestamps: true });

savingsGoalSchema.index({ user: 1, targetDate: 1 });
savingsGoalSchema.index({ user: 1, seedKey: 1 }, { unique: true, partialFilterExpression: { seedKey: { $type: "string" } } });
export default mongoose.model("SavingsGoal", savingsGoalSchema);