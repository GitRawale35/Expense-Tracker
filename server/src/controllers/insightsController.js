import Transaction from "../models/Transaction.js";

export async function getInsights(req, res, next) {
  try {
    const now = req.query.date ? new Date(req.query.date) : new Date();
    if (Number.isNaN(now.getTime())) return res.status(400).json({ message: "Invalid insights date" });
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const previousStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
    const [current, previous, categories] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id, date: { $gte: start, $lt: end } } },
        { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } }
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id, type: "expense", date: { $gte: previousStart, $lt: start } } },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]),
      Transaction.aggregate([
        { $match: { user: req.user._id, type: "expense", date: { $gte: start, $lt: end } } },
        { $group: { _id: "$category", total: { $sum: "$amount" } } },
        { $sort: { total: -1 } }
      ])
    ]);
    const income = current.find(row => row._id === "income")?.total || 0;
    const expenses = current.find(row => row._id === "expense")?.total || 0;
    const previousExpenses = previous[0]?.total || 0;
    const savings = income - expenses;
    const savingsRate = income ? savings / income * 100 : 0;
    const insights = [];
    const topCategory = categories[0];
    if (topCategory && expenses > 0 && topCategory.total / expenses >= 0.3) {
      insights.push({ type: "focus", title: `${topCategory._id} is your largest expense`, detail: `It represents ${Math.round(topCategory.total / expenses * 100)}% of this month's recorded spending. Review that category for a practical spending cap.` });
    }
    if (previousExpenses > 0 && expenses > previousExpenses * 1.2) {
      insights.push({ type: "trend", title: "Spending is up this month", detail: `Recorded expenses are ${Math.round((expenses / previousExpenses - 1) * 100)}% higher than last month.` });
    } else if (previousExpenses > 0 && expenses < previousExpenses * 0.8) {
      insights.push({ type: "positive", title: "Spending is down this month", detail: `Recorded expenses are ${Math.round((1 - expenses / previousExpenses) * 100)}% lower than last month.` });
    }
    if (income > 0 && savingsRate < 20) insights.push({ type: "suggestion", title: "Build a larger savings buffer", detail: `Current net savings are ${Math.max(0, Math.round(savingsRate))}% of recorded income. Review flexible spending and choose a realistic monthly target.` });
    if (!insights.length) insights.push({ type: "positive", title: "Your month is on track", detail: "There are no major spending concentration or month-over-month changes in the recorded data." });
    const monthName = start.toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
    return res.json({ month: monthName, income, expenses, savings, savingsRate: Math.round(savingsRate * 10) / 10, previousExpenses, categories: categories.slice(0, 6).map(row => ({ category: row._id, amount: row.total })), insights, generatedAt: new Date() });
  } catch (error) { return next(error); }
}