import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import authRoutes from "./src/routes/authRoutes.js";
import budgetRoutes from "./src/routes/budgetRoutes.js";
import notificationRoutes from "./src/routes/notificationRoutes.js";
import accountRoutes from "./src/routes/accountRoutes.js";
import recurringRoutes from "./src/routes/recurringRoutes.js";
import analyticsRoutes from "./src/routes/analyticsRoutes.js";
import currencyRoutes from "./src/routes/currencyRoutes.js";
import insightsRoutes from "./src/routes/insightsRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import { startRecurringScheduler } from "./src/services/recurringScheduler.js";
import savingsGoalRoutes from "./src/routes/savingsGoalRoutes.js";
import transactionRoutes from "./src/routes/transactionRoutes.js";
import { notFound, errorHandler } from "./src/middleware/errorMiddleware.js";

dotenv.config();

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map(value => value.trim());
app.disable("x-powered-by");
app.use(cors({ origin: (origin, callback) => {
  if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
  return callback(new Error("Origin is not allowed by CORS"));
} }));
app.use(express.json({ limit: "256kb" }));

app.get("/", (_req, res) => res.json({ name: "PocketWise API", status: "running" }));
app.get("/health", (_req, res) => res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" }));
app.use("/api/auth", authRoutes);
app.use("/api/budgets", budgetRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/recurring", recurringRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/currency", currencyRoutes);
app.use("/api/insights", insightsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/goals", savingsGoalRoutes);
app.use("/api/transactions", transactionRoutes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be set to a random value with at least 32 characters.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expense_tracker");
  console.log("MongoDB connected");
  startRecurringScheduler();
  app.listen(PORT, () => console.log(`PocketWise API listening on port ${PORT}`));
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
  process.exit(1);
}
