import { useCallback, useEffect, useState } from "react";
import { Shield, Users, Activity, ReceiptText, UserCheck, UserX } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState({ users: [], page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [statsResponse, usersResponse] = await Promise.all([api.get("/admin/stats"), api.get(`/admin/users?page=${page}&limit=25`)]);
      setStats(statsResponse.data);
      setUsers(usersResponse.data);
    } catch (err) { setError(err.response?.data?.message || "Could not load admin data."); }
    finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  async function toggleUser(user) {
    try {
      await api.patch(`/admin/users/${user._id}/status`, { isActive: !user.isActive });
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not update user status."); }
  }

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">PRIVILEGED WORKSPACE</span><h1>Admin dashboard</h1><p className="muted">Aggregate application activity and account status.</p></div><Shield size={20}/></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      {loading && !stats ? <div className="empty-state">Loading admin data...</div> : stats && <>
        <section className="summary-grid">
          <div className="summary-card"><div className="summary-top"><span>Registered users</span><Users size={17}/></div><strong>{stats.totalUsers}</strong><small>{stats.recentUsers} registered in the last 30 days</small></div>
          <div className="summary-card"><div className="summary-top"><span>Active users</span><Activity size={17}/></div><strong>{stats.activeUsers}</strong><small>Logged in within 30 days</small></div>
          <div className="summary-card"><div className="summary-top"><span>Transactions</span><ReceiptText size={17}/></div><strong>{stats.totalTransactions}</strong><small>{stats.incomeRecords} income · {stats.expenseRecords} expenses</small></div>
        </section>
        <section className="panel admin-category-panel"><div className="panel-heading"><div><h2>Expense categories</h2><p className="muted">Aggregate totals across all accounts</p></div></div><div className="admin-category-list">{stats.categoryStats.map(category=><div className="legend-row" key={category.category}><span>{category.category} · {category.count} entries</span><strong>{new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(category.total)}</strong></div>)}</div></section>
        <section className="panel admin-users">
          <div className="panel-heading"><div><h2>User management</h2><p className="muted">Account identity and status only; financial records are not shown.</p></div><span className="count-pill">{users.total} users</span></div>
          {users.users.map(user=><article className="admin-user-row" key={user._id}><div className="admin-user-main"><strong>{user.name}</strong><span>{user.email}</span><small>{user.role} · joined {new Date(user.createdAt).toLocaleDateString("en-IN")} · {user.lastLoginAt?`last active ${new Date(user.lastLoginAt).toLocaleDateString("en-IN")}`:"not yet active"}</small></div><span className={`user-status ${user.isActive?"enabled":"disabled"}`}>{user.isActive?"Active":"Disabled"}</span><button className="icon-button" type="button" title={user.isActive?"Disable account":"Enable account"} aria-label={`${user.isActive?"Disable":"Enable"} ${user.email}`} disabled={user.role==="admin"} onClick={()=>toggleUser(user)}>{user.isActive?<UserX size={16}/>:<UserCheck size={16}/>}</button></article>)}
          <footer className="pagination-bar"><span>{users.total} registered</span><div><button className="button button-ghost" disabled={page<=1||loading} onClick={()=>setPage(value=>value-1)}>Previous</button><span>Page {page} of {users.pages||1}</span><button className="button button-ghost" disabled={page>=users.pages||loading} onClick={()=>setPage(value=>value+1)}>Next</button></div></footer>
        </section>
      </>}
    </Layout>
  );
}