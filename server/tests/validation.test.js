import test from "node:test";
import assert from "node:assert/strict";
import { parseBudgetPeriod, parseDateRange, validateAccount, validateBudget, validateGoalContribution, validateLogin, validatePasswordChange, validateProfilePhoto, validateProfileUpdate, validateRecurringTransaction, validateRegistration, validateSavingsGoal, validateTransaction, validateTransfer } from "../src/utils/validation.js";

test("registration rejects missing and weak credentials", () => {
  assert.equal(validateRegistration({ name: " ", email: "a@b.com", password: "password123" }), "Name is required");
  assert.equal(validateRegistration({ name: "A", email: "not-an-email", password: "password123" }), "A valid email address is required");
  assert.equal(validateRegistration({ name: "A", email: "a@b.com", password: "1234567" }), "Password must be at least 8 characters");
});

test("registration accepts valid credentials", () => {
  assert.equal(validateRegistration({ name: "Taylor", email: "taylor@example.com", password: "secure-pass-1" }), null);
});

test("login requires both email and password", () => {
  assert.equal(validateLogin({ email: "person@example.com" }), "Email and password are required");
  assert.equal(validateLogin({ email: "person@example.com", password: "secret" }), null);
});

test("profile photo accepts bounded image data and rejects other input", () => {
  assert.equal(validateProfilePhoto({ profilePhoto: "data:image/jpeg;base64,aGVsbG8=" }), null);
  assert.equal(validateProfilePhoto({ profilePhoto: "" }), null);
  assert.equal(validateProfilePhoto({ profilePhoto: "https://example.com/photo.jpg" }), "Profile photo must be a JPEG, PNG, or WebP image");
  assert.equal(validateProfilePhoto({ profilePhoto: `data:image/jpeg;base64,${"a".repeat(180000)}` }), "Profile photo must be 180 KB or smaller");
});

test("profile preferences and password changes validate inputs", () => {
  assert.equal(validateProfileUpdate({ name: "Alex", email: "alex@example.com", currency: "USD", theme: "dark" }), null);
  assert.ok(validateProfileUpdate({ name: "Alex", email: "alex@example.com", currency: "GBP" }));
  assert.equal(validatePasswordChange({ currentPassword: "current", newPassword: "new-pass-123" }), null);
  assert.ok(validatePasswordChange({ currentPassword: "current", newPassword: "short" }));
});

test("budgets validate amounts, categories, and periods", () => {
  assert.equal(validateBudget({ year: 2026, month: 12, category: "Food", amount: 15000 }), null);
  assert.equal(validateBudget({ year: 2026, month: 13, amount: 1000 }), "Month must be between 1 and 12");
  assert.equal(validateBudget({ year: 2026, month: 12, amount: 0 }), "Budget amount must be a number greater than zero");
  assert.deepEqual(parseBudgetPeriod({ year: "2026", month: "12" }), { year: 2026, month: 12 });
  assert.equal(parseBudgetPeriod({ year: "bad", month: 12 }).error, "Year must be between 2000 and 2100");
});

test("savings goals and contributions validate their required values", () => {
  const goal = { title: "Emergency fund", targetAmount: 100000, targetDate: "2027-12-01" };
  assert.equal(validateSavingsGoal(goal), null);
  assert.ok(validateSavingsGoal({ ...goal, targetAmount: 0 }));
  assert.ok(validateSavingsGoal({ ...goal, targetDate: "invalid" }));
  assert.equal(validateGoalContribution({ amount: 2500, note: "Monthly savings" }), null);
  assert.ok(validateGoalContribution({ amount: -1 }));
});

test("accounts and transfers validate types, amounts and account IDs", () => {
  assert.equal(validateAccount({ name: "Everyday UPI", type: "upi", openingBalance: 500 }), null);
  assert.ok(validateAccount({ name: "", type: "cash" }));
  assert.ok(validateAccount({ name: "Card", type: "credit" }));
  assert.equal(validateTransfer({ fromAccount: "507f1f77bcf86cd799439011", toAccount: "507f1f77bcf86cd799439012", amount: 100 }), null);
  assert.ok(validateTransfer({ fromAccount: "bad", toAccount: "507f1f77bcf86cd799439012", amount: 100 }));
  assert.ok(validateTransfer({ fromAccount: "507f1f77bcf86cd799439011", toAccount: "507f1f77bcf86cd799439012", amount: 0 }));
});

test("recurring transactions validate frequency and next run date", () => {
  const recurring = { title: "Monthly rent", amount: 25000, type: "expense", category: "Housing", frequency: "monthly", nextRunAt: "2027-01-01" };
  assert.equal(validateRecurringTransaction(recurring), null);
  assert.ok(validateRecurringTransaction({ ...recurring, frequency: "yearly" }));
  assert.ok(validateRecurringTransaction({ ...recurring, nextRunAt: "soon" }));
});

test("transaction validation rejects invalid amount, type and oversized fields", () => {
  const valid = { title: "Groceries", amount: 450, type: "expense", category: "Food", description: "Weekly shopping", date: "2026-12-01" };
  assert.equal(validateTransaction({ ...valid, amount: 0 }), "Amount must be a number greater than zero");
  assert.equal(validateTransaction({ ...valid, type: "transfer" }), "Type must be income or expense");
  assert.equal(validateTransaction({ ...valid, title: "x".repeat(101) }), "Title must be 100 characters or fewer");
  assert.equal(validateTransaction({ ...valid, date: "not-a-date" }), "Please provide a valid date");
  assert.equal(validateTransaction(valid), null);
});

test("date range parser validates and builds inclusive date bounds", () => {
  assert.ok(parseDateRange({ from: "not-a-date" }).error);
  assert.ok(parseDateRange({ from: "2026-12-10", to: "2026-12-01" }).error);
  const parsed = parseDateRange({ from: "2026-12-01", to: "2026-12-05" });
  assert.ok(parsed.range.$gte instanceof Date);
  assert.equal(parsed.range.$lte.getHours(), 23);
});
