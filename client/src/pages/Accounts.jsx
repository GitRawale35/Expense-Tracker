import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus, Wallet } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";


export default function Accounts() {
  const [accounts, setAccounts] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [accountForm, setAccountForm] = useState({ name: "", type: "bank", openingBalance: "0" });
  const [transferForm, setTransferForm] = useState({ fromAccount: "", toAccount: "", amount: "", note: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setError("");
    try {
      const [accountResponse, transferResponse] = await Promise.all([api.get("/accounts"), api.get("/accounts/transfers")]);
      setAccounts(accountResponse.data);
      setTransfers(transferResponse.data);
    } catch (err) { setError(err.response?.data?.message || "Could not load accounts."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function addAccount(event) {
    event.preventDefault();
    try {
      const { data } = await api.post("/accounts", { ...accountForm, openingBalance: Number(accountForm.openingBalance) });
      setAccountForm({ name: "", type: "bank", openingBalance: "0" });
      setTransferForm(current => ({ ...current, fromAccount: current.fromAccount || data._id }));
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not add account."); }
  }

  async function transfer(event) {
    event.preventDefault();
    try {
      await api.post("/accounts/transfers", { ...transferForm, amount: Number(transferForm.amount) });
      setTransferForm(current => ({ ...current, amount: "", note: "" }));
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not transfer funds."); }
  }

  const totalBalance = accounts.reduce((sum, account) => sum + account.balance, 0);
  const accountName = id => accounts.find(account => account._id === id)?.name || "Account";

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">YOUR MONEY, ORGANIZED</span><h1>Accounts</h1><p className="muted">Track balances across bank, cash, and UPI.</p></div></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="summary-grid">
        <div className="summary-card"><div className="summary-top"><span>Total tracked balance</span><span className="summary-icon blue"><Wallet size={17}/></span></div><strong>{money(totalBalance)}</strong><small>Across {accounts.length} accounts · existing unassigned transactions excluded</small></div>
        <div className="summary-card"><div className="summary-top"><span>Accounts</span><span className="summary-icon green"><Landmark size={17}/></span></div><strong>{accounts.length}</strong><small>Bank, cash, or UPI</small></div>
        <div className="summary-card"><div className="summary-top"><span>Transfers</span><span className="summary-icon orange"><ArrowUpRight size={17}/></span></div><strong>{transfers.length}</strong><small>Internal moves, not income or spending</small></div>
      </section>
      <section className="budget-content">
        <div className="account-forms">
          <form className="panel budget-form" onSubmit={addAccount}>
            <div className="panel-heading"><div><h2>Add an account</h2><p className="muted">Balances are private to your account.</p></div><Plus size={18}/></div>
            <label>Account name<input value={accountForm.name} onChange={event => setAccountForm({ ...accountForm, name: event.target.value })} maxLength="60" placeholder="e.g. Main bank" required /></label>
            <label>Type<select value={accountForm.type} onChange={event => setAccountForm({ ...accountForm, type: event.target.value })}><option value="bank">Bank</option><option value="cash">Cash</option><option value="upi">UPI</option></select></label>
            <label>Opening balance (₹)<input type="number" min="0" step="0.01" value={accountForm.openingBalance} onChange={event => setAccountForm({ ...accountForm, openingBalance: event.target.value })} required /></label>
            <div className="budget-form-actions"><button className="button button-primary" type="submit"><Plus size={16}/> Add account</button></div>
          </form>
          <form className="panel budget-form" onSubmit={transfer}>
            <div className="panel-heading"><div><h2>Transfer funds</h2><p className="muted">Does not count as income or expense.</p></div><ArrowUpRight size={18}/></div>
            <label>From<select value={transferForm.fromAccount} onChange={event => setTransferForm({ ...transferForm, fromAccount: event.target.value })} required><option value="">Select account</option>{accounts.map(account => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label>
            <label>To<select value={transferForm.toAccount} onChange={event => setTransferForm({ ...transferForm, toAccount: event.target.value })} required><option value="">Select account</option>{accounts.map(account => <option key={account._id} value={account._id}>{account.name}</option>)}</select></label>
            <label>Amount (₹)<input type="number" min="0.01" step="0.01" value={transferForm.amount} onChange={event => setTransferForm({ ...transferForm, amount: event.target.value })} required /></label>
            <label>Note <span className="optional">Optional</span><input value={transferForm.note} onChange={event => setTransferForm({ ...transferForm, note: event.target.value })} maxLength="200" placeholder="Transfer note" /></label>
            <div className="budget-form-actions"><button className="button button-secondary" type="submit" disabled={accounts.length < 2}>Transfer</button></div>
          </form>
        </div>
        <div className="account-panels">
          <div className="panel budget-list">
            <div className="panel-heading"><div><h2>Your accounts</h2><p className="muted">Linked transactions and transfers update balances.</p></div><span className="count-pill">{accounts.length} total</span></div>
            {loading ? <div className="empty-state">Loading accounts...</div> : accounts.length === 0 ? <div className="empty-state"><Wallet size={28}/><strong>No accounts yet</strong><span>Add a bank, cash, or UPI account to track its balance.</span></div> : <div className="budget-rows">{accounts.map(account => <article className="account-row" key={account._id}><span className="summary-icon blue"><Landmark size={17}/></span><div className="account-info"><strong>{account.name}</strong><small>{account.type.toUpperCase()} · Opening {money(account.openingBalance)}</small></div><strong>{money(account.balance)}</strong></article>)}</div>}
          </div>
          <div className="panel budget-list">
            <div className="panel-heading"><div><h2>Recent transfers</h2><p className="muted">Internal account movements</p></div><span className="count-pill">{transfers.length} total</span></div>
            {transfers.length === 0 ? <div className="chart-empty">Transfers between your accounts will appear here.</div> : <div className="budget-rows">{transfers.slice(0, 8).map(item => <article className="transfer-row" key={item._id}><ArrowDownLeft size={17}/><div><strong>{accountName(item.fromAccount?._id)} to {accountName(item.toAccount?._id)}</strong><small>{new Date(item.date).toLocaleDateString("en-IN")} {item.note && `· ${item.note}`}</small></div><strong>{money(item.amount)}</strong></article>)}</div>}
          </div>
        </div>
      </section>
    </Layout>
  );
}