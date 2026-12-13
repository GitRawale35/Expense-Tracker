import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
    profilePhoto: { type: String, default: "", maxlength: 180000 },
    currency: { type: String, enum: ["INR", "USD", "EUR"], default: "INR" },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
    timezone: { type: String, default: "Asia/Kolkata", maxlength: 80 },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date, default: null },
    password: { type: String, required: true, select: false }
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
