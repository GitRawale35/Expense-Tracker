import { Navigate, Route, Routes } from "react-router-dom";
import AuthPage from "./pages/AuthPage";
import Budgets from "./pages/Budgets";
import Dashboard from "./pages/Dashboard";
import SavingsGoals from "./pages/SavingsGoals";
import Notifications from "./pages/Notifications";
import Accounts from "./pages/Accounts";
import RecurringPayments from "./pages/RecurringPayments";
import Transactions from "./pages/Transactions";
import Analytics from "./pages/Analytics";
import FinancialCalendar from "./pages/FinancialCalendar";
import Settings from "./pages/Settings";
import Insights from "./pages/Insights";
import AdminDashboard from "./pages/AdminDashboard";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login"/>}/>
      <Route path="/register" element={<AuthPage mode="register"/>}/>
      <Route path="/" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/>
      <Route path="/budgets" element={<ProtectedRoute><Budgets/></ProtectedRoute>}/>
      <Route path="/goals" element={<ProtectedRoute><SavingsGoals/></ProtectedRoute>}/>
      <Route path="/notifications" element={<ProtectedRoute><Notifications/></ProtectedRoute>}/>
      <Route path="/accounts" element={<ProtectedRoute><Accounts/></ProtectedRoute>}/>
      <Route path="/recurring" element={<ProtectedRoute><RecurringPayments/></ProtectedRoute>}/>
      <Route path="/transactions" element={<ProtectedRoute><Transactions/></ProtectedRoute>}/>
      <Route path="/analytics" element={<ProtectedRoute><Analytics/></ProtectedRoute>}/>
      <Route path="/calendar" element={<ProtectedRoute><FinancialCalendar/></ProtectedRoute>}/>
      <Route path="/settings" element={<ProtectedRoute><Settings/></ProtectedRoute>}/>
      <Route path="/insights" element={<ProtectedRoute><Insights/></ProtectedRoute>}/>
      <Route path="/admin" element={<ProtectedRoute admin><AdminDashboard/></ProtectedRoute>}/>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
  );
}
