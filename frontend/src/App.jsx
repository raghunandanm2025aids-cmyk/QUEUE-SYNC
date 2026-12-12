import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "./components/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { getStoredUser, homeForRole } from "./components/session";
import Login from "./pages/login";
import Register from "./pages/register";
import UserPage from "./pages/user";
import ServicesPage from "./pages/services";
import TokensPage from "./pages/tokens";
import AdminPage from "./pages/admin";

function HomeRedirect() {
  const user = getStoredUser();
  return <Navigate to={user ? homeForRole(user.role) : "/login"} replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<HomeRedirect />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route element={<ProtectedRoute roles={["customer"]} />}>
              <Route path="/user" element={<UserPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={["customer", "admin"]} />}>
              <Route path="/services" element={<ServicesPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={["customer", "staff", "admin"]} />}>
              <Route path="/tokens" element={<TokensPage />} />
            </Route>
            <Route element={<ProtectedRoute roles={["admin"]} />}>
              <Route path="/admin" element={<AdminPage />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
