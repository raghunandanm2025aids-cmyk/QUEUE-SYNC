import { useEffect, useState } from "react";
import API from "../components/api";
import { getStoredUser } from "../components/session";

function ServicesPage() {
  const user = getStoredUser();
  const isAdmin = user?.role === "admin";
  const [organizations, setOrganizations] = useState([]);
  const [services, setServices] = useState([]);
  const [organizationId, setOrganizationId] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    API.get("/organizations")
      .then(({ data }) => {
        const list = data.data.organizations;
        setOrganizations(list);
        setOrganizationId((current) => current || list[0]?._id || "");
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load organizations."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!organizationId) return;
    let active = true;
    API.get("/services", { params: { organizationId } })
      .then(({ data }) => {
        if (active) setServices(data.data.services);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || "Could not load services.");
      });
    return () => { active = false; };
  }, [organizationId]);

  async function bookService(serviceId) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data } = await API.post("/tokens", { serviceId });
      setMessage(`Token ${data.data.token.number} booked. View it on the Tokens page.`);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not book a token.");
    } finally {
      setBusy(false);
    }
  }

  async function createService(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = Object.fromEntries(new FormData(formElement));
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await API.post("/admin/services", {
        ...form,
        organizationId,
        averageServiceMinutes: Number(form.averageServiceMinutes),
      });
      formElement.reset();
      const { data } = await API.get("/services", { params: { organizationId } });
      setServices(data.data.services);
      setMessage("Service created.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create the service.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h2>{isAdmin ? "Manage services" : "Find a service"}</h2>
      {error && <p className="dashboard-message error" role="alert">{error}</p>}
      {message && <p className="dashboard-message success" role="status">{message}</p>}
      <section className="panel dashboard-simple-panel">
        <label htmlFor="organization">Organization</label>
        <select id="organization" value={organizationId} onChange={(event) => {
          setOrganizationId(event.target.value);
          setServices([]);
        }}>
          <option value="">Select an organization</option>
          {organizations.map((organization) => <option key={organization._id} value={organization._id}>{organization.name}{organization.branchName ? ` — ${organization.branchName}` : ""}</option>)}
        </select>
      </section>
      {loading ? <p>Loading organizations...</p> : (
        <section className="panel dashboard-simple-panel">
          <h3>Available services</h3>
          {services.length ? (
            <ul className="dashboard-simple-list">
              {services.map((service) => (
                <li key={service._id} className="service-row">
                  <span><strong>{service.name}</strong> · about {service.averageServiceMinutes} min per visit</span>
                  {!isAdmin && <button className="button button-primary" disabled={busy} onClick={() => bookService(service._id)}>Book token</button>}
                </li>
              ))}
            </ul>
          ) : <p>No active services for this organization yet.</p>}
        </section>
      )}
      {isAdmin && <section className="panel dashboard-simple-panel">
        <h3>Add a service</h3>
        <form className="dashboard-simple-form" onSubmit={createService}>
          <input name="name" placeholder="Service name" required minLength={2} maxLength={100} />
          <input name="prefix" placeholder="Token prefix (e.g. H)" required maxLength={4} />
          <label htmlFor="averageServiceMinutes">Average service time (minutes)</label>
          <input id="averageServiceMinutes" name="averageServiceMinutes" type="number" min="1" max="240" defaultValue="5" required />
          <button className="button button-outline" disabled={busy || !organizationId}>Add service</button>
        </form>
      </section>}
    </>
  );
}

export default ServicesPage;
