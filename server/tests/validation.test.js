import test from "node:test";
import assert from "node:assert/strict";
import { parseDateRange, validateLogin, validateRegistration, validateTransaction } from "../src/utils/validation.js";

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
