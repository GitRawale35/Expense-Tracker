import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    account: { type: mongoose.Schema.Types.ObjectId, ref: "Account", default: null, index: true },
    seedKey: { type: String, trim: true, select: false },
    recurrenceKey: { type: String, trim: true, select: false },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0.01 },
    type: { type: String, enum: ["income", "expense"], required: true },
    category: { type: String, required: true, trim: true, maxlength: 40 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    date: { type: Date, required: true, default: Date.now }
  },
  { timestamps: true }
);

transactionSchema.index({ user: 1, date: -1 });
transactionSchema.index({ user: 1, seedKey: 1 }, { unique: true, partialFilterExpression: { seedKey: { $type: "string" } } });
transactionSchema.index({ user: 1, recurrenceKey: 1 }, { unique: true, partialFilterExpression: { recurrenceKey: { $type: "string" } } });
export default mongoose.model("Transaction", transactionSchema);
