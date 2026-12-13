import mongoose from "mongoose";
import Account from "../models/Account.js";
import Transaction from "../models/Transaction.js";
import Transfer from "../models/Transfer.js";
import { validateAccount, validateTransfer } from "../utils/validation.js";

export async function listAccounts(req, res, next) {
  try {
    const accounts = await Account.find({ user: req.user._id }).sort({ createdAt: 1 }).lean();
    const ids = accounts.map(account => account._id);
    if (!ids.length) return res.json([]);
    const [transactionTotals, transfers] = await Promise.all([
      Transaction.aggregate([
        { $match: { user: req.user._id, account: { $in: ids } } },
        { $group: { _id: { account: "$account", type: "$type" }, total: { $sum: "$amount" } } }
      ]),
      Transfer.find({ user: req.user._id, $or: [{ fromAccount: { $in: ids } }, { toAccount: { $in: ids } }] }).lean()
    ]);
    return res.json(accounts.map(account => {
      const income = transactionTotals.find(row => String(row._id.account) === String(account._id) && row._id.type === "income")?.total || 0;
      const expenses = transactionTotals.find(row => String(row._id.account) === String(account._id) && row._id.type === "expense")?.total || 0;
      const sent = transfers.filter(transfer => String(transfer.fromAccount) === String(account._id)).reduce((sum, transfer) => sum + transfer.amount, 0);
      const received = transfers.filter(transfer => String(transfer.toAccount) === String(account._id)).reduce((sum, transfer) => sum + transfer.amount, 0);
      return { ...account, balance: account.openingBalance + income - expenses - sent + received };
    }));
  } catch (error) { return next(error); }
}

export async function createAccount(req, res, next) {
  try {
    const problem = validateAccount(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const account = await Account.create({ user: req.user._id, name: req.body.name.trim(), type: req.body.type, openingBalance: Number(req.body.openingBalance || 0) });
    return res.status(201).json(account);
  } catch (error) { return next(error); }
}

export async function updateAccount(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid account ID" });
    const problem = validateAccount(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const account = await Account.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { name: req.body.name.trim(), type: req.body.type, openingBalance: Number(req.body.openingBalance || 0) },
      { new: true, runValidators: true }
    );
    if (!account) return res.status(404).json({ message: "Account not found" });
    return res.json(account);
  } catch (error) { return next(error); }
}

export async function deleteAccount(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid account ID" });
    const filter = { _id: req.params.id, user: req.user._id };
    const [account, transactions, transfers] = await Promise.all([
      Account.findOne(filter),
      Transaction.exists({ user: req.user._id, account: req.params.id }),
      Transfer.exists({ user: req.user._id, $or: [{ fromAccount: req.params.id }, { toAccount: req.params.id }] })
    ]);
    if (!account) return res.status(404).json({ message: "Account not found" });
    if (transactions || transfers) return res.status(409).json({ message: "Reassign or remove linked transactions and transfers before deleting this account" });
    await account.deleteOne();
    return res.json({ message: "Account deleted" });
  } catch (error) { return next(error); }
}

export async function listTransfers(req, res, next) {
  try {
    const transfers = await Transfer.find({ user: req.user._id }).populate("fromAccount", "name type").populate("toAccount", "name type").sort({ date: -1 }).limit(500);
    return res.json(transfers);
  } catch (error) { return next(error); }
}

export async function createTransfer(req, res, next) {
  try {
    const problem = validateTransfer(req.body);
    if (problem) return res.status(400).json({ message: problem });
    const { fromAccount, toAccount } = req.body;
    if (fromAccount === toAccount) return res.status(400).json({ message: "Choose two different accounts" });
    const ownedAccounts = await Account.find({ user: req.user._id, _id: { $in: [fromAccount, toAccount] } }).select("_id");
    if (ownedAccounts.length !== 2) return res.status(404).json({ message: "One or both accounts were not found" });
    const transfer = await Transfer.create({ user: req.user._id, fromAccount, toAccount, amount: Number(req.body.amount), date: req.body.date || new Date(), note: (req.body.note || "").trim() });
    return res.status(201).json(transfer);
  } catch (error) { return next(error); }
}

export async function deleteTransfer(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid transfer ID" });
    const transfer = await Transfer.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!transfer) return res.status(404).json({ message: "Transfer not found" });
    return res.json({ message: "Transfer deleted" });
  } catch (error) { return next(error); }
}