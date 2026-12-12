import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../components/api";

function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setError("");

    try {
      const { data } = await API.post("/auth/login", form);
      localStorage.setItem("queuesync-token", data.data.token);
      localStorage.setItem("queuesync-user", JSON.stringify(data.data.user));
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not sign in.");
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-form-wrap" onSubmit={submit}>
        <Link className="brand" to="/login"><span className="brand-mark">Q</span> QueueSync</Link>
        <h2>Sign in</h2>
        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required />
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-full">Sign in</button>
        <p className="auth-switch">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </main>
  );
}

export default Login;
