import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck, CircleCheck } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/notifications");
      setNotifications(data.notifications);
      setUnread(data.unread);
    } catch (err) { setError(err.response?.data?.message || "Could not load notifications."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  async function markRead(notification) {
    try { await api.put(`/notifications/${notification._id}/read`); await loadNotifications(); }
    catch (err) { setError(err.response?.data?.message || "Could not update notification."); }
  }

  async function markAllRead() {
    try { await api.put("/notifications/read-all"); await loadNotifications(); }
    catch (err) { setError(err.response?.data?.message || "Could not update notifications."); }
  }

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">ACCOUNT ACTIVITY</span><h1>Notifications</h1><p className="muted">Budget alerts and important updates.</p></div>{unread > 0 && <button className="button button-secondary" onClick={markAllRead}><CheckCheck size={16}/> Mark all read</button>}</header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="panel notification-panel">
        <div className="panel-heading"><div><h2>Recent notifications</h2><p className="muted">{unread} unread</p></div><span className="count-pill">{notifications.length} total</span></div>
        {loading ? <div className="empty-state">Loading notifications...</div> : notifications.length === 0 ? <div className="empty-state"><Bell size={28}/><strong>No notifications yet</strong><span>Budget alerts will appear here when a limit is reached.</span></div> :
          <div className="notification-list">{notifications.map(notification => <article className={`notification-row ${notification.readAt ? "read" : "unread"}`} key={notification._id}>
            <span className="notification-mark">{notification.readAt ? <CircleCheck size={17}/> : <Bell size={17}/>}</span>
            <div className="notification-copy"><strong>{notification.title}</strong><p>{notification.message}</p><small>{new Date(notification.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></div>
            {!notification.readAt && <button className="icon-button" type="button" title="Mark as read" aria-label="Mark as read" onClick={() => markRead(notification)}><CheckCheck size={16}/></button>}
          </article>)}</div>}
      </section>
    </Layout>
  );
}