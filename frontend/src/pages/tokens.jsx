import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { io } from "socket.io-client";
import API from "../components/api";
import { getStoredUser } from "../components/session";

const activeStatuses = ["waiting", "called", "serving"];

function TokensPage() {
  const [user] = useState(getStoredUser);
  const [organizations, setOrganizations] = useState([]);
  const [services, setServices] = useState([]);
  const [organizationId, setOrganizationId] = useState(() => getStoredUser()?.organizationId || "");
  const [serviceId, setServiceId] = useState("");
  const [tokens, setTokens] = useState([]);
  const [queue, setQueue] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const socketRef = useRef(null);
  const refreshRef = useRef(() => {});
  const isCustomer = user?.role === "customer";
  const isStaff = user?.role === "staff" || user?.role === "admin";
  const isAdmin = user?.role === "admin";

  const loadTokens = useCallback(async () => {
    const { data } = await API.get("/tokens/mine");
    setTokens(data.data.tokens);
  }, []);

  const loadQueue = useCallback(async () => {
    if (!serviceId) return;
    const { data } = await API.get("/staff/queue", { params: { serviceId } });
    setQueue(data.data.tokens);
  }, [serviceId]);

  useEffect(() => {
    if (isCustomer) {
      API.get("/tokens/mine")
        .then(({ data }) => setTokens(data.data.tokens))
        .catch((requestError) => setError(requestError.response?.data?.message || "Could not load your tokens."));
    }
  }, [isCustomer]);

  useEffect(() => {
    if (!isAdmin) return;
    API.get("/organizations")
      .then(({ data }) => {
        setOrganizations(data.data.organizations);
        setOrganizationId((current) => current || data.data.organizations[0]?._id || "");
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load organizations."));
  }, [isAdmin]);

  useEffect(() => {
    if (!isStaff || !organizationId) return;
    API.get("/services", { params: { organizationId } })
      .then(({ data }) => {
        setServices(data.data.services);
        setServiceId((current) => data.data.services.some((service) => service._id === current)
          ? current
          : data.data.services[0]?._id || "");
      })
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load services."));
  }, [isStaff, organizationId]);

  useEffect(() => {
    if (!isStaff || !serviceId) return;
    API.get("/staff/queue", { params: { serviceId } })
      .then(({ data }) => setQueue(data.data.tokens))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load the queue."));
  }, [isStaff, serviceId]);

  useEffect(() => {
    refreshRef.current = () => {
      if (isCustomer) {
        loadTokens().catch((requestError) => setError(requestError.response?.data?.message || "Queue update failed."));
      } else if (isStaff && serviceId) {
        loadQueue().catch((requestError) => setError(requestError.response?.data?.message || "Queue update failed."));
      }
    };
  }, [isCustomer, isStaff, loadQueue, loadTokens, serviceId]);

  useEffect(() => {
    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
      auth: { token: localStorage.getItem("queuesync-token") },
    });
    socketRef.current = socket;
    socket.on("queue:update", () => refreshRef.current());
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    const serviceIds = isCustomer
      ? tokens.filter((token) => activeStatuses.includes(token.status)).map((token) => token.service?._id).filter(Boolean)
      : [serviceId].filter(Boolean);
    socketRef.current?.emit("queue:subscribe", { serviceIds });
  }, [isCustomer, serviceId, tokens]);

  async function runAction(action) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data } = await action();
      return data.data;
    } catch (requestError) {
      setError(requestError.response?.data?.message || "The request could not be completed.");
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function callNext() {
    const result = await runAction(() => API.post("/staff/tokens/call-next", { serviceId }));
    if (!result) return;
    setMessage(result.token ? `Called ${result.token.number}.` : "There are no waiting tokens.");
    await loadQueue();
  }

  async function updateToken(tokenId, action) {
    const result = await runAction(() => API.post(`/staff/tokens/${tokenId}/${action}`));
    if (!result) return;
    setMessage(result.message);
    await loadQueue();
  }

  async function createWalkIn(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const customerName = new FormData(formElement).get("customerName");
    const result = await runAction(() => API.post("/staff/tokens/walk-in", { serviceId, customerName }));
    if (!result) return;
    formElement.reset();
    setMessage(`Walk-in token ${result.token.number} created.`);
    await loadQueue();
  }

  async function verifyToken(event) {
    event.preventDefault();
    const qrPayload = new FormData(event.currentTarget).get("qrPayload");
    const result = await runAction(() => API.post("/staff/tokens/verify", { qrPayload }));
    if (result) setMessage(`Verified ${result.token.number} — ${result.token.status}.`);
  }

  const currentToken = queue.find((token) => token.status === "called" || token.status === "serving");
  const waitingTokens = queue.filter((token) => token.status === "waiting");

  return (
    <>
      <h2>{isCustomer ? "My tokens" : "Queue management"}</h2>
      {error && <p className="dashboard-message error" role="alert">{error}</p>}
      {message && <p className="dashboard-message success" role="status">{message}</p>}
      {isStaff ? (
        <>
          {isAdmin && <section className="panel dashboard-simple-panel">
            <label htmlFor="organization">Organization</label>
            <select id="organization" value={organizationId} onChange={(event) => {
              setOrganizationId(event.target.value);
              setServiceId("");
              setServices([]);
              setQueue([]);
            }}>
              <option value="">Select an organization</option>
              {organizations.map((organization) => <option key={organization._id} value={organization._id}>{organization.name}</option>)}
            </select>
          </section>}
          <section className="panel dashboard-simple-panel">
            <label htmlFor="service">Service</label>
            <select id="service" value={serviceId} onChange={(event) => {
              setServiceId(event.target.value);
              setQueue([]);
            }}>
              <option value="">Select a service</option>
              {services.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}
            </select>
            <h3>Queue</h3>
            <p>Now serving: <strong>{currentToken?.number || "Nobody"}</strong></p>
            {currentToken?.status === "called" && <button className="button button-primary" disabled={busy} onClick={() => updateToken(currentToken._id, "start")}>Start service</button>}
            {currentToken?.status === "serving" && <button className="button button-primary" disabled={busy} onClick={() => updateToken(currentToken._id, "complete")}>Complete service</button>}
            <button className="button button-outline" disabled={busy || !serviceId} onClick={callNext}>Call next ({waitingTokens.length} waiting)</button>
            <ul className="dashboard-simple-list">
              {waitingTokens.map((token) => <li key={token._id}><strong>{token.number}</strong> — {token.customerName || token.customer?.name || "Walk-in"}</li>)}
              {!waitingTokens.length && <li>No customers are waiting.</li>}
            </ul>
            <form className="dashboard-simple-form" onSubmit={createWalkIn}>
              <h3>Walk-in token</h3>
              <input name="customerName" placeholder="Customer name (optional)" maxLength={80} />
              <button className="button button-outline" disabled={busy || !serviceId}>Create walk-in</button>
            </form>
            <form className="dashboard-simple-form" onSubmit={verifyToken}>
              <h3>Verify QR pass</h3>
              <input name="qrPayload" placeholder="Paste QR verification code" required />
              <button className="button button-outline" disabled={busy}>Verify token</button>
            </form>
          </section>
        </>
      ) : (
        <section className="panel dashboard-simple-panel">
          <h3>Your bookings</h3>
          <ul className="dashboard-simple-list">
            {tokens.map((token) => <li key={token._id} className="dashboard-token">
              <div><strong>{token.number}</strong> — {token.service?.name} · {token.status}</div>
              {activeStatuses.includes(token.status) && <p>Position: {token.position} · Estimated wait: {token.estimatedWaitMinutes} min</p>}
              {token.organization?.name && <p>{token.organization.name}{token.organization.branchName ? ` · ${token.organization.branchName}` : ""}</p>}
              {token.qrPayload && <details><summary>Show QR pass</summary><QRCodeSVG value={token.qrPayload} size={120} /><code>{token.qrPayload}</code></details>}
            </li>)}
            {!tokens.length && <li>No tokens yet. Browse services to book one.</li>}
          </ul>
        </section>
      )}
    </>
  );
}

export default TokensPage;
