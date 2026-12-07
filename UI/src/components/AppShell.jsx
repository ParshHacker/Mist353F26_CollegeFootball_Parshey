import { NavLink, Outlet, useNavigate } from 'react-router';
import { useSession } from '../store/session.js';
import { FootballIcon } from './Icons.jsx';
import './AppShell.css';

const FAN_LINKS = [
  { to: '/my-teams', label: 'My Teams' },
  { to: '/week', label: 'This Week' },
  { to: '/teams', label: 'All Teams' },
  { to: '/results', label: 'Results' },
  { to: '/leaderboard', label: 'Leaderboard' },
];

const ADMIN_LINKS = [
  { to: '/admin/weeks', label: 'Weeks' },
  { to: '/admin/schedule', label: 'Schedule' },
  { to: '/admin/scores', label: 'Scores' },
  { to: '/admin/predictions', label: 'Predictions' },
  { to: '/leaderboard', label: 'Leaderboard' },
];

export default function AppShell() {
  const user = useSession((s) => s.user);
  const signOut = useSession((s) => s.signOut);
  const navigate = useNavigate();
  const isAdmin = user.AppUserRole === 'Admin';
  const links = isAdmin ? ADMIN_LINKS : FAN_LINKS;

  function handleSignOut() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="shell">
      <header className="shell-header">
        <div className="shell-header-inner">
          <NavLink to={isAdmin ? '/admin/weeks' : '/my-teams'} className="brand">
            <span className="brand-mark">
              <FootballIcon />
            </span>
            <span className="brand-name">Gridiron Picks</span>
            {isAdmin && <span className="badge badge-outline">Admin</span>}
          </NavLink>

          <nav className="shell-nav" aria-label="Main">
            {links.map((link) => (
              <NavLink key={link.to} to={link.to} className="shell-nav-link">
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="shell-user">
            <span className="shell-user-name" title={user.AppUserEmail}>
              {user.FirstName} {user.LastName}
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="shell-main">
        <Outlet />
      </main>
    </div>
  );
}
