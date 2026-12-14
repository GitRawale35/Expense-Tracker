import mongoose from "mongoose";

const transferSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  seedKey: { type: String, trim: true, select: false },
  fromAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
  toAccount: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true },
  amount: { type: Number, required: true, min: 0.01 },
  date: { type: Date, required: true, default: Date.now },
  note: { type: String, trim: true, maxlength: 200, default: "" }
}, { timestamps: true });

transferSchema.index({ user: 1, date: -1 });
transferSchema.index({ user: 1, seedKey: 1 }, { unique: true, partialFilterExpression: { seedKey: { $type: "string" } } });
export default mongoose.model("Transfer", transferSchema);