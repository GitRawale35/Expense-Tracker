import { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "../services/api";

const categories = ["Food", "Transport", "Shopping", "Bills", "Entertainment", "Health", "Salary", "Freelance", "Other"];
const blank = { title: "", amount: "", type: "expense", category: "Food", description: "", date: new Date().toISOString().slice(0, 10), accountId: "" };

export default function TransactionForm({ open, onClose, onSave, editing }) {
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    setForm(editing ? {
      title: editing.title, amount: String(editing.amount), type: editing.type,
      category: editing.category, description: editing.description || "",
      date: new Date(editing.date).toISOString().slice(0, 10), accountId: editing.account || ""
    } : blank);
    setError("");
    if (open) api.get("/accounts").then(({ data }) => setAccounts(data)).catch(() => setAccounts([]));
  }, [editing, open]);

  if (!open) return null;
  function update(event) { setForm({ ...form, [event.target.name]: event.target.value }); }

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!form.title.trim() || Number(form.amount) <= 0 || !form.category || !form.date) {
      setError("Enter a title, valid amount, category and date.");
      return;
    }
    try {
      await onSave({ ...form, amount: Number(form.amount) });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save transaction.");
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-heading"><div><span className="eyebrow">TRANSACTION</span><h2>{editing ? "Edit transaction" : "Add transaction"}</h2></div><button type="button" className="icon-button" onClick={onClose}><X/></button></div>
        <label>Transaction name<input name="title" value={form.title} onChange={update} placeholder="e.g. Monthly groceries" maxLength="100" required/></label>
        <div className="form-grid">
          <label>Amount (₹)<input name="amount" type="number" min="0.01" step="0.01" value={form.amount} onChange={update} placeholder="0.00" required/></label>
          <label>Date<input name="date" type="date" value={form.date} onChange={update} required/></label>
        </div>
        <div className="form-grid">
          <label>Type<select name="type" value={form.type} onChange={update}><option value="expense">Expense</option><option value="income">Income</option></select></label>
          <label>Category<select name="category" value={form.category} onChange={update}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
        </div>
        {accounts.length > 0 && <label>Account<select name="accountId" value={form.accountId} onChange={update}><option value="">Unassigned</option>{accounts.map(account => <option value={account._id} key={account._id}>{account.name}</option>)}</select></label>}
        <label>Description <span className="optional">Optional</span><textarea name="description" value={form.description} onChange={update} rows="3" placeholder="Add a note..."/></label>
        {error && <div className="form-error">{error}</div>}
        <div className="modal-actions"><button type="button" className="button button-ghost" onClick={onClose}>Cancel</button><button className="button button-primary" type="submit">{editing ? "Save changes" : "Add transaction"}</button></div>
      </form>
    </div>
  );
}
