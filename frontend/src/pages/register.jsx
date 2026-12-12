import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerschema } from "../components/Formschema/registerschema";
import API from "../components/api";

function Register() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(registerschema),
  });

  async function submit(form) {
    setError("");
    try {
      const { data } = await API.post("/auth/register", form);
      localStorage.setItem("queuesync-token", data.data.token);
      localStorage.setItem("queuesync-user", JSON.stringify(data.data.user));
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not create an account.");
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-form-wrap" onSubmit={handleSubmit(submit)}>
        <Link className="brand" to="/register"><span className="brand-mark">Q</span> QueueSync</Link>
        <h2>Create account</h2>
        <label htmlFor="name">Name</label>
        <input id="name" autoComplete="name" {...register("name")} />
        {errors.name && <p className="form-error">{errors.name.message}</p>}
        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="email" {...register("email")} />
        {errors.email && <p className="form-error">{errors.email.message}</p>}
        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="new-password" {...register("password")} />
        {errors.password && <p className="form-error">{errors.password.message}</p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary button-full" disabled={isSubmitting}>
          {isSubmitting ? "Creating account..." : "Create account"}
        </button>
        <p className="auth-switch">Have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </main>
  );
}

export default Register;
