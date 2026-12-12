import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, TrendingUp, TrendingDown, Wallet, ArrowUpRight, ArrowDownRight, Pencil, Trash2, Search, ReceiptText } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import Layout from "../components/Layout";
import TransactionForm from "../components/TransactionForm";
import api from "../services/api";

const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(value || 0);
const palette = ["#5478e8", "#28a879", "#f0a44b", "#9b78d0", "#e4778b", "#53a6b7", "#9ba5b4", "#d0b45a", "#7e91aa"];

export default function Dashboard() {
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, balance: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [txRes, summaryRes] = await Promise.all([api.get("/transactions"), api.get("/transactions/summary")]);
      setTransactions(txRes.data);
      setSummary(summaryRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load your transactions.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function saveTransaction(payload) {
    if (editing) await api.put(`/transactions/${editing._id}`, payload);
    else await api.post("/transactions", payload);
    setEditing(null);
    await load();
  }

  function editTransaction(tx) { setEditing(tx); setModalOpen(true); }
  async function deleteTransaction(tx) {
    if (!window.confirm(`Delete "${tx.title}"? This cannot be undone.`)) return;
    try { await api.delete(`/transactions/${tx._id}`); await load(); }
    catch (err) { setError(err.response?.data?.message || "Could not delete transaction."); }
  }

  const visible = useMemo(() => transactions.filter(tx => {
    const matchesType = typeFilter === "all" || tx.type === typeFilter;
    const term = search.toLowerCase();
    return matchesType && [tx.title, tx.category, tx.description].some(v => (v || "").toLowerCase().includes(term));
  }), [transactions, typeFilter, search]);

  const categoryData = useMemo(() => {
    const totals = {};
    transactions.filter(t => t.type === "expense").forEach(t => { totals[t.category] = (totals[t.category] || 0) + t.amount; });
    return Object.entries(totals).map(([name, value]) => ({ name, value })).sort((a,b) => b.value-a.value);
  }, [transactions]);

  function openAdd() { setEditing(null); setModalOpen(true); }

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">PERSONAL FINANCE</span><h1>Overview</h1><p className="muted">Here’s what’s happening with your money.</p></div><button className="button button-primary" onClick={openAdd}><Plus size={18}/> Add transaction</button></header>
      {error && <div className="notice-error">{error} <button onClick={load}>Retry</button></div>}
      <section className="summary-grid">
        <SummaryCard label="Total balance" value={money(summary.balance)} icon={<Wallet/>} tone="blue" note="Income minus expenses"/>
        <SummaryCard label="Total income" value={money(summary.income)} icon={<TrendingUp/>} tone="green" note="All recorded income"/>
        <SummaryCard label="Total expenses" value={money(summary.expenses)} icon={<TrendingDown/>} tone="orange" note="All recorded spending"/>
      </section>
      <section className="content-grid">
        <div className="panel transactions-panel">
          <div className="panel-heading"><div><h2>Recent transactions</h2><p className="muted">Your latest money movements</p></div><span className="count-pill">{transactions.length} total</span></div>
          <div className="toolbar">
            <div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search transactions"/></div>
            <select value={typeFilter} onChange={e=>setTypeFilter(e.target.value)} aria-label="Filter by type"><option value="all">All types</option><option value="income">Income</option><option value="expense">Expenses</option></select>
          </div>
          {loading ? <div className="empty-state">Loading transactions...</div> : visible.length === 0 ? <div className="empty-state"><ReceiptText size={30}/><strong>No transactions found</strong><span>Add your first income or expense to get started.</span><button className="button button-secondary" onClick={openAdd}>Add transaction</button></div> :
            <div className="transaction-list">
              {visible.map(tx => <div className="transaction-row" key={tx._id}>
                <div className={`transaction-icon ${tx.type}`}>{tx.type === "income" ? <ArrowDownRight size={19}/> : <ArrowUpRight size={19}/>}</div>
                <div className="transaction-info"><strong>{tx.title}</strong><span>{tx.category} · {new Date(tx.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span></div>
                <div className={`transaction-amount ${tx.type}`}>{tx.type === "income" ? "+" : "−"}{money(tx.amount)}</div>
                <div className="row-actions"><button title="Edit" onClick={()=>editTransaction(tx)}><Pencil size={16}/></button><button title="Delete" onClick={()=>deleteTransaction(tx)}><Trash2 size={16}/></button></div>
              </div>)}
            </div>}
        </div>
        <div className="panel category-panel">
          <div className="panel-heading"><div><h2>Spending breakdown</h2><p className="muted">Expenses by category</p></div></div>
          {categoryData.length ? <>
            <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={3}>{categoryData.map((entry, i)=><Cell key={entry.name} fill={palette[i % palette.length]}/>)}</Pie><Tooltip formatter={v=>money(v)}/></PieChart></ResponsiveContainer></div>
            <div className="legend-list">{categoryData.slice(0,6).map((item,i)=><div className="legend-row" key={item.name}><span><i style={{background:palette[i % palette.length]}}/>{item.name}</span><strong>{money(item.value)}</strong></div>)}</div>
          </> : <div className="chart-empty">Your category chart will appear after you add expenses.</div>}
        </div>
      </section>
      <TransactionForm open={modalOpen} editing={editing} onClose={()=>{setModalOpen(false);setEditing(null);}} onSave={saveTransaction}/>
    </Layout>
  );
}

function SummaryCard({ label, value, icon, tone, note }) {
  return <div className="summary-card"><div className="summary-top"><span>{label}</span><span className={`summary-icon ${tone}`}>{icon}</span></div><strong>{value}</strong><small>{note}</small></div>;
}
