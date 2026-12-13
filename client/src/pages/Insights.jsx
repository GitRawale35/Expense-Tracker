import { useCallback, useEffect, useState } from "react";
import { Lightbulb, ShieldCheck, Sparkles } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

export default function Insights() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try { const { data } = await api.get("/insights"); setReport(data); }
    catch (err) { setError(err.response?.data?.message || "Could not generate spending insights."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">PERSONALIZED MONEY REVIEW</span><h1>Insights</h1><p className="muted">A private summary of your recorded spending patterns.</p></div><Sparkles size={20}/></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {loading || !report ? <div className="empty-state">Reviewing your monthly activity...</div> : <>
        <section className="summary-grid">
          <div className="summary-card"><div className="summary-top"><span>{report.month} income</span></div><strong>{money(report.income)}</strong><small>Based on recorded transactions</small></div>
          <div className="summary-card"><div className="summary-top"><span>Expenses</span></div><strong>{money(report.expenses)}</strong><small>{report.previousExpenses ? `${money(report.previousExpenses)} last month` : "No prior month comparison"}</small></div>
          <div className="summary-card"><div className="summary-top"><span>Net savings</span></div><strong>{money(report.savings)}</strong><small>{report.savingsRate}% of recorded income</small></div>
        </section>
        <section className="insights-grid">
          <div className="panel insight-list"><div className="panel-heading"><div><h2>Suggestions</h2><p className="muted">Based only on your own transaction totals.</p></div><Lightbulb size={18}/></div>
            {report.insights.map((insight,index)=><article className={`insight-row ${insight.type}`} key={`${insight.type}-${index}`}><span className="insight-icon"><Lightbulb size={17}/></span><div><strong>{insight.title}</strong><p>{insight.detail}</p></div></article>)}
          </div>
          <div className="panel"><div className="panel-heading"><div><h2>Largest categories</h2><p className="muted">Expenses for {report.month}</p></div></div>
            {report.categories.length ? <div className="legend-list">{report.categories.map((row,index)=><div className="legend-row" key={row.category}><span><i style={{background:["#4f70dc","#27966a","#e5a446","#d76e56","#8c78bd","#53a6b7"][index%6]}}/>{row.category}</span><strong>{money(row.amount)}</strong></div>)}</div> : <div className="chart-empty">No expense records this month.</div>}
          </div>
        </section>
        <p className="privacy-note"><ShieldCheck size={14}/> Insights are calculated from aggregate transaction data on this server. No external AI service receives your financial records.</p>
      </>}
    </Layout>
  );
}