import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogIn } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { login, loginWithGoogle, isAuthenticated, authPending, error, clearError } =
    useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/profile";

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    if (!email.trim() || !password) {
      setLocalError("Please enter both email and password.");
      return;
    }

    try {
      await login(email.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch {
      // AuthContext stores formatted error
    }
  };

  const handleGoogleLogin = async () => {
    setLocalError("");
    try {
      await loginWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch {
      // AuthContext stores formatted error
    }
  };

  const activeError = localError || error;

  return (
    <div className="auth-wrap">
      <section className="auth-card">
        <div className="auth-card__head">
          <h1>Welcome Back</h1>
          <p>Sign in to access your synced expeditions and personal gear locker.</p>
        </div>

        {activeError && (
          <div className="alert alert--error" role="alert">
            {activeError}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="field__label">Email Address</span>
            <input
              type="email"
              className="input"
              placeholder="climber@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span className="field__label">Password</span>
            <input
              type="password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={authPending}
          >
            <LogIn size={16} />
            <span>{authPending ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="btn btn--secondary btn--full"
          disabled={authPending}
          onClick={handleGoogleLogin}
        >
          Continue with Google
        </button>

        <p className="auth-card__footer">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="link-accent">
            Create one
          </Link>
        </p>
      </section>
    </div>
  );
}
