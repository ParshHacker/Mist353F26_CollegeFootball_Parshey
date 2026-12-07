import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getTeamSchedule } from '../../api/endpoints.js';
import { seasonOf } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { useFavorites } from '../../lib/useFavorites.js';
import GameRow from '../../components/GameRow.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import { EmptyState, ErrorState, SkeletonRows } from '../../components/States.jsx';

// Final scores for the teams the user follows, newest first
export default function Results() {
  const { favorites } = useFavorites();
  const favoriteTeams = favorites.data ?? [];
  const favoriteKey = favoriteTeams.map((team) => team.TeamID).sort((a, b) => a - b);

  const schedules = useAsync(
    () =>
      Promise.all(
        favoriteTeams.map((team) =>
          getTeamSchedule(team.TeamID).then((games) => ({ team, games })),
        ),
      ),
    [favoriteKey],
  );

  const [teamFilter, setTeamFilter] = useState('all');
  const [seasonChoice, setSeasonChoice] = useState(null);

  // one row per final game; a game between two followed teams appears once
  const allResults = useMemo(() => {
    const seen = new Set();
    const rows = [];
    for (const { team, games } of schedules.data ?? []) {
      for (const game of games) {
        if (game.TeamScore === null || game.OpponentScore === null || seen.has(game.GameID)) continue;
        seen.add(game.GameID);
        rows.push({ team, game });
      }
    }
    return rows.sort((a, b) =>
      (b.game.GameDate + b.game.GameTime).localeCompare(a.game.GameDate + a.game.GameTime),
    );
  }, [schedules.data]);

  const seasons = [...new Set(allResults.map((row) => seasonOf(row.game.GameDate)))].sort((a, b) => b - a);
  const season = seasonChoice ?? seasons[0];
  const shown = allResults.filter(
    (row) =>
      seasonOf(row.game.GameDate) === season &&
      (teamFilter === 'all' || row.team.TeamID === teamFilter),
  );

  const loading = favorites.loading || (!schedules.data && !schedules.error);

  let content;
  if (favorites.error || schedules.error) {
    const error = favorites.error ?? schedules.error;
    content = <ErrorState error={error} onRetry={favorites.error ? favorites.reload : schedules.reload} />;
  } else if (loading) {
    content = <SkeletonRows count={6} height={60} />;
  } else if (favoriteTeams.length === 0) {
    content = (
      <EmptyState
        title="Follow a team to see results"
        action={
          <Link to="/teams" className="btn btn-primary btn-sm">
            Browse teams
          </Link>
        }
      >
        Star teams on the Teams page and their final scores collect here.
      </EmptyState>
    );
  } else if (shown.length === 0) {
    content = <EmptyState title="No final scores yet">Results show up here once games are final.</EmptyState>;
  } else {
    content = (
      <ul className="card-list">
        {shown.map(({ team, game }) => (
          <li key={game.GameID}>
            <GameRow game={game} teamLabel={favoriteTeams.length > 1 ? team.UniversityName : undefined} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Results</h1>
          <p>Final scores for the teams you follow. Open a game for the full result.</p>
        </div>
        {seasons.length > 1 && (
          <SegmentedControl
            label="Season"
            size="sm"
            value={season}
            onChange={setSeasonChoice}
            options={seasons.map((year) => ({ value: year, label: String(year) }))}
          />
        )}
      </div>

      {favoriteTeams.length > 1 && (
        <div className="chips" role="group" aria-label="Show results for">
          <button
            type="button"
            className="chip"
            aria-pressed={teamFilter === 'all'}
            onClick={() => setTeamFilter('all')}
          >
            All teams
          </button>
          {favoriteTeams.map((team) => (
            <button
              key={team.TeamID}
              type="button"
              className="chip"
              aria-pressed={teamFilter === team.TeamID}
              onClick={() => setTeamFilter(team.TeamID)}
            >
              {team.UniversityName}
            </button>
          ))}
        </div>
      )}

      <div className="card">{content}</div>
    </div>
  );
}
