import { useEffect, useState } from "react";
import API from "../components/api";

function AdminPage() {
  const [analytics, setAnalytics] = useState(null);
  const [organizations, setOrganizations] = useState([]);
  const [organizationId, setOrganizationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadOrganizations() {
    const { data } = await API.get("/organizations");
    setOrganizations(data.data.organizations);
    setOrganizationId((current) => current || data.data.organizations[0]?._id || "");
  }

  useEffect(() => {
    API.get("/admin/analytics")
      .then(({ data }) => setAnalytics(data.data))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load analytics."));
    API.get("/organizations")
      .then(({ data }) => {
        setOrganizations(data.data.organizations);
        setOrganizationId((current) => current || data.data.organizations[0]?._id || "");
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load organizations."));
  }, []);

  async function createOrganization(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data } = await API.post("/admin/organizations", form);
      formElement.reset();
      await loadOrganizations();
      setOrganizationId(data.data.organization._id);
      setMessage("Organization created.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create the organization.");
    } finally {
      setBusy(false);
    }
  }

  async function createStaff(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await API.post("/admin/staff", { ...form, organizationId });
      formElement.reset();
      setMessage("Staff account created.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create the staff account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2>Administrator overview</h2>
      {error && <p className="dashboard-message error" role="alert">{error}</p>}
      {message && <p className="dashboard-message success" role="status">{message}</p>}
      {analytics && <section className="dashboard-simple-stats">
        <div className="panel"><strong>{analytics.tokensToday}</strong><span>Tokens today</span></div>
        <div className="panel"><strong>{analytics.waiting}</strong><span>Waiting now</span></div>
        <div className="panel"><strong>{analytics.averageWaitMinutes} min</strong><span>Average wait</span></div>
        <div className="panel"><strong>{analytics.completedToday}</strong><span>Completed today</span></div>
      </section>}
      <section className="panel dashboard-simple-panel">
        <h3>Organizations</h3>
        <p>{organizations.length} active organizations. Add a new location or manage its services.</p>
        <form className="dashboard-simple-form" onSubmit={createOrganization}>
          <input name="name" placeholder="Organization name" required minLength={2} maxLength={100} />
          <select name="type" defaultValue="hospital">
            <option value="hospital">Hospital</option><option value="bank">Bank</option>
            <option value="college">College</option><option value="other">Other</option>
          </select>
          <input name="branchName" placeholder="Branch name (optional)" maxLength={100} />
          <button className="button button-outline" disabled={busy}>Create organization</button>
        </form>
      </section>
      <section className="panel dashboard-simple-panel">
        <h3>Add staff account</h3>
        <form className="dashboard-simple-form" onSubmit={createStaff}>
          <label htmlFor="staffOrganization">Organization</label>
          <select id="staffOrganization" value={organizationId} onChange={(event) => setOrganizationId(event.target.value)}>
            <option value="">Select an organization</option>
            {organizations.map((organization) => <option key={organization._id} value={organization._id}>{organization.name}</option>)}
          </select>
          <input name="name" placeholder="Staff name" required minLength={2} maxLength={80} />
          <input name="email" type="email" placeholder="Staff email" required />
          <input name="password" type="password" placeholder="Temporary password (8+ characters)" required minLength={8} />
          <button className="button button-outline" disabled={busy || !organizationId}>Create staff</button>
        </form>
      </section>
    </>
  );
}

export default AdminPage;
