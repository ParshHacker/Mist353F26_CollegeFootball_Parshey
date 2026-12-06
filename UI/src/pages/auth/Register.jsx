import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { authenticateUser, registerUser } from '../../api/endpoints.js';
import { homePathFor, useSession } from '../../store/session.js';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import AuthLayout from './AuthLayout.jsx';

const MIN_PASSWORD = 8;

export default function Register() {
  const signIn = useSession((s) => s.signIn);
  const navigate = useNavigate();
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', role: 'User' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const details = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
      };
      await registerUser(details);
      // sign straight in with the new account
      const user = await authenticateUser(details.email, details.password);
      signIn(user);
      toast.success(`Welcome, ${user.FirstName}!`, {
        description:
          user.AppUserRole === 'Admin'
            ? 'You can schedule games and enter scores.'
            : 'Follow a few teams to see their schedules and results.',
      });
      navigate(homePathFor(user), { replace: true });
    } catch (err) {
      setError(
        err.status === 409 ? 'An account with this email already exists. Try signing in.' : err.message,
      );
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Follow teams, check results and predict the games of the week."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form className="stack" onSubmit={handleSubmit}>
        <div className="field">
          <span className="field-label">Account type</span>
          <SegmentedControl
            label="Account type"
            value={form.role}
            onChange={(role) => setForm((current) => ({ ...current, role }))}
            options={[
              { value: 'User', label: 'Fan', caption: 'Follow teams' },
              { value: 'Admin', label: 'Admin', caption: 'Manage games' },
            ]}
          />
        </div>
        <div className="form-grid">
          <div className="field">
            <label className="field-label" htmlFor="firstName">
              First name
            </label>
            <input
              id="firstName"
              className="input"
              autoComplete="given-name"
              required
              maxLength={50}
              value={form.firstName}
              onChange={update('firstName')}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="lastName">
              Last name
            </label>
            <input
              id="lastName"
              className="input"
              autoComplete="family-name"
              required
              maxLength={50}
              value={form.lastName}
              onChange={update('lastName')}
            />
          </div>
        </div>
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
            value={form.email}
            onChange={update('email')}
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
            autoComplete="new-password"
            required
            minLength={MIN_PASSWORD}
            maxLength={50}
            value={form.password}
            onChange={update('password')}
          />
          <span className="field-hint">At least {MIN_PASSWORD} characters.</span>
        </div>
        <button type="submit" className="btn btn-primary auth-submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
        <p className="form-error" role="alert">
          {error}
        </p>
      </form>
    </AuthLayout>
  );
}
