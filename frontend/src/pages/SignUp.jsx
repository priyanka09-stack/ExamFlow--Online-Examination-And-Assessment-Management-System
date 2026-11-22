import { useState } from "react";
import api from "../services/api";

export default function Signup({ onSwitchLogin }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState("");

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await api.post("/auth/register", form);

      setSuccess("Account created successfully! You can now log in.");
      setForm({ name: "", email: "", password: "" });
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to create your account."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="brand">
          <div className="brand-icon">E</div>
          <span>Exam<span className="brand-light">Flow</span></span>
        </div>

        <div className="visual-content">
          <span className="eyebrow">YOUR LEARNING JOURNEY STARTS HERE</span>
          <h1>Prepare smarter.<br />Perform better.</h1>
          <p>
            One platform to take assessments, track your progress,
            and achieve your academic goals.
          </p>

          <div className="visual-stats">
            <div><strong>01</strong><span>Learn</span></div>
            <div><strong>02</strong><span>Practice</span></div>
            <div><strong>03</strong><span>Excel</span></div>
          </div>
        </div>

        <span className="visual-footer">A smarter way to assess learning.</span>
      </section>

      <section className="auth-form-section">
        <div className="auth-card">
          <div className="mobile-brand">
            <div className="brand-icon">E</div>
            <span>Exam<span className="brand-light">Flow</span></span>
          </div>

          <span className="form-tag">GET STARTED</span>
          <h2>Create your account</h2>
          <p className="form-subtitle">
            Join ExamFlow and start your learning journey.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              required
            />

            <label htmlFor="email">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Create a password"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              required
            />

            {error && <div className="message error">{error}</div>}
            {success && <div className="message success">{success}</div>}

            <button className="auth-button" type="submit" disabled={loading}>
              {loading ? "Creating account..." : "Create account"}
              <span>→</span>
            </button>
          </form>

          <p className="switch-auth">
            Already have an account?{" "}
            <button type="button" onClick={onSwitchLogin}>Sign in</button>
          </p>

          <p className="auth-note">
            By creating an account, you agree to use the platform responsibly.
          </p>
        </div>
      </section>
    </main>
  );
}