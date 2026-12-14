import dotenv from "dotenv";
import mongoose from "mongoose";
import Account from "../src/models/Account.js";
import RecurringTransaction from "../src/models/RecurringTransaction.js";
import SavingsGoal from "../src/models/SavingsGoal.js";
import Transfer from "../src/models/Transfer.js";
import User from "../src/models/User.js";

dotenv.config();

const accountSeeds = [
  { key: "primary-bank", name: "Primary Bank", type: "bank", openingBalance: 600000 },
  { key: "upi-wallet", name: "UPI Wallet", type: "upi", openingBalance: 18000 },
  { key: "cash-wallet", name: "Cash Wallet", type: "cash", openingBalance: 7000 }
];

const goalSeeds = [
  { key: "emergency-reserve", title: "Emergency Reserve", targetAmount: 300000, targetDate: "2027-12-31", description: "Build a six-month safety buffer", contributions: [{ amount: 50000, date: "2026-11-01", note: "Initial reserve" }, { amount: 35000, date: "2026-12-01", note: "Monthly savings" }] },
  { key: "laptop-upgrade", title: "Laptop Upgrade", targetAmount: 120000, targetDate: "2027-06-30", description: "Save toward a work and study laptop", contributions: [{ amount: 30000, date: "2026-11-14", note: "First contribution" }, { amount: 12500, date: "2026-12-05", note: "Monthly savings" }] },
  { key: "annual-trip", title: "Annual Trip", targetAmount: 80000, targetDate: "2027-08-31", description: "A planned annual holiday", contributions: [{ amount: 22000, date: "2026-11-20", note: "Travel fund started" }, { amount: 9000, date: "2026-12-10", note: "Monthly savings" }] }
];

const recurringSeeds = [
  { key: "monthly-salary", title: "Monthly salary", amount: 1000000, type: "income", category: "Salary", description: "Monthly salary credit", account: "primary-bank", frequency: "monthly", nextRunAt: "2027-01-01" },
  { key: "monthly-room-rent", title: "Room rent", amount: 25000, type: "expense", category: "Room Rent", description: "Monthly room rent", account: "primary-bank", frequency: "monthly", nextRunAt: "2027-01-01" },
  { key: "monthly-electricity", title: "Electricity and bills", amount: 5000, type: "expense", category: "Electricity & Bills", description: "Monthly utilities", account: "primary-bank", frequency: "monthly", nextRunAt: "2027-01-05" },
  { key: "monthly-phone-internet", title: "Phone and internet", amount: 1500, type: "expense", category: "Utilities", description: "Phone and home internet plan", account: "upi-wallet", frequency: "monthly", nextRunAt: "2027-01-07" },
  { key: "monthly-streaming", title: "Streaming subscriptions", amount: 1200, type: "expense", category: "Entertainment", description: "Monthly streaming services", account: "upi-wallet", frequency: "monthly", nextRunAt: "2027-01-10" }
];

async function seed() {
  const emailIndex = process.argv.indexOf("--email");
  const emailValue = emailIndex >= 0 ? process.argv[emailIndex + 1] : process.env.SEED_USER_EMAIL;
  const email = (emailValue || "").trim().toLowerCase();
  if (!email) throw new Error("Pass an existing account email with --email or SEED_USER_EMAIL.");

  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/expense_tracker");
  await Promise.all([Account.init(), SavingsGoal.init(), RecurringTransaction.init(), Transfer.init()]);
  const user = await User.findOne({ email }).select("_id email");
  if (!user) throw new Error(`No existing PocketWise user found for ${email}. No records were seeded.`);

  const accountsByKey = new Map();
  const created = { accounts: 0, goals: 0, recurring: 0, transfers: 0 };
  const preserved = { accounts: 0, goals: 0, recurring: 0, transfers: 0 };

  for (const seed of accountSeeds) {
    let account = await Account.findOne({ user: user._id, name: seed.name });
    if (account) preserved.accounts += 1;
    else {
      try {
        account = await Account.create({ user: user._id, name: seed.name, type: seed.type, openingBalance: seed.openingBalance });
        created.accounts += 1;
      } catch (error) {
        if (error.code !== 11000) throw error;
        account = await Account.findOne({ user: user._id, name: seed.name });
        preserved.accounts += 1;
      }
    }
    accountsByKey.set(seed.key, account._id);
  }

  for (const seed of goalSeeds) {
    const seedKey = `pocketwise:finance-prototype:${seed.key}`;
    if (await SavingsGoal.exists({ user: user._id, seedKey })) { preserved.goals += 1; continue; }
    try {
      await SavingsGoal.create({ user: user._id, seedKey, title: seed.title, targetAmount: seed.targetAmount, targetDate: new Date(`${seed.targetDate}T12:00:00.000Z`), description: seed.description, contributions: seed.contributions.map(item => ({ amount: item.amount, date: new Date(`${item.date}T12:00:00.000Z`), note: item.note })) });
      created.goals += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      preserved.goals += 1;
    }
  }

  for (const seed of recurringSeeds) {
    const seedKey = `pocketwise:finance-prototype:${seed.key}`;
    if (await RecurringTransaction.exists({ user: user._id, seedKey })) { preserved.recurring += 1; continue; }
    try {
      await RecurringTransaction.create({ user: user._id, seedKey, title: seed.title, amount: seed.amount, type: seed.type, category: seed.category, description: seed.description, account: accountsByKey.get(seed.account), frequency: seed.frequency, nextRunAt: new Date(`${seed.nextRunAt}T09:00:00.000Z`), active: true });
      created.recurring += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      preserved.recurring += 1;
    }
  }

  const transferKey = "pocketwise:finance-prototype:bank-to-upi-2026-12";
  if (await Transfer.exists({ user: user._id, seedKey: transferKey })) preserved.transfers += 1;
  else {
    try {
      await Transfer.create({ user: user._id, seedKey: transferKey, fromAccount: accountsByKey.get("primary-bank"), toAccount: accountsByKey.get("upi-wallet"), amount: 3000, date: new Date("2026-12-13T12:00:00.000Z"), note: "Prototype monthly spending float" });
      created.transfers += 1;
    } catch (error) {
      if (error.code !== 11000) throw error;
      preserved.transfers += 1;
    }
  }

  console.log(JSON.stringify({ user: email, created, preserved, policy: "Existing accounts, goals, rules, transfers, transactions, and budgets were preserved." }, null, 2));
}

try {
  await seed();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}