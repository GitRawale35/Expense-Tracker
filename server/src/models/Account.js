import mongoose from "mongoose";

const accountSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  type: { type: String, enum: ["bank", "cash", "upi"], required: true },
  openingBalance: { type: Number, min: 0, default: 0 }
}, { timestamps: true });

accountSchema.index({ user: 1, name: 1 }, { unique: true });
export default mongoose.model("Account", accountSchema);