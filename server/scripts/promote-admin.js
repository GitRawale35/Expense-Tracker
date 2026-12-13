import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "../src/models/User.js";

dotenv.config();

try {
  const index = process.argv.indexOf("--email");
  const email = (index >= 0 ? process.argv[index + 1] : "")?.trim().toLowerCase();
  if (!email) throw new Error("Pass an existing account email with --email.");
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expense_tracker");
  const user = await User.findOneAndUpdate({ email }, { role: "admin", isActive: true }, { new: true }).select("name email role");
  if (!user) throw new Error(`No existing user found for ${email}.`);
  console.log(`Administrator enabled for ${user.email}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally { await mongoose.disconnect(); }