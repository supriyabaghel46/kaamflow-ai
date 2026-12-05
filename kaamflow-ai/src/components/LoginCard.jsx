import { useState } from "react";
import { Wrench } from "lucide-react";

function LoginCard({ onLogin }) {
  const [username, setUsername] = useState("shivam");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onLogin(username.trim(), password);
    } catch (err) {
      setError(err.message || "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-screen">
      <form className="jobs-card login-card" onSubmit={handleSubmit}>
        <div className="login-brand">
          <Wrench size={28} />
          <div>
            <h2>KaamFlow AI</h2>
            <p>Repair Shop Assistant</p>
          </div>
        </div>

        <h3>Owner login</h3>

        <label>
          Username
          <input
            name="username"
            autoComplete="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </label>

        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <button className="add-job-btn" type="submit" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"}
        </button>

        <p className="customers-subtitle login-hint">
          Default demo login: shivam / kaamflow123
        </p>
      </form>
    </div>
  );
}

export default LoginCard;
