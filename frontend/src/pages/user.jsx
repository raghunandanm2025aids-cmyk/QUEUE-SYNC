import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import API from "../components/api";
import { getStoredUser } from "../components/session";

function UserPage() {
  const user = getStoredUser();
  const [tokens, setTokens] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    API.get("/tokens/mine")
      .then(({ data }) => setTokens(data.data.tokens))
      .catch((requestError) => setError(requestError.response?.data?.message || "Could not load your tokens."));
  }, []);

  const activeTokens = tokens.filter((token) => ["waiting", "called", "serving"].includes(token.status));

  return (
    <>
      <h2>Welcome, {user?.name}</h2>
      <p>Book a visit and follow your place in the queue from here.</p>
      {error && <p className="dashboard-message error" role="alert">{error}</p>}
      <section className="dashboard-simple-stats">
        <div className="panel"><strong>{activeTokens.length}</strong><span>Active tokens</span></div>
        <div className="panel"><strong>{tokens.length}</strong><span>Total bookings</span></div>
      </section>
      <section className="panel dashboard-simple-panel">
        <h3>Your next step</h3>
        <p>Choose an organization and service to get a digital queue token.</p>
        <Link className="button button-primary" to="/services">Browse services</Link>
        <Link className="button button-outline" to="/tokens">View my tokens</Link>
      </section>
    </>
  );
}

export default UserPage;
