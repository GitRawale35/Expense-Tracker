import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Wallet, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  function update(e) { setForm({ ...form, [e.target.name]: e.target.value }); }

  async function submit(e) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (isRegister) await register(form.name, form.email, form.password);
      else await login(form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to connect. Check that the backend is running.");
    } finally { setBusy(false); }
  }

  return (
    <div className="auth-page">
      <div className="auth-brand"><span className="brand-icon"><Wallet size={21}/></span> PocketWise</div>
      <div className="auth-card">
        <span className="eyebrow">YOUR MONEY, IN FOCUS</span>
        <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="muted">{isRegister ? "Start building a clearer picture of your finances." : "Sign in to see how your money is moving."}</p>
        <form onSubmit={submit}>
          {isRegister && <label>Full name<input name="name" value={form.name} onChange={update} placeholder="Your name" required maxLength="80"/></label>}
          <label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" required/></label>
          <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder="At least 8 characters" minLength="8" required/></label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? "Please wait..." : isRegister ? "Create account" : "Sign in"} <ArrowRight size={17}/></button>
        </form>
        <p className="auth-switch">{isRegister ? "Already have an account?" : "New to PocketWise?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></p>
      </div>
      <p className="auth-footer">A simple, private space to understand your spending.</p>
    </div>
  );
}
