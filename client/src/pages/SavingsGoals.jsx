import { useCallback, useEffect, useState } from "react";
import { Goal, Plus, Trash2 } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

const defaultTargetDate = () => {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
};

export default function SavingsGoals() {
  const [goals, setGoals] = useState([]);
  const [form, setForm] = useState({ title: "", targetAmount: "", targetDate: defaultTargetDate(), description: "" });
  const [contributions, setContributions] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadGoals = useCallback(async () => {
    setError("");
    try { const { data } = await api.get("/goals"); setGoals(data); }
    catch (err) { setError(err.response?.data?.message || "Could not load savings goals."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadGoals(); }, [loadGoals]);

  async function createGoal(event) {
    event.preventDefault();
    try {
      await api.post("/goals", { ...form, targetAmount: Number(form.targetAmount) });
      setForm({ title: "", targetAmount: "", targetDate: defaultTargetDate(), description: "" });
      await loadGoals();
    } catch (err) { setError(err.response?.data?.message || "Could not create this goal."); }
  }

  async function addContribution(goal) {
    const contribution = contributions[goal._id];
    if (!contribution?.amount) return;
    try {
      await api.post(`/goals/${goal._id}/contributions`, { amount: Number(contribution.amount), note: contribution.note || "" });
      setContributions(current => ({ ...current, [goal._id]: { amount: "", note: "" } }));
      await loadGoals();
    } catch (err) { setError(err.response?.data?.message || "Could not add this contribution."); }
  }

  async function deleteGoal(goal) {
    if (!window.confirm(`Delete the savings goal "${goal.title}" and its contribution history?`)) return;
    try { await api.delete(`/goals/${goal._id}`); await loadGoals(); }
    catch (err) { setError(err.response?.data?.message || "Could not delete this goal."); }
  }

  const totalSaved = goals.reduce((sum, goal) => sum + goal.savedAmount, 0);

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">MAKE PROGRESS VISIBLE</span><h1>Savings goals</h1><p className="muted">Build toward the things that matter to you.</p></div></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="summary-grid">
        <div className="summary-card"><div className="summary-top"><span>Active goals</span><span className="summary-icon blue"><Goal size={17}/></span></div><strong>{goals.length}</strong><small>Personal savings targets</small></div>
        <div className="summary-card"><div className="summary-top"><span>Total saved</span><span className="summary-icon green"><Goal size={17}/></span></div><strong>{money(totalSaved)}</strong><small>Across all goals</small></div>
        <div className="summary-card"><div className="summary-top"><span>Targets</span><span className="summary-icon orange"><Goal size={17}/></span></div><strong>{money(goals.reduce((sum, goal) => sum + goal.targetAmount, 0))}</strong><small>Combined goal amounts</small></div>
      </section>
      <section className="budget-content">
        <form className="panel budget-form" onSubmit={createGoal}>
          <div className="panel-heading"><div><h2>Create a goal</h2><p className="muted">Set an amount and target date.</p></div><Plus size={18}/></div>
          <label>Goal name<input value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} maxLength="80" placeholder="e.g. Emergency fund" required /></label>
          <label>Target amount (₹)<input type="number" min="0.01" step="0.01" value={form.targetAmount} onChange={event => setForm({ ...form, targetAmount: event.target.value })} required /></label>
          <label>Target date<input type="date" value={form.targetDate} onChange={event => setForm({ ...form, targetDate: event.target.value })} required /></label>
          <label>Note <span className="optional">Optional</span><input value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} maxLength="300" placeholder="What are you saving for?" /></label>
          <div className="budget-form-actions"><button className="button button-primary" type="submit"><Plus size={16}/> Create goal</button></div>
        </form>
        <div className="panel budget-list">
          <div className="panel-heading"><div><h2>Your goals</h2><p className="muted">Contributions are tracked separately from expenses.</p></div><span className="count-pill">{goals.length} total</span></div>
          {loading ? <div className="empty-state">Loading goals...</div> : goals.length === 0 ? <div className="empty-state"><Goal size={28}/><strong>No savings goals yet</strong><span>Create a goal to start tracking progress.</span></div> :
            <div className="budget-rows">{goals.map(goal => {
              const contribution = contributions[goal._id] || { amount: "", note: "" };
              return <article className="budget-row goal-row" key={goal._id}>
                <div className="budget-row-top"><div><strong>{goal.title}</strong><span className="budget-status">Target {new Date(goal.targetDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span></div><button className="icon-button" type="button" title="Delete goal" aria-label={`Delete ${goal.title}`} onClick={() => deleteGoal(goal)}><Trash2 size={15}/></button></div>
                {goal.description && <p className="goal-description">{goal.description}</p>}
                <div className="budget-progress-track" role="progressbar" aria-label={`${goal.title} progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={goal.percent}><span className="budget-progress-fill" style={{ width: `${goal.percent}%` }}/></div>
                <div className="budget-values"><span>{money(goal.savedAmount)} saved · {goal.percent}%</span><strong>{money(goal.remaining)} to go</strong></div>
                <div className="goal-contribution"><input aria-label={`Contribution amount for ${goal.title}`} type="number" min="0.01" step="0.01" placeholder="Amount (₹)" value={contribution.amount} onChange={event => setContributions(current => ({ ...current, [goal._id]: { ...contribution, amount: event.target.value } }))}/><input aria-label={`Contribution note for ${goal.title}`} placeholder="Note (optional)" value={contribution.note} onChange={event => setContributions(current => ({ ...current, [goal._id]: { ...contribution, note: event.target.value } }))}/><button className="button button-secondary" type="button" onClick={() => addContribution(goal)}>Add money</button></div>
              </article>;
            })}</div>}
        </div>
      </section>
    </Layout>
  );
}