import Transaction from "../models/Transaction.js";
import RecurringTransaction from "../models/RecurringTransaction.js";

function parsePeriod(req) {
  const period = req.query.period || "month";
  if (!["week", "month", "year"].includes(period)) return { error: "Period must be week, month, or year" };
  const anchor = req.query.date ? new Date(req.query.date) : new Date();
  if (Number.isNaN(anchor.getTime())) return { error: "Invalid report date" };
  let start;
  let end;
  if (period === "week") {
    start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate()));
    const weekday = (start.getUTCDay() + 6) % 7;
    start.setUTCDate(start.getUTCDate() - weekday);
    end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 7);
  } else if (period === "year") {
    start = new Date(Date.UTC(anchor.getUTCFullYear(), 0, 1));
    end = new Date(Date.UTC(anchor.getUTCFullYear() + 1, 0, 1));
  } else {
    start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
    end = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + 1, 1));
  }
  return { period, start, end };
}

export async function getAnalytics(req, res, next) {
  try {
    const { period, start, end, error } = parsePeriod(req);
    if (error) return res.status(400).json({ message: error });
    const dateFormat = period === "year" ? "%Y-%m" : "%Y-%m-%d";
    const [totals, trend, categories] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
        { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } }
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
        { $group: {
          _id: { $dateToString: { format: dateFormat, date: "$date", timezone: "UTC" } },
          income: { $sum: { $cond: [{ $eq: ["$type", "income"] }, "$amount", 0] } },
          expenses: { $sum: { $cond: [{ $eq: ["$type", "expense"] }, "$amount", 0] } }
        } },
        { $sort: { _id: 1 } }
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } }
      ])
    ]);
    const income = totals.find(row => row._id === "income")?.total || 0;
    const expenses = totals.find(row => row._id === "expense")?.total || 0;
    return res.json({ period, start, end, income, expenses, savings: income - expenses, savingsRate: income ? Math.round((income - expenses) / income * 1000) / 10 : 0, trend, categories: categories.map(row => ({ category: row._id, amount: row.total })) });
  } catch (error) { return next(error); }
}

function advance(date, frequency) {
  const next = new Date(date);
  if (frequency === "daily") next.setUTCDate(next.getUTCDate() + 1);
  else if (frequency === "weekly") next.setUTCDate(next.getUTCDate() + 7);
  else {
    const day = next.getUTCDate();
    next.setUTCDate(1);
    next.setUTCMonth(next.getUTCMonth() + 1);
    next.setUTCDate(Math.min(day, new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate()));
  }
  return next;
}

export async function getCalendar(req, res, next) {
  try {
    const year = Number(req.query.year);
    const month = Number(req.query.month);
    if (!Number.isInteger(year) || year < 2000 || year > 2100 || !Number.isInteger(month) || month < 1 || month > 12) return res.status(400).json({ message: "Provide a valid year and month" });
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 1));
    const [transactions, rules] = await Promise.all([
      Transaction.find({ user: req.user._id, date: { $gte: start, $lt: end } }).sort({ date: 1 }),
      RecurringTransaction.find({ user: req.user._id, active: true, nextRunAt: { $lt: end } }).sort({ nextRunAt: 1 })
    ]);
    const upcoming = [];
    for (const rule of rules) {
      let nextRunAt = new Date(rule.nextRunAt);
      let count = 0;
      while (nextRunAt < end && count < 100) {
        if (nextRunAt >= start) upcoming.push({ _id: `${rule._id}:${nextRunAt.toISOString().slice(0, 10)}`, title: rule.title, amount: rule.amount, type: rule.type, date: nextRunAt, frequency: rule.frequency });
        nextRunAt = advance(nextRunAt, rule.frequency);
        count += 1;
      }
    }
    return res.json({ year, month, transactions, upcoming });
  } catch (error) { return next(error); }
}