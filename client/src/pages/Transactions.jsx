import { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText, Pencil, Search, Trash2 } from "lucide-react";
import Layout from "../components/Layout";
import TransactionForm from "../components/TransactionForm";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

const blankFilters = { search: "", type: "", category: "", from: "", to: "", account: "" };

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Transactions() {
  const [filters, setFilters] = useState(blankFilters);
  const [applied, setApplied] = useState(blankFilters);
  const [sortBy, setSortBy] = useState("date");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0, pages: 0, limit: 25 });
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { ...applied, page, limit: result.limit || 25, sortBy, sortOrder };
      Object.keys(params).forEach(key => { if (params[key] === "") delete params[key]; });
      const [transactions, accountResponse] = await Promise.all([api.get("/transactions", { params }), api.get("/accounts")]);
      setResult(transactions.data);
      setAccounts(accountResponse.data);
    } catch (err) { setError(err.response?.data?.message || "Could not load transactions."); }
    finally { setLoading(false); }
  }, [applied, page, result.limit, sortBy, sortOrder]);

  useEffect(() => { load(); }, [load]);

  async function saveTransaction(payload) {
    if (editing) await api.put(`/transactions/${editing._id}`, payload);
    else await api.post("/transactions", payload);
    setEditing(null);
    await load();
  }

  async function deleteTransaction(transaction) {
    if (!window.confirm(`Delete "${transaction.title}"? This cannot be undone.`)) return;
    try { await api.delete(`/transactions/${transaction._id}`); await load(); }
    catch (err) { setError(err.response?.data?.message || "Could not delete transaction."); }
  }

  async function exportRows(format) {
    setExporting(true);
    setError("");
    try {
      const rows = [];
      let currentPage = 1;
      let pages = 1;
      while (currentPage <= pages) {
        const params = { ...applied, page: currentPage, limit: 100, sortBy, sortOrder };
        Object.keys(params).forEach(key => { if (params[key] === "") delete params[key]; });
        const { data } = await api.get("/transactions", { params });
        rows.push(...data.items);
        pages = data.pages;
        currentPage += 1;
      }
      const data = rows.map(row => ({ Title: row.title, Type: row.type, Category: row.category, Amount: row.amount, Date: new Date(row.date).toISOString().slice(0, 10), Account: accounts.find(account => account._id === row.account)?.name || "Unassigned", Description: row.description || "" }));
      if (format === "csv") {
        const columns = Object.keys(data[0] || { Title: "", Type: "", Category: "", Amount: "", Date: "", Account: "", Description: "" });
        const csv = [columns, ...data.map(row => columns.map(column => row[column]))].map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
        saveBlob(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), "pocketwise-transactions.csv");
      } else if (format === "xlsx") {
        const XLSX = await import("xlsx");
        const sheet = XLSX.utils.json_to_sheet(data);
        const book = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(book, sheet, "Transactions");
        XLSX.writeFile(book, "pocketwise-transactions.xlsx");
      } else {
        const { jsPDF } = await import("jspdf");
        const pdf = new jsPDF({ orientation: "landscape" });
        pdf.setFontSize(16);
        pdf.text("PocketWise Transactions", 14, 16);
        pdf.setFontSize(9);
        let y = 25;
        pdf.text("Date        Type      Category            Title                                     Amount", 14, y);
        y += 7;
        for (const row of data) {
          if (y > 190) { pdf.addPage(); y = 18; }
          const text = `${row.Date}   ${row.Type.padEnd(8)} ${row.Category.slice(0, 16).padEnd(18)} ${row.Title.slice(0, 38).padEnd(40)} ${money(row.Amount)}`;
          pdf.text(text, 14, y);
          y += 6;
        }
        pdf.save("pocketwise-transactions.pdf");
      }
    } catch (err) { setError(err.response?.data?.message || "Could not export transactions."); }
    finally { setExporting(false); }
  }

  const start = result.total ? (page - 1) * result.limit + 1 : 0;
  const end = Math.min(page * result.limit, result.total);

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">YOUR MONEY, IN DETAIL</span><h1>Transactions</h1><p className="muted">Search, filter, sort, and export your activity.</p></div><div className="export-actions"><button className="icon-button" title="Export CSV" aria-label="Export CSV" disabled={exporting} onClick={() => exportRows("csv")}><Download size={17}/><span>CSV</span></button><button className="icon-button" title="Export Excel" aria-label="Export Excel" disabled={exporting} onClick={() => exportRows("xlsx")}><FileSpreadsheet size={17}/><span>Excel</span></button><button className="icon-button" title="Export PDF" aria-label="Export PDF" disabled={exporting} onClick={() => exportRows("pdf")}><FileText size={17}/><span>PDF</span></button></div></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="panel transactions-panel">
        <div className="panel-heading"><div><h2>All transactions</h2><p className="muted">{result.total} records</p></div></div>
        <form className="transaction-filters" onSubmit={event => { event.preventDefault(); setPage(1); setApplied({ ...filters }); }}>
          <label className="search-box"><Search size={16}/><input aria-label="Search transactions" value={filters.search} onChange={event => setFilters({ ...filters, search: event.target.value })} placeholder="Search title or notes" /></label>
          <select aria-label="Type" value={filters.type} onChange={event => setFilters({ ...filters, type: event.target.value })}><option value="">All types</option><option value="income">Income</option><option value="expense">Expense</option></select>
          <input aria-label="Category filter" value={filters.category} onChange={event => setFilters({ ...filters, category: event.target.value })} placeholder="Category" />
          <input aria-label="From date" type="date" value={filters.from} onChange={event => setFilters({ ...filters, from: event.target.value })} />
          <input aria-label="To date" type="date" value={filters.to} onChange={event => setFilters({ ...filters, to: event.target.value })} />
          <select aria-label="Account" value={filters.account} onChange={event => setFilters({ ...filters, account: event.target.value })}><option value="">All accounts</option><option value="unassigned">Unassigned</option>{accounts.map(account => <option value={account._id} key={account._id}>{account.name}</option>)}</select>
          <select aria-label="Sort field" value={sortBy} onChange={event => { setSortBy(event.target.value); setPage(1); }}><option value="date">Date</option><option value="amount">Amount</option><option value="title">Title</option><option value="category">Category</option></select>
          <select aria-label="Sort order" value={sortOrder} onChange={event => { setSortOrder(event.target.value); setPage(1); }}><option value="desc">Descending</option><option value="asc">Ascending</option></select>
          <button className="button button-secondary" type="submit">Apply filters</button>
        </form>
        {loading ? <div className="empty-state">Loading transactions...</div> : result.items.length === 0 ? <div className="empty-state"><strong>No transactions found</strong><span>Try adjusting the filters.</span></div> : <div className="transaction-list">{result.items.map(transaction => <article className="transaction-row" key={transaction._id}>
          <div className={`transaction-icon ${transaction.type}`}>{transaction.type === "income" ? "+" : "−"}</div>
          <div className="transaction-info"><strong>{transaction.title}</strong><span>{transaction.category} · {new Date(transaction.date).toLocaleDateString("en-IN")}{transaction.account && ` · ${accounts.find(account => account._id === transaction.account)?.name || "Account"}`}</span></div>
          <strong className={`transaction-amount ${transaction.type}`}>{money(transaction.amount)}</strong>
          <div className="row-actions"><button title="Edit" onClick={() => { setEditing(transaction); setFormOpen(true); }}><Pencil size={15}/></button><button title="Delete" onClick={() => deleteTransaction(transaction)}><Trash2 size={15}/></button></div>
        </article>)}</div>}
        <footer className="pagination-bar"><span>{start}–{end} of {result.total}</span><div><button className="button button-ghost" disabled={page <= 1 || loading} onClick={() => setPage(current => current - 1)}>Previous</button><span>Page {page} of {Math.max(result.pages, 1)}</span><button className="button button-ghost" disabled={page >= result.pages || loading} onClick={() => setPage(current => current + 1)}>Next</button></div></footer>
      </section>
      <TransactionForm open={formOpen} editing={editing} onClose={() => { setFormOpen(false); setEditing(null); }} onSave={saveTransaction}/>
    </Layout>
  );
}