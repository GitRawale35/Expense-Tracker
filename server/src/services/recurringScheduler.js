import Notification from "../models/Notification.js";
import RecurringTransaction from "../models/RecurringTransaction.js";
import Transaction from "../models/Transaction.js";
import User from "../models/User.js";

let running = false;

function nextOccurrence(date, frequency) {
  const next = new Date(date);
  if (frequency === "daily") next.setUTCDate(next.getUTCDate() + 1);
  else if (frequency === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  else {
    const day = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + 1);
    const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
    next.setUTCDate(Math.min(day, lastDay));
  }
  return next;
}

export async function processDueRecurringTransactions(now = new Date()) {
  if (running) return;
  running = true;
  try {
    if (now.getUTCDate() === 1) {
      const users = await User.find({ isActive: { $ne: false } }).select("_id").lean();
      const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
      await Promise.all(users.map(user => Notification.updateOne(
        { user: user._id, eventKey: `monthly-review:${monthKey}` },
        { $setOnInsert: { user: user._id, eventKey: `monthly-review:${monthKey}`, type: "reminder", title: "Monthly expense review", message: "Review last month's spending and update your budgets for this month." } },
        { upsert: true }
      )));
    }
    const reminderHorizon = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const rules = await RecurringTransaction.find({ active: true, nextRunAt: { $lte: reminderHorizon } }).limit(200);
    for (const rule of rules) {
      let nextRunAt = new Date(rule.nextRunAt);
      if (nextRunAt > now) {
        const eventKey = `recurring-reminder:${rule._id}:${nextRunAt.toISOString().slice(0, 10)}`;
        await Notification.updateOne(
          { user: rule.user, eventKey },
          { $setOnInsert: { user: rule.user, eventKey, type: "reminder", title: rule.type === "income" ? "Income expected soon" : "Upcoming recurring payment", message: `${rule.title} for ${rule.amount} is scheduled for ${nextRunAt.toISOString().slice(0, 10)}.` } },
          { upsert: true }
        );
        continue;
      }
      let lastRunAt = rule.lastRunAt;
      let processed = 0;
      while (nextRunAt <= now && processed < 100) {
        const recurrenceKey = `${rule._id}:${nextRunAt.toISOString().slice(0, 10)}`;
        try {
          await Transaction.updateOne(
            { user: rule.user, recurrenceKey },
            { $setOnInsert: { user: rule.user, account: rule.account, title: rule.title, amount: rule.amount, type: rule.type, category: rule.category, description: rule.description, date: nextRunAt, recurrenceKey } },
            { upsert: true }
          );
        } catch (error) {
          if (error.code !== 11000) throw error;
        }
        const notificationKey = `recurring-processed:${recurrenceKey}`;
        await Notification.updateOne(
          { user: rule.user, eventKey: notificationKey },
          { $setOnInsert: { user: rule.user, eventKey: notificationKey, type: "reminder", title: rule.type === "income" ? "Salary credited" : "Recurring payment recorded", message: `${rule.title} for ${rule.amount} was added to your transactions.` } },
          { upsert: true }
        );
        lastRunAt = nextRunAt;
        nextRunAt = nextOccurrence(nextRunAt, rule.frequency);
        processed += 1;
      }
      if (processed) await RecurringTransaction.updateOne({ _id: rule._id, active: true, nextRunAt: rule.nextRunAt }, { $set: { nextRunAt, lastRunAt } });
    }
  } catch (error) {
    console.error("Recurring transaction scheduler error:", error.message);
  } finally { running = false; }
}

export function startRecurringScheduler() {
  void processDueRecurringTransactions();
  return setInterval(() => { void processDueRecurringTransactions(); }, 60_000);
}