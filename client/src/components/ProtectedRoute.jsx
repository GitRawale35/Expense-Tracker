import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center-screen">Loading your workspace...</div>;
  if (user && admin && user.role !== "admin") return <Navigate to="/" replace />;
  return user ? children : <Navigate to="/login" replace />;
}
