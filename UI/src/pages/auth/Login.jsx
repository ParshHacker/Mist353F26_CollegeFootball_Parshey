import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { authenticateUser } from '../../api/endpoints.js';
import { homePathFor, useSession } from '../../store/session.js';
import AuthLayout from './AuthLayout.jsx';

export default function Login() {
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await authenticateUser(email.trim(), password);
      signIn(user);
      // back to the page that sent them here, if it belongs to their role
      const from = location.state?.from;
      const isAdminPage = from?.startsWith('/admin');
      const allowed = from && from !== '/' && isAdminPage === (user.AppUserRole === 'Admin');
      navigate(allowed ? from : homePathFor(user), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Sign in"
      subtitle="Track your teams and make your weekly picks."
      footer={
        <>
          New here? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form className="stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            required
            maxLength={50}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            className="input"
            type="password"
            autoComplete="current-password"
            required
            maxLength={50}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="form-error" role="alert">
          {error}
        </p>
      </form>
    </AuthLayout>
  );
}
