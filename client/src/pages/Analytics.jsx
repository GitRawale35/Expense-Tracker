import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartNoAxesCombined, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

const colors = ["#4f70dc", "#27966a", "#e5a446", "#d76e56", "#8c78bd", "#53a6b7", "#9ba5b4", "#d0b45a"];

export default function Analytics() {
  const [period, setPeriod] = useState("month");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { const { data } = await api.get(`/analytics?period=${period}&date=${date}`); setReport(data); }
    catch (err) { setError(err.response?.data?.message || "Could not load analytics."); }
    finally { setLoading(false); }
  }, [period, date]);

  useEffect(() => { load(); }, [load]);

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">SEE THE BIGGER PICTURE</span><h1>Analytics</h1><p className="muted">Income, spending, trends, and savings.</p></div><div className="analytics-controls"><select aria-label="Report period" value={period} onChange={event => setPeriod(event.target.value)}><option value="week">Weekly</option><option value="month">Monthly</option><option value="year">Yearly</option></select><input aria-label="Report date" type="date" value={date} onChange={event => setDate(event.target.value)}/></div></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {loading || !report ? <div className="empty-state">Loading analytics...</div> : <>
        <section className="summary-grid">
          <div className="summary-card"><div className="summary-top"><span>Income</span><span className="summary-icon green"><TrendingUp size={17}/></span></div><strong>{money(report.income)}</strong><small>For selected {period}</small></div>
          <div className="summary-card"><div className="summary-top"><span>Expenses</span><span className="summary-icon orange"><TrendingDown size={17}/></span></div><strong>{money(report.expenses)}</strong><small>For selected {period}</small></div>
          <div className="summary-card"><div className="summary-top"><span>Net savings</span><span className="summary-icon blue"><Wallet size={17}/></span></div><strong>{money(report.savings)}</strong><small>{report.savingsRate}% of income</small></div>
        </section>
        <section className="content-grid analytics-grid">
          <div className="panel"><div className="panel-heading"><div><h2>Income vs expenses</h2><p className="muted">Period-by-period comparison</p></div><ChartNoAxesCombined size={18}/></div>
            {report.trend.length ? <div className="analytics-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={report.trend}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="_id" tick={{fontSize:9}} tickFormatter={value => period === "year" ? value.slice(5) : value.slice(5)}/><YAxis tick={{fontSize:9}} tickFormatter={value => `${Math.round(value / 1000)}k`}/><Tooltip formatter={value => money(value)}/><Bar dataKey="income" name="Income" fill="#27966a" radius={[4,4,0,0]}/><Bar dataKey="expenses" name="Expenses" fill="#e5a446" radius={[4,4,0,0]}/></BarChart></ResponsiveContainer></div> : <div className="chart-empty">No transactions in this period.</div>}
          </div>
          <div className="panel"><div className="panel-heading"><div><h2>Expenses by category</h2><p className="muted">Selected {period}</p></div></div>
            {report.categories.length ? <><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={report.categories} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={82} paddingAngle={3}>{report.categories.map((row,index)=><Cell key={row.category} fill={colors[index%colors.length]}/>)}</Pie><Tooltip formatter={value=>money(value)}/></PieChart></ResponsiveContainer></div><div className="legend-list">{report.categories.slice(0,6).map((row,index)=><div className="legend-row" key={row.category}><span><i style={{background:colors[index%colors.length]}}/>{row.category}</span><strong>{money(row.amount)}</strong></div>)}</div></> : <div className="chart-empty">No expense categories for this period.</div>}
          </div>
        </section>
      </>}
    </Layout>
  );
}