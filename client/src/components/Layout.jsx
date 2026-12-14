import { Camera, Wallet, LogOut, LayoutDashboard, LoaderCircle, PiggyBank, Target, Bell, Landmark, CalendarClock, ReceiptText, ChartNoAxesCombined, CalendarDays, Settings as SettingsIcon, Sparkles, Shield, Menu, X } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";

async function resizeProfilePhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Choose an image smaller than 5 MB.");

  const image = await createImageBitmap(file);
  const scale = Math.min(1, 384 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  const profilePhoto = canvas.toDataURL("image/jpeg", 0.78);
  if (profilePhoto.length > 180000) throw new Error("This photo could not be compressed enough. Choose a simpler image.");
  return profilePhoto;
}

export default function Layout({ children }) {
  const { user, updateProfilePhoto, logout } = useAuth();
  const location = useLocation();
  const fileInput = useRef(null);
  const [navOpen, setNavOpen] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [photoError, setPhotoError] = useState("");

  useEffect(() => { setNavOpen(false); }, [location.pathname]);

  useEffect(() => {
    function closeOnEscape(event) {
      if (event.key === "Escape") setNavOpen(false);
    }
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  async function handlePhotoChange(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setPhotoError("");
    setPhotoSaving(true);
    try {
      await updateProfilePhoto(await resizeProfilePhoto(file));
    } catch (error) {
      setPhotoError(error.response?.data?.message || error.message || "Could not save your profile photo.");
    } finally {
      setPhotoSaving(false);
    }
  }

  return (
    <div className={`app-shell ${navOpen ? "nav-open" : ""}`}>
      <button className="mobile-menu-toggle" type="button" aria-label={navOpen ? "Close navigation" : "Open navigation"} aria-expanded={navOpen} onClick={() => setNavOpen(open => !open)}>
        {navOpen ? <X size={20}/> : <Menu size={20}/ >}
      </button>
      {navOpen && <button className="sidebar-backdrop" type="button" aria-label="Close navigation" onClick={() => setNavOpen(false)}/>}
      <aside className={`sidebar ${navOpen ? "is-open" : ""}`}>
        <div className="brand"><span className="brand-icon"><Wallet size={21}/></span><span>PocketWise</span></div>
        <div className="side-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation" onClick={() => setNavOpen(false)}>
          <NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><LayoutDashboard size={18}/> Overview</NavLink>
          <NavLink to="/budgets" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><PiggyBank size={18}/> Budgets</NavLink>
          <NavLink to="/goals" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><Target size={18}/> Savings Goals</NavLink>
          <NavLink to="/notifications" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><Bell size={18}/> Notifications</NavLink>
          <NavLink to="/accounts" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><Landmark size={18}/> Accounts</NavLink>
          <NavLink to="/recurring" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><CalendarClock size={18}/> Recurring Payments</NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><ReceiptText size={18}/> Transactions</NavLink>
          <NavLink to="/analytics" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><ChartNoAxesCombined size={18}/> Analytics</NavLink>
          <NavLink to="/calendar" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><CalendarDays size={18}/> Financial Calendar</NavLink>
          <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><SettingsIcon size={18}/> Settings</NavLink>
          <NavLink to="/insights" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><Sparkles size={18}/> AI Insights</NavLink>
          {user?.role === "admin" && <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}><Shield size={18}/> Admin</NavLink>}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-chip">
            <div className="avatar-wrap">
              {user?.profilePhoto
                ? <img className="avatar avatar-photo" src={user.profilePhoto} alt={`${user.name}'s profile`} />
                : <div className="avatar">{user?.name?.[0]?.toUpperCase()}</div>}
              <button className="profile-photo-button" type="button" title="Change profile photo" aria-label="Change profile photo" disabled={photoSaving} onClick={() => fileInput.current?.click()}>
                {photoSaving ? <LoaderCircle size={12} className="photo-spinner" /> : <Camera size={12} />}
              </button>
              <input ref={fileInput} type="file" accept="image/*" hidden onChange={handlePhotoChange} />
            </div>
            <div className="user-meta"><strong>{user?.name}</strong><small>{user?.email}</small></div>
          </div>
          {photoError && <div className="profile-photo-error" role="alert">{photoError}</div>}
          <button className="logout-button" onClick={logout}><LogOut size={17}/> Sign out</button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
