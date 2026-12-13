import mongoose from "mongoose";

const budgetSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    month: { type: Number, required: true, min: 1, max: 12 },
    category: { type: String, trim: true, maxlength: 40, default: "" },
    amount: { type: Number, required: true, min: 0.01 }
  },
  { timestamps: true }
);

budgetSchema.index({ user: 1, year: 1, month: 1, category: 1 }, { unique: true });
export default mongoose.model("Budget", budgetSchema);