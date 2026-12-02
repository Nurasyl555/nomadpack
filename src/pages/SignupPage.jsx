import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, UserPlus, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupPage() {
  const { signup, loginWithGoogle, isAuthenticated, authPending, error, clearError } =
    useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [validationError, setValidationError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/profile", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const rules = {
    minLength: password.length >= 8,
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
    matches: password.length > 0 && password === confirmPassword
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError("");

    if (!EMAIL_REGEX.test(email.trim())) {
      setValidationError("Please enter a valid email address.");
      return;
    }
    if (!rules.minLength || !rules.hasNumber || !rules.hasSpecial) {
      setValidationError(
        "Password must be at least 8 characters and include a number and a special character."
      );
      return;
    }
    if (!rules.matches) {
      setValidationError("Passwords do not match.");
      return;
    }

    try {
      await signup(email.trim(), password, displayName);
      navigate("/profile", { replace: true });
    } catch {
      // AuthContext stores formatted error
    }
  };

  const handleGoogleSignup = async () => {
    setValidationError("");
    try {
      await loginWithGoogle();
      navigate("/profile", { replace: true });
    } catch {
      // AuthContext stores formatted error
    }
  };

  const activeError = validationError || error;

  const renderRule = (met, label) => (
    <li className={met ? "rule rule--met" : "rule"}>
      {met ? <Check size={14} /> : <X size={14} />}
      <span>{label}</span>
    </li>
  );

  return (
    <div className="auth-wrap">
      <section className="auth-card">
        <div className="auth-card__head">
          <h1>Create NomadPack Account</h1>
          <p>Save personal gear lockers and cloud-sync your mountain expeditions.</p>
        </div>

        {activeError && (
          <div className="alert alert--error" role="alert">
            {activeError}
          </div>
        )}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="field__label">Display Name (optional)</span>
            <input
              type="text"
              className="input"
              placeholder="e.g. Alpinist"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>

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
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>

          <label className="field">
            <span className="field__label">Confirm Password</span>
            <input
              type="password"
              className="input"
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
            />
          </label>

          <ul className="password-rules" aria-label="Password requirements">
            {renderRule(rules.minLength, "At least 8 characters")}
            {renderRule(rules.hasNumber, "Contains at least 1 number")}
            {renderRule(rules.hasSpecial, "Contains at least 1 special character (!@#$...)")}
            {renderRule(rules.matches, "Password confirmation matches")}
          </ul>

          <button
            type="submit"
            className="btn btn--primary btn--full"
            disabled={authPending}
          >
            <UserPlus size={16} />
            <span>{authPending ? "Creating account..." : "Sign Up"}</span>
          </button>
        </form>

        <div className="auth-divider">
          <span>or</span>
        </div>

        <button
          type="button"
          className="btn btn--secondary btn--full"
          disabled={authPending}
          onClick={handleGoogleSignup}
        >
          Continue with Google
        </button>

        <p className="auth-card__footer">
          Already registered?{" "}
          <Link to="/login" className="link-accent">
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
}
