import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router';
import AppShell from './components/AppShell.jsx';
import { HomeRedirect, PublicOnly, RequireAuth, RequireRole } from './components/RouteGuards.jsx';
import { EmptyState } from './components/States.jsx';
import Login from './pages/auth/Login.jsx';
import Register from './pages/auth/Register.jsx';
import MyTeams from './pages/fan/MyTeams.jsx';
import ThisWeek from './pages/fan/ThisWeek.jsx';
import Results from './pages/fan/Results.jsx';
import Teams from './pages/shared/Teams.jsx';
import TeamDetail from './pages/shared/TeamDetail.jsx';
import GameDetail from './pages/shared/GameDetail.jsx';
import Leaderboard from './pages/shared/Leaderboard.jsx';

// Admin pages load on demand, so fans never download them
const Weeks = lazy(() => import('./pages/admin/Weeks.jsx'));
const ScheduleGame = lazy(() => import('./pages/admin/ScheduleGame.jsx'));
const Scores = lazy(() => import('./pages/admin/Scores.jsx'));
const Predictions = lazy(() => import('./pages/admin/Predictions.jsx'));

export default function App() {
  return (
    <Routes>
      {/* Signed out */}
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Signed in (both roles) */}
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<HomeRedirect />} />
        <Route path="teams" element={<Teams />} />
        <Route path="teams/:teamId" element={<TeamDetail />} />
        <Route path="games/:gameId" element={<GameDetail />} />
        <Route path="results" element={<Results />} />
        <Route path="leaderboard" element={<Leaderboard />} />

        {/* Fans (game predictors) */}
        <Route element={<RequireRole role="User" />}>
          <Route path="my-teams" element={<MyTeams />} />
          <Route path="week" element={<ThisWeek />} />
        </Route>

        {/* App admin */}
        <Route path="admin" element={<RequireRole role="Admin" />}>
          <Route index element={<HomeRedirect />} />
          <Route path="weeks" element={<AdminPage page={<Weeks />} />} />
          <Route path="schedule" element={<AdminPage page={<ScheduleGame />} />} />
          <Route path="scores" element={<AdminPage page={<Scores />} />} />
          <Route path="predictions" element={<AdminPage page={<Predictions />} />} />
        </Route>

        <Route
          path="*"
          element={
            <EmptyState
              title="Page not found"
              action={
                <Link to="/" className="btn btn-secondary btn-sm">
                  Go home
                </Link>
              }
            >
              There's nothing at this address.
            </EmptyState>
          }
        />
      </Route>
    </Routes>
  );
}

// Shown for the moment an admin page's code is loading
function AdminPage({ page }) {
  return <Suspense fallback={<div className="page" aria-busy="true" />}>{page}</Suspense>;
}
