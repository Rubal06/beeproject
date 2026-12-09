import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import ErrorMessage from "../components/ErrorMessage";
import { getApiError } from "../services/api";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "customer", ownerCode: "" });
  const [error, setError] = useState("");

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.name.trim().length < 2) { setError("Name must contain at least 2 characters."); return; }
    if (form.password.length < 12) { setError("Password must contain at least 12 characters."); return; }
    try {
      await register(form.name.trim(), form.email.trim(), form.password, form.role, form.ownerCode);
      navigate("/");
    } catch (err) {
      setError(getApiError(err));
    }
  };

  return (
    <main className="filter-section">
      <div className="login-container">
        <h2 className="login-title">Create an Account ✨</h2>
        <ErrorMessage message={error} />
        <form onSubmit={submit}>
          <div className="form-group"><label className="form-label" htmlFor="name">Name</label><input id="name" name="name" className="form-input" value={form.name} onChange={change} required /></div>
          <div className="form-group"><label className="form-label" htmlFor="email">Email</label><input id="email" name="email" className="form-input" type="email" value={form.email} onChange={change} required /></div>
          <div className="form-group"><label className="form-label" htmlFor="password">Password</label><input id="password" name="password" className="form-input" type="password" value={form.password} onChange={change} required /></div>
          <div className="form-group"><label className="form-label" htmlFor="role">Account Role</label><select id="role" name="role" className="form-select" value={form.role} onChange={change}><option value="customer">Customer</option><option value="owner">Restaurant Owner</option></select></div>
          {form.role === "owner" && <div className="form-group"><label className="form-label" htmlFor="ownerCode">Owner Registration Code</label><input id="ownerCode" name="ownerCode" className="form-input" value={form.ownerCode} onChange={change} required /></div>}
          <button type="submit" className="btn btn-primary" style={{ width: "100%" }}>Create Account</button>
        </form>
        <p style={{ marginTop: 16, textAlign: "center" }}>Already have an account? <Link to="/login">Sign in</Link></p>
      </div>
    </main>
  );
}
