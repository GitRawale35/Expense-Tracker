import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { setDisplayCurrency, setExchangeRates } from "../services/money";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currencyStatus, setCurrencyStatus] = useState("loading");

  async function applyUser(data) {
    setUser({ ...data, role: data.role || "user" });
    setDisplayCurrency(data.currency || "INR");
    document.documentElement.dataset.theme = data.theme || "light";
    try {
      const { data: rates } = await api.get("/currency/rates");
      setExchangeRates(rates.rates);
      setCurrencyStatus("available");
    } catch {
      setCurrencyStatus("unavailable");
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("expense_token");
    if (!token) { setLoading(false); return; }
    api.get("/auth/me")
      .then(({ data }) => applyUser(data))
      .catch(() => localStorage.removeItem("expense_token"))
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("expense_token", data.token);
    await applyUser(data);
  }

  async function register(name, email, password) {
    const { data } = await api.post("/auth/register", { name, email, password });
    localStorage.setItem("expense_token", data.token);
    await applyUser(data);
  }

  async function updateProfile(profile) {
    const { data } = await api.patch("/auth/profile", profile);
    await applyUser(data);
  }

  async function updatePassword(passwords) {
    return api.put("/auth/password", passwords);
  }

  async function updateProfilePhoto(profilePhoto) {
    const { data } = await api.put("/auth/profile-photo", { profilePhoto });
    setUser(current => current ? { ...current, profilePhoto: data.profilePhoto } : current);
  }

  function logout() {
    localStorage.removeItem("expense_token");
    setUser(null);
    setDisplayCurrency("INR");
    document.documentElement.dataset.theme = "light";
  }

  return <AuthContext.Provider value={{ user, loading, currencyStatus, login, register, updateProfile, updatePassword, updateProfilePhoto, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
