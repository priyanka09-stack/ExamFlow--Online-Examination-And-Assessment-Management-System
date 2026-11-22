import { useState } from "react";
import api from "../services/api";

export default function Login({ onLogin, onSwitchSignup }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      const data = response.data;

      localStorage.setItem("accessToken", data.accessToken);

      if (data.refreshToken) {
        localStorage.setItem("refreshToken", data.refreshToken);
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      onLogin(data.user);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password.");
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
          <span className="eyebrow">ONLINE EXAMINATION PLATFORM</span>
          <h1>Your next<br />achievement<br />starts here.</h1>
          <p>
            Access your examinations, manage assessments,
            and measure your progress — all in one place.
          </p>

          <div className="visual-stats">
            <div><strong>01</strong><span>Access</span></div>
            <div><strong>02</strong><span>Attempt</span></div>
            <div><strong>03</strong><span>Achieve</span></div>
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

          <span className="form-tag">WELCOME BACK</span>
          <h2>Sign in to ExamFlow</h2>
          <p className="form-subtitle">
            Enter your details to access your account.
          </p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            {error && <div className="message error">{error}</div>}

            <button className="auth-button" type="submit" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
              <span>→</span>
            </button>
          </form>

          <p className="switch-auth">
            Don't have an account?{" "}
            <button type="button" onClick={onSwitchSignup}>Create one</button>
          </p>

          <p className="auth-note">
            Secure access for students, faculty and administrators.
          </p>
        </div>
      </section>
    </main>
  );
}



