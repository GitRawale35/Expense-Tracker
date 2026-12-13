import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Pause, Play, Plus, Trash2 } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

const blank = () => ({ title: "", amount: "", type: "expense", category: "Bills", description: "", account: "", frequency: "monthly", nextRunAt: new Date().toISOString().slice(0, 10) });

export default function RecurringPayments() {
  const [rules, setRules] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    try {
      const [ruleResponse, accountResponse] = await Promise.all([api.get("/recurring"), api.get("/accounts")]);
      setRules(ruleResponse.data);
      setAccounts(accountResponse.data);
    } catch (err) { setError(err.response?.data?.message || "Could not load recurring transactions."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function createRule(event) {
    event.preventDefault();
    try {
      await api.post("/recurring", { ...form, amount: Number(form.amount), account: form.account || null });
      setForm(blank());
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not create this schedule."); }
  }

  async function toggleRule(rule) {
    try { await api.put(`/recurring/${rule._id}`, { active: !rule.active }); await load(); }
    catch (err) { setError(err.response?.data?.message || "Could not update this schedule."); }
  }

  async function cancelRule(rule) {
    if (!window.confirm(`Cancel the recurring ${rule.type} “${rule.title}”? Existing transactions will remain.`)) return;
    try { await api.delete(`/recurring/${rule._id}`); await load(); }
    catch (err) { setError(err.response?.data?.message || "Could not cancel this schedule."); }
  }

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">AUTOMATE REGULAR ENTRIES</span><h1>Recurring payments</h1><p className="muted">Scheduled income and expenses are added automatically.</p></div></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="budget-content">
        <form className="panel budget-form" onSubmit={createRule}>
          <div className="panel-heading"><div><h2>Create a schedule</h2><p className="muted">Due items are processed by the server.</p></div><CalendarClock size={18}/></div>
          <label>Name<input value={form.title} maxLength="100" onChange={event => setForm({ ...form, title: event.target.value })} placeholder="e.g. Monthly salary" required /></label>
          <div className="form-grid"><label>Amount (₹)<input type="number" min="0.01" step="0.01" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} required /></label><label>Next date<input type="date" value={form.nextRunAt} onChange={event => setForm({ ...form, nextRunAt: event.target.value })} required /></label></div>
          <div className="form-grid"><label>Type<select value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}><option value="expense">Expense</option><option value="income">Income</option></select></label><label>Frequency<select value={form.frequency} onChange={event => setForm({ ...form, frequency: event.target.value })}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></label></div>
          <div className="form-grid"><label>Category<input value={form.category} maxLength="40" onChange={event => setForm({ ...form, category: event.target.value })} required /></label><label>Account<select value={form.account} onChange={event => setForm({ ...form, account: event.target.value })}><option value="">Unassigned</option>{accounts.map(account => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label></div>
          <label>Description <span className="optional">Optional</span><textarea rows="2" maxLength="500" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })}/></label>
          <div className="budget-form-actions"><button className="button button-primary" type="submit"><Plus size={16}/> Schedule transaction</button></div>
        </form>
        <div className="panel budget-list">
          <div className="panel-heading"><div><h2>Your schedules</h2><p className="muted">Retries use unique occurrence keys to avoid duplicates.</p></div><span className="count-pill">{rules.length} total</span></div>
          {loading ? <div className="empty-state">Loading schedules...</div> : rules.length === 0 ? <div className="empty-state"><CalendarClock size={28}/><strong>No recurring transactions</strong><span>Set up income or expenses that repeat regularly.</span></div> : <div className="budget-rows">{rules.map(rule => <article className="recurring-row" key={rule._id}>
            <div className={`transaction-icon ${rule.type}`}>{rule.type === "income" ? "+" : "−"}</div>
            <div className="transaction-info"><strong>{rule.title}</strong><span>{rule.category} · {rule.frequency} · Next {new Date(rule.nextRunAt).toLocaleDateString("en-IN")}{rule.account && ` · ${accounts.find(account => account._id === rule.account)?.name || "Account"}`}</span><small>{money(rule.amount)} · {rule.active ? "Active" : "Paused"}</small></div>
            <button className="icon-button" type="button" title={rule.active ? "Pause schedule" : "Resume schedule"} aria-label={rule.active ? `Pause ${rule.title}` : `Resume ${rule.title}`} onClick={() => toggleRule(rule)}>{rule.active ? <Pause size={16}/> : <Play size={16}/>}</button>
            <button className="icon-button" type="button" title="Cancel schedule" aria-label={`Cancel ${rule.title}`} onClick={() => cancelRule(rule)}><Trash2 size={16}/></button>
          </article>)}</div>}
        </div>
      </section>
    </Layout>
  );
}