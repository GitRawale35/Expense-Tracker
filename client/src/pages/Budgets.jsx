import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Check, Pencil, Plus, Target, Trash2 } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

export default function Budgets() {
  const [month, setMonth] = useState(currentMonth);
  const [budgets, setBudgets] = useState([]);
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [year, selectedMonth] = month.split("-").map(Number);
      const { data } = await api.get(`/budgets?year=${year}&month=${selectedMonth}`);
      setBudgets(data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load budgets.");
    } finally { setLoading(false); }
  }, [month]);

  useEffect(() => { loadBudgets(); }, [loadBudgets]);

  async function saveBudget(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const [year, selectedMonth] = month.split("-").map(Number);
      await api.put("/budgets", { year, month: selectedMonth, category: category.trim(), amount: Number(amount) });
      setCategory("");
      setAmount("");
      setEditing(null);
      await loadBudgets();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save this budget.");
    } finally { setSaving(false); }
  }

  function editBudget(budget) {
    setEditing(budget);
    setCategory(budget.category);
    setAmount(String(budget.amount));
  }

  async function removeBudget(budget) {
    const label = budget.category || "overall";
    if (!window.confirm(`Delete the ${label} budget for this month?`)) return;
    try {
      await api.delete(`/budgets/${budget._id}`);
      if (editing?._id === budget._id) cancelEdit();
      await loadBudgets();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete this budget.");
    }
  }

  function cancelEdit() {
    setEditing(null);
    setCategory("");
    setAmount("");
  }

  const overall = budgets.find(budget => !budget.category);
  const totalBudget = overall?.amount ?? budgets.reduce((sum, budget) => sum + budget.amount, 0);
  const totalUsed = overall?.used ?? budgets.reduce((sum, budget) => sum + budget.used, 0);
  const alertCount = budgets.filter(budget => budget.status !== "on-track").length;

  return (
    <Layout>
      <header className="topbar">
        <div><span className="eyebrow">PLAN YOUR SPENDING</span><h1>Monthly budgets</h1><p className="muted">Set limits and keep an eye on your spending.</p></div>
        <label className="budget-month">Month<input type="month" value={month} disabled={Boolean(editing)} onChange={event => setMonth(event.target.value)} /></label>
      </header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="summary-grid">
        <div className="summary-card"><div className="summary-top"><span>Budgeted</span><span className="summary-icon blue"><Target size={17}/></span></div><strong>{money(totalBudget)}</strong><small>Monthly limits set</small></div>
        <div className="summary-card"><div className="summary-top"><span>Tracked spending</span><span className="summary-icon orange"><Target size={17}/></span></div><strong>{money(totalUsed)}</strong><small>{totalBudget ? `${money(Math.max(0, totalBudget - totalUsed))} remaining` : "Against this month's budgets"}</small></div>
        <div className="summary-card"><div className="summary-top"><span>Budget alerts</span><span className={`summary-icon ${alertCount ? "orange" : "green"}`}>{alertCount ? <AlertTriangle size={17}/> : <Check size={17}/>}</span></div><strong>{alertCount}</strong><small>At 80% or above</small></div>
      </section>
      <section className="budget-content">
        <form className="panel budget-form" onSubmit={saveBudget}>
          <div className="panel-heading"><div><h2>{editing ? "Update budget" : "Set a budget"}</h2><p className="muted">Leave category blank for an overall limit.</p></div><Plus size={18}/></div>
          <label>Category <span className="optional">Optional for overall budget</span><input value={category} onChange={event => setCategory(event.target.value)} maxLength="40" placeholder="e.g. Food" disabled={Boolean(editing)} /></label>
          <label>Monthly limit (₹)<input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="0.00" required /></label>
          <div className="budget-form-actions">
            {editing && <button className="button button-ghost" type="button" onClick={cancelEdit}>Cancel</button>}
            <button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Set budget"}</button>
          </div>
        </form>
        <div className="panel budget-list">
          <div className="panel-heading"><div><h2>Budgets for {new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2><p className="muted">Progress is based on recorded expenses.</p></div><span className="count-pill">{budgets.length} set</span></div>
          {loading ? <div className="empty-state">Loading budgets...</div> : budgets.length === 0 ? <div className="empty-state"><Target size={28}/><strong>No budgets for this month</strong><span>Set an overall limit or add a category budget.</span></div> :
            <div className="budget-rows">{budgets.map(budget => <BudgetRow key={budget._id} budget={budget} onEdit={editBudget} onDelete={removeBudget}/>)}</div>}
        </div>
      </section>
    </Layout>
  );
}

function BudgetRow({ budget, onEdit, onDelete }) {
  const progress = Math.min(100, budget.percent);
  const statusText = budget.status === "reached" ? "Limit reached" : budget.status === "warning" ? "80% reached" : "On track";
  return (
    <article className="budget-row">
      <div className="budget-row-top">
        <div><strong>{budget.category || "Overall spending"}</strong><span className={`budget-status ${budget.status}`}>{budget.status !== "on-track" && <AlertTriangle size={13}/>} {statusText}</span></div>
        <div className="budget-row-actions"><button className="icon-button" type="button" title="Edit budget" aria-label={`Edit ${budget.category || "overall"} budget`} onClick={() => onEdit(budget)}><Pencil size={15}/></button><button className="icon-button" type="button" title="Delete budget" aria-label={`Delete ${budget.category || "overall"} budget`} onClick={() => onDelete(budget)}><Trash2 size={15}/></button></div>
      </div>
      <div className="budget-progress-track" role="progressbar" aria-label={`${budget.category || "Overall"} budget used`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
        <span className={`budget-progress-fill ${budget.status}`} style={{ width: `${progress}%` }}/>
      </div>
      <div className="budget-values"><span>{money(budget.used)} of {money(budget.amount)} used · {budget.percent.toFixed(1)}%</span><strong>{money(budget.remaining)} left</strong></div>
    </article>
  );
}