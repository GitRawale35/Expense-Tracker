import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import Layout from "../components/Layout";
import api from "../services/api";
import { formatMoney as money } from "../services/money";

const monthValue = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;

export default function FinancialCalendar() {
  const [monthValueState, setMonthValue] = useState(() => monthValue(new Date()));
  const [data, setData] = useState({ transactions: [], upcoming: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState("");

  const [year, month] = monthValueState.split("-").map(Number);
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try { const { data: response } = await api.get(`/analytics/calendar?year=${year}&month=${month}`); setData(response); }
    catch (err) { setError(err.response?.data?.message || "Could not load the financial calendar."); }
    finally { setLoading(false); }
  }, [year, month]);

  useEffect(() => { load(); }, [load]);

  const days = useMemo(() => {
    const first = new Date(year, month - 1, 1);
    const offset = (first.getDay() + 6) % 7;
    const count = new Date(year, month, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [year, month]);

  const dateEvents = useMemo(() => {
    const events = {};
    for (const transaction of data.transactions) {
      const key = new Date(transaction.date).toISOString().slice(0,10);
      (events[key] ||= []).push({ ...transaction, recurring: false });
    }
    for (const item of data.upcoming) {
      const key = new Date(item.date).toISOString().slice(0,10);
      (events[key] ||= []).push({ ...item, recurring: true });
    }
    return events;
  }, [data]);

  const selectedEvents = selectedDate ? dateEvents[selectedDate] || [] : [];

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">YOUR FINANCIAL TIMELINE</span><h1>Financial calendar</h1><p className="muted">Daily activity and upcoming recurring transactions.</p></div><label className="budget-month">Month<input type="month" value={monthValueState} onChange={event=>{setMonthValue(event.target.value);setSelectedDate("");}}/></label></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="panel calendar-panel">
        <div className="panel-heading"><div><h2>{new Date(year,month-1,1).toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</h2><p className="muted">Select a date to view its activity.</p></div><CalendarDays size={18}/></div>
        <div className="calendar-grid">{["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day=><div className="calendar-weekday" key={day}>{day}</div>)}{days.map((day,index)=>{
          if(!day)return <div className="calendar-day calendar-blank" key={`blank-${index}`}/>;
          const key=`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
          const events=dateEvents[key]||[];
          const hasIncome=events.some(item=>item.type==="income");
          const hasExpense=events.some(item=>item.type==="expense");
          return <button className={`calendar-day ${selectedDate===key?"selected":""}`} key={key} onClick={()=>setSelectedDate(key)}><strong>{day}</strong><span className="calendar-dots">{hasIncome&&<i className="income-dot"/>}{hasExpense&&<i className="expense-dot"/>}{events.some(item=>item.recurring)&&<i className="recurring-dot"/>}</span><small>{events.length?`${events.length} event${events.length===1?"":"s"}`:""}</small></button>;
        })}</div>
      </section>
      <section className="panel calendar-events"><div className="panel-heading"><div><h2>{selectedDate?new Date(`${selectedDate}T00:00:00`).toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"}):"Selected day"}</h2><p className="muted">Transactions and expected recurring activity</p></div><span className="count-pill">{selectedEvents.length} events</span></div>
        {loading?<div className="empty-state">Loading calendar...</div>:selectedEvents.length===0?<div className="empty-state">Choose a marked date to see its activity.</div>:<div className="budget-rows">{selectedEvents.map(event=><article className="transaction-row" key={event._id}><div className={`transaction-icon ${event.type}`}>{event.recurring?"↻":event.type==="income"?"+":"−"}</div><div className="transaction-info"><strong>{event.title}{event.recurring&&" · Upcoming"}</strong><span>{event.recurring?`${event.frequency} scheduled`:event.category}</span></div><strong className={`transaction-amount ${event.type}`}>{money(event.amount)}</strong></article>)}</div>}
      </section>
    </Layout>
  );
}