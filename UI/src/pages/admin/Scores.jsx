import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  getAllTeams,
  getTeamSchedule,
  getWeeklyGamesOfInterest,
  getWeeks,
  updateGameScores,
} from '../../api/endpoints.js';
import { formatGameDate, formatGameTime, isFinal, seasonOf, todayISO } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import ComboboxField, { teamComboboxItems } from '../../components/ComboboxField.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import WeekStepper from '../../components/WeekStepper.jsx';
import { EmptyState, ErrorState, SkeletonRows } from '../../components/States.jsx';
import './Admin.css';

export default function Scores() {
  const [searchParams, setSearchParams] = useSearchParams();
  const mode = searchParams.get('mode') ?? 'interest';

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Scores</h1>
          <p>
            Enter final scores. The winner is set automatically, and predictions for games of interest
            are scored right away.
          </p>
        </div>
        <SegmentedControl
          label="Find games by"
          size="sm"
          value={mode}
          onChange={(value) => setSearchParams({ mode: value }, { replace: true })}
          options={[
            { value: 'interest', label: 'Games of interest' },
            { value: 'team', label: 'By team' },
          ]}
        />
      </div>
      {mode === 'team' ? <ScoresByTeam /> : <ScoresByWeek />}
    </div>
  );
}

function ScoresByWeek() {
  const [week, setWeek] = useState(null); // null = current week
  const weeks = useAsync(() => getWeeks(), []);
  const weekGames = useAsync(() => getWeeklyGamesOfInterest(week), [week]);
  const weekDates = (weeks.data ?? []).map((w) => w.WeekStartDate);
  const shownWeek = weekGames.data?.WeekStartDate ?? week;

  const games = (weekGames.data?.Games ?? []).map((game) => ({
    GameID: game.GameID,
    GameDate: game.GameDate,
    GameTime: game.GameTime,
    AwayName: game.AwayUniversity,
    HomeName: game.HomeUniversity,
    AwayScore: game.AwayScore,
    HomeScore: game.HomeScore,
  }));

  return (
    <>
      {(weeks.data ? weekDates.length > 0 : !weeks.error) && (
        <div className="toolbar">
          <WeekStepper weeks={weekDates} value={shownWeek} onChange={setWeek} />
        </div>
      )}
      <div className="card">
        {weekGames.error ? (
          <ErrorState error={weekGames.error} onRetry={weekGames.reload} />
        ) : !weekGames.data ? (
          <SkeletonRows count={5} height={68} />
        ) : !weekGames.data.WeeklyGamesOfInterestID ? (
          <EmptyState title="No weeks yet">Create a week of games of interest on the Weeks page.</EmptyState>
        ) : games.length === 0 ? (
          <EmptyState title="No games this week">Add games of interest on the Weeks page.</EmptyState>
        ) : (
          <ScoreList games={games} />
        )}
      </div>
    </>
  );
}

