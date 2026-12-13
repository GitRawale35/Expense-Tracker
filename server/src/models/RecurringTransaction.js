import mongoose from "mongoose";

const recurringTransactionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  amount: { type: Number, required: true, min: 0.01 },
  type: { type: String, enum: ["income", "expense"], required: true },
  category: { type: String, required: true, trim: true, maxlength: 40 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null },
  frequency: { type: String, enum: ["daily", "weekly", "monthly"], required: true },
  nextRunAt: { type: Date, required: true },
  lastRunAt: { type: Date, default: null },
  active: { type: Boolean, default: true }
}, { timestamps: true });

recurringTransactionSchema.index({ active: 1, nextRunAt: 1 });
export default mongoose.model("RecurringTransaction", recurringTransactionSchema);