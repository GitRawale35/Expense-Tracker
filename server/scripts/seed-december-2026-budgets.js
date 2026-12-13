import dotenv from "dotenv";
import mongoose from "mongoose";
import Budget from "../src/models/Budget.js";
import Transaction from "../src/models/Transaction.js";
import User from "../src/models/User.js";

dotenv.config();

const year = 2026;
const month = 12;
const demoMarker = "PocketWise demo data: December 2026";
const categoryBudgets = [
  { category: "Food & Groceries", amount: 20000 },
  { category: "Room Rent", amount: 25000 },
  { category: "Travel", amount: 10000 },
  { category: "Electricity & Bills", amount: 5000 },
  { category: "Shopping", amount: 15000 },
  { category: "Medical", amount: 5000 },
  { category: "Entertainment", amount: 8000 },
  { category: "Other Expenses", amount: 7000 }
];
const overallBudget = { category: "", amount: 95000 };
const expenses = [
  { key: "food-groceries-01", title: "Weekly grocery run", amount: 9000, category: "Food & Groceries", date: "2026-12-03", note: "Produce, pantry staples, and household food" },
  { key: "food-groceries-02", title: "Fresh produce and pantry", amount: 4500, category: "Food & Groceries", date: "2026-12-07", note: "Mid-month grocery top-up" },
  { key: "food-groceries-03", title: "Weekend dining", amount: 3000, category: "Food & Groceries", date: "2026-12-11", note: "Meals out with family" },
  { key: "room-rent-01", title: "December room rent", amount: 25000, category: "Room Rent", date: "2026-12-01", note: "Monthly rent payment" },
  { key: "travel-01", title: "Monthly commuter pass", amount: 4000, category: "Travel", date: "2026-12-02", note: "Local commute" },
  { key: "travel-02", title: "Intercity travel", amount: 3500, category: "Travel", date: "2026-12-09", note: "Return train fare" },
  { key: "utilities-01", title: "Electricity bill", amount: 3200, category: "Electricity & Bills", date: "2026-12-04", note: "Monthly electricity bill" },
  { key: "utilities-02", title: "Internet and water", amount: 2300, category: "Electricity & Bills", date: "2026-12-08", note: "Home utility bills" },
  { key: "shopping-01", title: "Clothing", amount: 5500, category: "Shopping", date: "2026-12-06", note: "Seasonal clothing purchase" },
  { key: "shopping-02", title: "Home essentials", amount: 2500, category: "Shopping", date: "2026-12-10", note: "Small household items" },
  { key: "medical-01", title: "Doctor consultation", amount: 2500, category: "Medical", date: "2026-12-05", note: "Clinic visit" },
  { key: "medical-02", title: "Prescription medicines", amount: 1750, category: "Medical", date: "2026-12-12", note: "Monthly prescription refill" },
  { key: "entertainment-01", title: "Streaming subscriptions", amount: 1200, category: "Entertainment", date: "2026-12-01", note: "Monthly subscriptions" },
  { key: "entertainment-02", title: "Cinema and outing", amount: 2400, category: "Entertainment", date: "2026-12-13", note: "Movie tickets and refreshments" },
  { key: "other-expenses-01", title: "Home maintenance", amount: 4200, category: "Other Expenses", date: "2026-12-09", note: "Minor plumbing repair" },
  { key: "other-expenses-02", title: "Bank and service fees", amount: 3000, category: "Other Expenses", date: "2026-12-11", note: "Monthly account and service charges" }
];

async function seed() {
  const emailIndex = process.argv.indexOf("--email");
  const emailValue = emailIndex >= 0 ? process.argv[emailIndex + 1] : process.env.SEED_USER_EMAIL;
  const email = (emailValue || "").trim().toLowerCase();
  if (!email) throw new Error("Pass the existing account email with --email or SEED_USER_EMAIL.");
  if (categoryBudgets.reduce((sum, budget) => sum + budget.amount, 0) !== overallBudget.amount) {
    throw new Error("Category budget total must equal the overall monthly budget.");
  }

  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expense_tracker");
  await Promise.all([Budget.init(), Transaction.init()]);
  const user = await User.findOne({ email }).select("_id email");
  if (!user) throw new Error(`No existing PocketWise user found for ${email}. No records were seeded.`);

  let budgetsCreated = 0;
  let budgetsPreserved = 0;
  for (const budget of [overallBudget, ...categoryBudgets]) {
    const filter = { user: user._id, year, month, category: budget.category };
    if (await Budget.exists(filter)) {
      budgetsPreserved += 1;
      continue;
    }
    try {
      await Budget.create({ ...filter, amount: budget.amount });
      budgetsCreated += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      budgetsPreserved += 1;
    }
  }

  let transactionsCreated = 0;
  let transactionsPreserved = 0;
  for (const expense of expenses) {
    const seedKey = `pocketwise:${year}-${String(month).padStart(2, "0")}:${expense.key}`;
    if (await Transaction.exists({ user: user._id, seedKey })) {
      transactionsPreserved += 1;
      continue;
    }
    try {
      await Transaction.create({
        user: user._id,
        seedKey,
        title: expense.title,
        amount: expense.amount,
        type: "expense",
        category: expense.category,
        description: `${demoMarker} - ${expense.note}`,
        date: new Date(`${expense.date}T12:00:00.000Z`)
      });
      transactionsCreated += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      transactionsPreserved += 1;
    }
  }

  console.log(JSON.stringify({
    user: email,
    period: `${year}-${String(month).padStart(2, "0")}`,
    budgetsCreated,
    budgetsPreserved,
    transactionsCreated,
    transactionsPreserved,
    categoryDemoSpend: expenses.reduce((sum, expense) => sum + expense.amount, 0),
    note: "Existing budgets and transactions were preserved."
  }, null, 2));
}

try {
  await seed();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}