function ScoresByTeam() {
  const teams = useAsync(() => getAllTeams(), []);
  const [teamId, setTeamId] = useState(null);
  const [seasonChoice, setSeasonChoice] = useState(null);
  const schedule = useAsync(() => (teamId ? getTeamSchedule(teamId) : Promise.resolve(null)), [teamId]);
  const teamItems = useMemo(() => teamComboboxItems(teams.data ?? []), [teams.data]);
  const team = teams.data?.find((t) => t.TeamID === teamId);

  const seasons = [...new Set((schedule.data ?? []).map((g) => seasonOf(g.GameDate)))].sort((a, b) => b - a);
  const season = seasons.includes(seasonChoice) ? seasonChoice : seasons[0];

  // the schedule is from the chosen team's side; turn it back into away team / home team
  const games = (schedule.data ?? [])
    .filter((game) => seasonOf(game.GameDate) === season)
    .map((game) => {
      const home = game.HomeAway === 'Home';
      return {
        GameID: game.GameID,
        GameDate: game.GameDate,
        GameTime: game.GameTime,
        AwayName: home ? game.OpponentUniversity : team?.UniversityName,
        HomeName: home ? team?.UniversityName : game.OpponentUniversity,
        AwayScore: home ? game.OpponentScore : game.TeamScore,
        HomeScore: home ? game.TeamScore : game.OpponentScore,
      };
    });

  return (
    <>
      <div className="toolbar scores-team-toolbar">
        <div className="scores-team-picker">
          <ComboboxField
            label="Team"
            hideLabel
            placeholder={teams.data ? 'Search a team' : 'Loading teams…'}
            items={teamItems}
            value={teamId}
            onChange={(id) => {
              setTeamId(id);
              setSeasonChoice(null);
            }}
            disabled={!teams.data}
          />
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
      <div className="card">
        {!teamId ? (
          <EmptyState title="Choose a team">Pick a team to see its games for the season.</EmptyState>
        ) : schedule.error ? (
          <ErrorState error={schedule.error} onRetry={schedule.reload} />
        ) : !schedule.data ? (
          <SkeletonRows count={6} height={68} />
        ) : games.length === 0 ? (
          <EmptyState title="No games">This team has no games scheduled.</EmptyState>
        ) : (
          <ScoreList games={games} />
        )}
      </div>
    </>
  );
}

function ScoreList({ games }) {
  return (
    <ul className="card-list">
      {games.map((game) => (
        <li key={game.GameID}>
          <ScoreRow game={game} />
        </li>
      ))}
    </ul>
  );
}

function ScoreRow({ game }) {
  const [saved, setSaved] = useState({ away: game.AwayScore, home: game.HomeScore });
  const [away, setAway] = useState(game.AwayScore ?? '');
  const [home, setHome] = useState(game.HomeScore ?? '');
  const [busy, setBusy] = useState(false);

  const final = isFinal(saved.home, saved.away);
  const needsScore = !final && game.GameDate < todayISO();
  const filled = away !== '' && home !== '';
  const changed = Number(away) !== saved.away || Number(home) !== saved.home;

  async function handleSave(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await updateGameScores({ gameId: game.GameID, homeTeamScore: Number(home), awayTeamScore: Number(away) });
      setSaved({ away: Number(away), home: Number(home) });
      const winner =
        Number(home) === Number(away)
          ? 'Tie game'
          : Number(home) > Number(away)
            ? `${game.HomeName} wins`
            : `${game.AwayName} wins`;
      toast.success('Score saved', {
        description: `${game.AwayName} ${away}, ${game.HomeName} ${home} · ${winner}`,
      });
    } catch (error) {
      toast.error("Couldn't save the score", { description: error.message });
    } finally {
      setBusy(false);
    }
  }

  const scoreInput = (label, value, onChange) => (
    <input
      className="input score-input num"
      type="number"
      inputMode="numeric"
      min={0}
      max={200}
      aria-label={label}
      value={value}
      onChange={(event) => {
        const text = event.target.value;
        onChange(text === '' ? '' : Math.max(0, Math.trunc(Number(text))));
      }}
    />
  );

  return (
    <form className="score-row" onSubmit={handleSave}>
      <span className="interest-when">
        <span className="interest-day">{formatGameDate(game.GameDate)}</span>
        <span className="muted">{formatGameTime(game.GameTime)}</span>
      </span>
      <span className="score-team score-team-away">
        <span className="score-name">{game.AwayName}</span>
        {scoreInput(`${game.AwayName} score`, away, setAway)}
      </span>
      <span className="score-at muted" aria-hidden="true">
        @
      </span>
      <span className="score-team">
        {scoreInput(`${game.HomeName} score`, home, setHome)}
        <span className="score-name">{game.HomeName}</span>
      </span>
      <span className="score-status">
        {final && !changed ? (
          <span className="badge">Final</span>
        ) : needsScore && !changed ? (
          <span className="badge badge-outline">Needs score</span>
        ) : null}
      </span>
      <button type="submit" className="btn btn-secondary btn-sm" disabled={!filled || !changed || busy}>
        {busy ? 'Saving…' : 'Save'}
      </button>
    </form>
  );
}
