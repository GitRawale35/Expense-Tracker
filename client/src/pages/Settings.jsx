import { useEffect, useState } from "react";
import { Check, KeyRound, Save, Settings as SettingsIcon } from "lucide-react";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";

export default function Settings() {
  const { user, currencyStatus, updateProfile, updatePassword } = useAuth();
  const [profile, setProfile] = useState({ name: "", email: "", currency: "INR", theme: "light", timezone: "Asia/Kolkata" });
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "" });
  const [profileNotice, setProfileNotice] = useState("");
  const [passwordNotice, setPasswordNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) setProfile({ name: user.name, email: user.email, currency: user.currency || "INR", theme: user.theme || "light", timezone: user.timezone || "Asia/Kolkata" });
  }, [user]);

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setProfileNotice("");
    try { await updateProfile(profile); setProfileNotice("Settings saved."); }
    catch (err) { setError(err.response?.data?.message || "Could not save profile settings."); }
  }

  async function savePassword(event) {
    event.preventDefault();
    setError("");
    setPasswordNotice("");
    try {
      await updatePassword(passwords);
      setPasswords({ currentPassword: "", newPassword: "" });
      setPasswordNotice("Password updated.");
    } catch (err) { setError(err.response?.data?.message || "Could not update password."); }
  }

  return (
    <Layout>
      <header className="topbar"><div><span className="eyebrow">YOUR ACCOUNT</span><h1>Settings</h1><p className="muted">Profile, display, and security preferences.</p></div></header>
      {error && <div className="notice-error" role="alert">{error}</div>}
      <section className="settings-grid">
        <form className="panel budget-form" onSubmit={saveProfile}>
          <div className="panel-heading"><div><h2>Profile and preferences</h2><p className="muted">Changes apply to this account.</p></div><SettingsIcon size={18}/></div>
          <label>Name<input value={profile.name} maxLength="80" onChange={event => setProfile({ ...profile, name: event.target.value })} required /></label>
          <label>Email<input type="email" value={profile.email} onChange={event => setProfile({ ...profile, email: event.target.value })} required /></label>
          <div className="form-grid"><label>Display currency<select value={profile.currency} onChange={event => setProfile({ ...profile, currency: event.target.value })}><option value="INR">INR · ₹</option><option value="USD">USD · $</option><option value="EUR">EUR · €</option></select></label><label>Theme<select value={profile.theme} onChange={event => setProfile({ ...profile, theme: event.target.value })}><option value="light">Light</option><option value="dark">Dark</option></select></label></div>
          <label>Timezone<input value={profile.timezone} maxLength="80" onChange={event => setProfile({ ...profile, timezone: event.target.value })} placeholder="e.g. Asia/Kolkata" required /></label>
          {currencyStatus === "unavailable" && <p className="settings-note">Live exchange rates are unavailable. INR display remains available; retry after reconnecting.</p>}
          {profileNotice && <p className="settings-success"><Check size={14}/>{profileNotice}</p>}
          <div className="budget-form-actions"><button className="button button-primary" type="submit"><Save size={15}/> Save preferences</button></div>
        </form>
        <form className="panel budget-form" onSubmit={savePassword}>
          <div className="panel-heading"><div><h2>Change password</h2><p className="muted">Confirm your current password first.</p></div><KeyRound size={18}/></div>
          <label>Current password<input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={event => setPasswords({ ...passwords, currentPassword: event.target.value })} required /></label>
          <label>New password<input type="password" autoComplete="new-password" minLength="8" maxLength="72" value={passwords.newPassword} onChange={event => setPasswords({ ...passwords, newPassword: event.target.value })} required /></label>
          {passwordNotice && <p className="settings-success"><Check size={14}/>{passwordNotice}</p>}
          <div className="budget-form-actions"><button className="button button-secondary" type="submit">Update password</button></div>
        </form>
      </section>
    </Layout>
  );
}