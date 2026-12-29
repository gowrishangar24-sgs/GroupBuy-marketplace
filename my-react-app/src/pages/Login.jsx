import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import AuthLayout from "../components/AuthLayout";
import axios from "axios";

const API = "/auth";

function Login() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await axios.post(`${API}/login`, {
        email: email.toLowerCase().trim(),
        password,
      });

      if (response.data.success) {
        localStorage.setItem("token", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        navigate("/");
        window.location.reload();
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Invalid email or password combination.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");

    try {
      const response = await axios.post(`${API}/forgot-password`, {
        email: email.toLowerCase().trim(),
      });
      if (response.data.success) {
        setSuccessMsg("A password reset code has been sent to your email.");
        setMode("reset");
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to send a password reset code.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await axios.post(`${API}/reset-password`, {
        email: email.toLowerCase().trim(),
        otp: resetCode.trim(),
        newPassword,
      });
      if (response.data.success) {
        alert("Password updated successfully. Please sign in with your new password.");
        setMode("login");
        setPassword("");
        setResetCode("");
        setNewPassword("");
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update your password.");
    } finally {
      setLoading(false);
    }
  };

  const modeTitle = {
    login: "Welcome back",
    forgot: "Reset your password",
    reset: "Enter your security code",
  }[mode];

  const modeDescription = {
    login: "Sign in to find your next group deal.",
    forgot: "Enter your email and we’ll send a reset code.",
    reset: "Enter the code sent to your inbox and choose a new password.",
  }[mode];

  return (
    <>
      <Navbar searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
      <AuthLayout title={modeTitle} description={modeDescription}>
        {error && <div className="alert alert-danger py-2 small" role="alert">{error}</div>}
        {successMsg && <div className="alert alert-success py-2 small" role="status">{successMsg}</div>}

        {mode === "login" && (
          <form onSubmit={handleLoginSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="login-email">Email address</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><i className="bi bi-envelope" /></span>
                <input
                  id="login-email"
                  type="email"
                  className="form-control"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="mb-2">
              <label className="form-label" htmlFor="login-password">Password</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><i className="bi bi-lock" /></span>
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  className="form-control has-trailing"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="auth-input-trailing"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
            </div>

            <div className="text-end mb-4">
              <button
                type="button"
                className="btn btn-link p-0 small text-decoration-none"
                onClick={() => {
                  setMode("forgot");
                  setError("");
                  setSuccessMsg("");
                }}
              >
                Forgot password?
              </button>
            </div>

            <button type="submit" className="btn btn-success w-100 fw-bold py-2" disabled={loading}>
              {loading ? <><span className="spinner-border spinner-border-sm me-2" />Signing in…</> : "Sign in"}
            </button>
            <p className="text-center small mt-4 mb-0 text-secondary">
              New to GroupBuy?{" "}
              <Link to="/signup" className="fw-bold text-decoration-none">Create an account</Link>
            </p>
          </form>
        )}

        {mode === "forgot" && (
          <form onSubmit={handleForgotSubmit} noValidate>
            <div className="mb-4">
              <label className="form-label" htmlFor="reset-email">Email address</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><i className="bi bi-envelope" /></span>
                <input
                  id="reset-email"
                  type="email"
                  className="form-control"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-success w-100 fw-bold py-2 mb-2" disabled={loading}>
              {loading ? "Sending reset code…" : "Send reset code"}
            </button>
            <button
              type="button"
              className="btn btn-light border w-100 py-2"
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Back to sign in
            </button>
          </form>
        )}

        {mode === "reset" && (
          <form onSubmit={handleResetSubmit} noValidate>
            <div className="mb-3">
              <label className="form-label" htmlFor="reset-code">6-digit verification code</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><i className="bi bi-shield-lock" /></span>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  className="form-control numeric"
                  placeholder="000000"
                  maxLength={6}
                  value={resetCode}
                  onChange={(event) => setResetCode(event.target.value)}
                  required
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label" htmlFor="new-password">New password</label>
              <div className="auth-input-group">
                <span className="auth-input-icon"><i className="bi bi-lock" /></span>
                <input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  className="form-control has-trailing"
                  placeholder="Choose a new password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                />
                <button
                  type="button"
                  className="auth-input-trailing"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`} />
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-success w-100 fw-bold py-2" disabled={loading}>
              {loading ? "Saving password…" : "Update password"}
            </button>
          </form>
        )}
      </AuthLayout>
      <Footer />
    </>
  );
}

export default Login;
