import { Link } from 'react-router';
import { useFavorites } from '../../lib/useFavorites.js';
import { useSession } from '../../store/session.js';
import StarButton from '../../components/StarButton.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/States.jsx';
import '../shared/Teams.css';
import './MyTeams.css';

// Home page for fans: the teams they follow, each with a link to its schedule and its results
export default function MyTeams() {
  const firstName = useSession((s) => s.user.FirstName);
  const { favorites, favoriteIds, toggle } = useFavorites();
  const teams = favorites.data ?? [];

  let content;
  if (favorites.error && !favorites.data) {
    content = (
      <div className="card">
        <ErrorState error={favorites.error} onRetry={favorites.reload} />
      </div>
    );
  } else if (!favorites.data) {
    content = (
      <ul className="my-team-grid" aria-busy="true">
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index} className="card my-team-card">
            <Skeleton width="55%" height={16} />
            <Skeleton width="40%" height={12} />
            <Skeleton height={32} style={{ marginTop: 8 }} />
          </li>
        ))}
      </ul>
    );
  } else if (teams.length === 0) {
    content = (
      <div className="card">
        <EmptyState
          title="You aren't following any teams yet"
          action={
            <Link to="/teams" className="btn btn-primary btn-sm">
              Browse teams
            </Link>
          }
        >
          Star a team on the Teams page and it shows up here with its schedule and results.
        </EmptyState>
      </div>
    );
  } else {
    content = (
      <ul className="my-team-grid">
        {teams.map((team) => (
          <li key={team.TeamID} className="card my-team-card">
            <div className="my-team-heading">
              <Link to={`/teams/${team.TeamID}`} className="my-team-name">
                <span className="team-tile-name">{team.UniversityName}</span>
                <span className="team-tile-mascot">
                  {team.TeamName} · {team.ConferenceName}
                </span>
              </Link>
              <StarButton
                active={favoriteIds.has(team.TeamID)}
                teamName={team.UniversityName}
                onToggle={() => toggle(team)}
              />
            </div>
            <div className="my-team-links">
              <Link
                to={`/teams/${team.TeamID}?tab=schedule`}
                className="btn btn-secondary btn-sm"
                aria-label={`${team.UniversityName} game schedule`}
              >
                Game schedule
              </Link>
              <Link
                to={`/teams/${team.TeamID}?tab=results`}
                className="btn btn-secondary btn-sm"
                aria-label={`${team.UniversityName} game results`}
              >
                Game results
              </Link>
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>My Teams</h1>
          <p>
            {firstName ? `Welcome back, ${firstName}. ` : ''}The teams you follow, with each one's schedule and
            results.
          </p>
        </div>
        <Link to="/teams" className="btn btn-secondary btn-sm">
          Add or remove teams
        </Link>
      </div>
      {content}
    </div>
  );
}
