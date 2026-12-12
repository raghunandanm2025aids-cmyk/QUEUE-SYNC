import { Navigate, Outlet } from "react-router-dom";
import { getStoredUser, homeForRole } from "./session";

function ProtectedRoute({ roles }) {
  const user = getStoredUser();
  if (!localStorage.getItem("queuesync-token") || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeForRole(user.role)} replace />;
  return <Outlet />;
}

export default ProtectedRoute;
