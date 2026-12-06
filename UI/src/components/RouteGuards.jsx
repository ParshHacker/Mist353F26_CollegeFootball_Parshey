import { Navigate, Outlet, useLocation } from 'react-router';
import { homePathFor, useSession } from '../store/session.js';

// Signed-out visitors go to the sign-in page (and come back afterwards)
export function RequireAuth({ children }) {
  const user = useSession((s) => s.user);
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

// Pages for one role only; anyone else goes to their own home page
export function RequireRole({ role }) {
  const user = useSession((s) => s.user);
  if (user?.AppUserRole !== role) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}

// Sign-in and register pages: already signed in means go home
export function PublicOnly() {
  const user = useSession((s) => s.user);
  if (user) return <Navigate to={homePathFor(user)} replace />;
  return <Outlet />;
}

export function HomeRedirect() {
  const user = useSession((s) => s.user);
  return <Navigate to={homePathFor(user)} replace />;
}
