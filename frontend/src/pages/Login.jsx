import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import ErrorMessage from "../components/ErrorMessage";
import { getApiError } from "../services/api";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await login(email.trim(), password);
      navigate("/");
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <main className="filter-section">
      <div className="login-container">
        <h2 className="login-title">Welcome Back 🔐</h2>
        <ErrorMessage message={error} />
        <form onSubmit={submit}>
          <div className="form-group"><label className="form-label" htmlFor="login-email">Email</label><input id="login-email" className="form-input" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></div>
          <div className="form-group"><label className="form-label" htmlFor="login-password">Password</label><input id="login-password" className="form-input" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></div>
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Sign In</button>
        </form>
        <p style={{ marginTop: 16, textAlign: "center" }}>New here? <Link to="/register">Create an account</Link></p>
      </div>
    </main>
  );
}
