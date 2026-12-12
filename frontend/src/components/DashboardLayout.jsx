import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { getStoredUser } from "./session";

function DashboardLayout() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const links = user?.role === "admin"
    ? [["/admin", "Admin"], ["/services", "Services"], ["/tokens", "Tokens"]]
    : user?.role === "staff"
      ? [["/tokens", "Queue"]]
      : [["/user", "Overview"], ["/services", "Services"], ["/tokens", "My tokens"]];

  function signOut() {
    localStorage.removeItem("queuesync-token");
    localStorage.removeItem("queuesync-user");
    navigate("/login", { replace: true });
  }

  return (
    <main className="dashboard-simple">
      <header className="dashboard-simple-header">
        <div>
          <Link className="brand" to="/"><span className="brand-mark">Q</span> QueueSync</Link>
          <p>{user?.name} · {user?.role}</p>
        </div>
        <nav className="dashboard-nav" aria-label="Main navigation">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <button className="button button-outline" onClick={signOut}>Sign out</button>
        </nav>
      </header>
      <Outlet />
    </main>
  );
}

export default DashboardLayout;
