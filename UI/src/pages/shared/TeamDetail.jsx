import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { Tabs } from '@base-ui/react/tabs';
import { getGameResults, getTeamRoster, getTeamSchedule } from '../../api/endpoints.js';
import { seasonOf } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { useFavorites } from '../../lib/useFavorites.js';
import GameRow, { ResultRow } from '../../components/GameRow.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import StarButton from '../../components/StarButton.jsx';
import { EmptyState, ErrorState, Skeleton, SkeletonRows } from '../../components/States.jsx';
import { ArrowLeftIcon } from '../../components/Icons.jsx';
import './TeamDetail.css';

const POSITION_NAMES = {
  QB: 'Quarterback',
  RB: 'Running back',
  WR: 'Wide receiver',
  TE: 'Tight end',
  OL: 'Offensive line',
  DL: 'Defensive line',
  LB: 'Linebacker',
  CB: 'Cornerback',
  S: 'Safety',
  K: 'Kicker',
  P: 'Punter',
};

export default function TeamDetail() {
  const teamId = Number(useParams().teamId);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') ?? 'schedule';
  const [homeAway, setHomeAway] = useState('All');
  const { favoriteIds, toggle } = useFavorites();

  const schedule = useAsync(() => getTeamSchedule(teamId), [teamId]);
  // played games with the winner and margin (the Results tab)
  const gameResults = useAsync(() => getGameResults(teamId), [teamId]);

  // seasons this team has games in, newest first
  const seasons = useMemo(
    () => [...new Set((schedule.data ?? []).map((game) => seasonOf(game.GameDate)))].sort((a, b) => b - a),
    [schedule.data],
  );
  // no season in the URL = the latest one (the roster API also defaults to its latest season,
  // so the roster can load at the same time as the schedule)
  const seasonParam = Number(searchParams.get('season')) || undefined;
  const season = seasonParam ?? seasons[0];
  const roster = useAsync(() => getTeamRoster(teamId, seasonParam), [teamId, seasonParam]);

  const seasonGames = (schedule.data ?? []).filter((game) => seasonOf(game.GameDate) === season);
  const shownGames = seasonGames.filter((game) => homeAway === 'All' || game.HomeAway === homeAway);
  const played = seasonGames.filter((game) => game.TeamScore !== null && game.OpponentScore !== null);
  const seasonResults = (gameResults.data ?? []).filter((game) => seasonOf(game.GameDate) === season);

  const setParam = (key, value) =>
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set(key, value);
        return next;
      },
      { replace: true },
    );

  const team = roster.data;
  // The record is counted from the season's final scores, so it always agrees with the
  // results listed below and changes as soon as the admin enters a score.
  const record = played.length > 0 ? formatRecord(played) : null;

  return (
    <div className="page">
      <Link to="/teams" className="back-link">
        <ArrowLeftIcon /> All teams
      </Link>

      <div className="page-header">
        <div className="page-header-text team-heading">
          {roster.error ? (
            <h1>Team</h1>
          ) : team ? (
            <>
              <div className="team-title">
                <h1>{team.UniversityName}</h1>
                <StarButton
                  active={favoriteIds.has(team.TeamID)}
                  teamName={team.UniversityName}
                  onToggle={() => toggle(team)}
                />
              </div>
              <p>
                {team.TeamName} · {team.ConferenceName}
                {record && (
                  <>
                    {' '}
                    · <span className="num">{record}</span> in {season}
                  </>
                )}
              </p>
            </>
          ) : (
            <>
              <Skeleton width={220} height={28} />
              <Skeleton width={180} height={14} style={{ marginTop: 6 }} />
            </>
          )}
        </div>
        {seasons.length > 1 && (
          <SegmentedControl
            label="Season"
            size="sm"
            value={season}
            onChange={(value) => setParam('season', value)}
            options={seasons.map((year) => ({ value: year, label: String(year) }))}
          />
        )}
      </div>

      <Tabs.Root value={tab} onValueChange={(value) => setParam('tab', value)} className="team-tabs">
        <Tabs.List className="tabs-list" aria-label="Team details">
          <Tabs.Tab value="schedule" className="tabs-tab">
            Schedule
          </Tabs.Tab>
          <Tabs.Tab value="roster" className="tabs-tab">
            Roster
          </Tabs.Tab>
          <Tabs.Tab value="results" className="tabs-tab">
            Results
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="schedule" className="tabs-panel">
          <div className="toolbar">
            <SegmentedControl
              label="Home or away"
              size="sm"
              value={homeAway}
              onChange={setHomeAway}
              options={[
                { value: 'All', label: 'All games' },
                { value: 'Home', label: 'Home' },
                { value: 'Away', label: 'Away' },
              ]}
            />
          </div>
          <div className="card">
            {schedule.error ? (
              <ErrorState error={schedule.error} onRetry={schedule.reload} />
            ) : !schedule.data ? (
              <SkeletonRows count={6} height={60} />
            ) : shownGames.length === 0 ? (
              <EmptyState title="No games">No {homeAway === 'All' ? '' : `${homeAway.toLowerCase()} `}games this season.</EmptyState>
            ) : (
              <ul className="card-list">
                {shownGames.map((game) => (
                  <li key={game.GameID}>
                    <GameRow game={game} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Tabs.Panel>

        <Tabs.Panel value="roster" className="tabs-panel">
          <RosterPanel roster={roster} season={season} />
        </Tabs.Panel>

        <Tabs.Panel value="results" className="tabs-panel">
          <div className="card">
            {gameResults.error ? (
              <ErrorState error={gameResults.error} onRetry={gameResults.reload} />
            ) : !gameResults.data ? (
              <SkeletonRows count={6} height={60} />
            ) : seasonResults.length === 0 ? (
              <EmptyState title="No results yet">Scores appear here once games are final.</EmptyState>
            ) : (
              <ul className="card-list">
                {seasonResults.map((game) => (
                  <li key={game.GameID}>
                    <ResultRow game={game} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Tabs.Panel>
      </Tabs.Root>
    </div>
  );
}

// "7–3", or "7–3–1" when there was a tie
function formatRecord(games) {
  let wins = 0;
  let losses = 0;
  let ties = 0;
  for (const game of games) {
    if (game.TeamScore > game.OpponentScore) wins += 1;
    else if (game.TeamScore < game.OpponentScore) losses += 1;
    else ties += 1;
  }
  return `${wins}–${losses}${ties ? `–${ties}` : ''}`;
}

function RosterPanel({ roster, season }) {
  if (roster.error) {
    return (
      <div className="card">
        <ErrorState error={roster.error} onRetry={roster.reload} />
      </div>
    );
  }
  if (!roster.data) {
    return (
      <ul className="roster-grid" aria-busy="true">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className="card roster-card">
            <Skeleton width={36} height={22} />
            <Skeleton width="70%" height={14} />
          </li>
        ))}
      </ul>
    );
  }
  const { Players: players, CoachName: coach } = roster.data;
  if (players.length === 0) {
    return (
      <div className="card">
        <EmptyState title="No roster">There's no roster for {season ?? 'this season'}.</EmptyState>
      </div>
    );
  }
  return (
    <div className="stack">
      <p className="subtle">
        {coach ? (
          <>
            Head coach: <strong>{coach}</strong> ·{' '}
          </>
        ) : null}
        Statistical leader at each position, {roster.data.RosterYear} season.
      </p>
      <ul className="roster-grid">
        {players.map((player) => (
          <li key={player.PlayerID} className="card roster-card">
            <span className="roster-position" title={POSITION_NAMES[player.PositionName]}>
              {player.PositionName}
            </span>
            <span className="roster-player">
              <span className="roster-name">{player.PlayerName}</span>
              <span className="roster-role">{POSITION_NAMES[player.PositionName] ?? player.PositionName}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
