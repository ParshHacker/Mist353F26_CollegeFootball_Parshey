import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import {
  assignGameToWeek,
  createWeeklyGamesOfInterest,
  getAllTeams,
  getTeamGames,
  getWeeklyGamesOfInterest,
  getWeeks,
} from '../../api/endpoints.js';
import {
  addDays,
  formatGameDate,
  formatGameTime,
  formatWeekLabel,
  formatWeekRange,
  isFinal,
  todayISO,
} from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import ComboboxField, { teamComboboxItems } from '../../components/ComboboxField.jsx';
import { EmptyState, ErrorState, Skeleton, SkeletonRows } from '../../components/States.jsx';
import { PlusIcon } from '../../components/Icons.jsx';
import './Admin.css';

const GAMES_PER_WEEK = 5;

// The week to open by default: the week happening now, else the next one, else the latest
function defaultWeek(weeks) {
  const today = todayISO();
  const current = weeks.find((w) => w.WeekStartDate <= today && today <= w.WeekEndDate);
  return (current ?? weeks.find((w) => w.WeekStartDate > today) ?? weeks.at(-1))?.WeekStartDate ?? null;
}

export default function Weeks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const weeks = useAsync(() => getWeeks(), []);
  const weekList = weeks.data ?? [];
  const selectedDate = searchParams.get('week') ?? defaultWeek(weekList);
  const selectedWeek = weekList.find((w) => w.WeekStartDate === selectedDate) ?? null;

  const weekGames = useAsync(
    () => (selectedDate ? getWeeklyGamesOfInterest(selectedDate) : Promise.resolve(null)),
    [selectedDate],
  );

  const selectWeek = (date) => setSearchParams({ week: date });

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Weeks</h1>
          <p>
            Create a week, then choose up to {GAMES_PER_WEEK} games of interest for fans to predict.
          </p>
        </div>
      </div>

      <div className="weeks-layout">
        <aside className="stack">
          <NewWeekForm
            weeks={weekList}
            onCreated={(date) => {
              weeks.reload();
              selectWeek(date);
            }}
          />
          <div className="card">
            {weeks.error ? (
              <ErrorState error={weeks.error} onRetry={weeks.reload} />
            ) : !weeks.data ? (
              <SkeletonRows count={3} height={58} />
            ) : weekList.length === 0 ? (
              <EmptyState title="No weeks yet">Create the first week above.</EmptyState>
            ) : (
              <ul className="card-list week-list">
                {[...weekList].reverse().map((week) => (
                  <li key={week.WeeklyGamesOfInterestID}>
                    <button
                      type="button"
                      className="week-list-item"
                      aria-current={week.WeekStartDate === selectedDate || undefined}
                      onClick={() => selectWeek(week.WeekStartDate)}
                    >
                      <span className="week-list-text">
                        <span className="week-list-title">{formatWeekLabel(week.WeekStartDate)}</span>
                        <span className="week-list-range num">{formatWeekRange(week.WeekStartDate)}</span>
                      </span>
                      <span
                        className={week.NumberOfGames >= GAMES_PER_WEEK ? 'badge badge-accent num' : 'badge num'}
                      >
                        {week.NumberOfGames}/{GAMES_PER_WEEK}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <section className="stack">
          {selectedWeek ? (
            <WeekPanel
              week={selectedWeek}
              weekGames={weekGames}
              onChanged={() => {
                weekGames.reload();
                weeks.reload();
              }}
            />
          ) : weeks.data ? (
            <div className="card">
              <EmptyState title="Pick a week">Choose a week on the left, or create one.</EmptyState>
            </div>
          ) : (
            <div className="card card-body">
              <Skeleton width={200} height={20} />
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function NewWeekForm({ weeks, onCreated }) {
  // suggest the day after the latest week ends
  const suggested = weeks.length ? addDays(weeks.at(-1).WeekStartDate, 7) : todayISO();
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);
  const value = date || suggested;

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    try {
      await createWeeklyGamesOfInterest(value);
      toast.success(`${formatWeekLabel(value)} created`, { description: 'Now add its games of interest.' });
      setDate('');
      onCreated(value);
    } catch (error) {
      toast.error("Couldn't create the week", { description: error.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card card-body stack" onSubmit={handleSubmit}>
      <div className="field">
        <label className="field-label" htmlFor="week-start">
          New week starts on
        </label>
        <input
          id="week-start"
          className="input"
          type="date"
          required
          value={value}
          onChange={(event) => setDate(event.target.value)}
        />
        <span className="field-hint">A week covers 7 days: {formatWeekRange(value)}.</span>
      </div>
      <button type="submit" className="btn btn-secondary" disabled={busy}>
        <PlusIcon /> Create week
      </button>
    </form>
  );
}

function WeekPanel({ week, weekGames, onChanged }) {
  const games = weekGames.data?.Games ?? [];
  const full = games.length >= GAMES_PER_WEEK;

  return (
    <>
      <div className="card">
        <div className="card-body week-panel-header">
          <div>
            <h2>{formatWeekLabel(week.WeekStartDate)}</h2>
            <p className="muted num">{formatWeekRange(week.WeekStartDate)}</p>
          </div>
          <div className="slots">
            <span className="num">
              <strong>{weekGames.data ? games.length : week.NumberOfGames}</strong> / {GAMES_PER_WEEK} games
            </span>
            <span className="slot-bar" aria-hidden="true">
              {Array.from({ length: GAMES_PER_WEEK }, (_, index) => (
                <span key={index} data-filled={index < (weekGames.data ? games.length : week.NumberOfGames) || undefined} />
              ))}
            </span>
          </div>
        </div>
        {weekGames.error ? (
          <ErrorState error={weekGames.error} onRetry={weekGames.reload} />
        ) : !weekGames.data ? (
          <SkeletonRows count={Math.max(week.NumberOfGames, 1)} height={60} />
        ) : games.length === 0 ? (
          <EmptyState title="No games yet">Find a team below and add its game for this week.</EmptyState>
        ) : (
          <ul className="card-list card-list-bordered">
            {games.map((game) => (
              <li key={game.GameID}>
                <Link to={`/games/${game.GameID}`} className="link-row interest-row">
                  <span className="interest-when">
                    <span className="interest-day">{formatGameDate(game.GameDate)}</span>
                    <span className="muted">{formatGameTime(game.GameTime)}</span>
                  </span>
                  <span className="interest-matchup">
                    {game.AwayUniversity} <span className="muted">at</span> {game.HomeUniversity}
                  </span>
                  {isFinal(game.HomeScore, game.AwayScore) ? (
                    <span className="badge num">
                      Final {game.AwayScore}–{game.HomeScore}
                    </span>
                  ) : (
                    <span className="badge badge-outline">Scheduled</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <AddGames week={week} full={full} onAdded={onChanged} />
    </>
  );
}

function AddGames({ week, full, onAdded }) {
  const teams = useAsync(() => getAllTeams(), []);
  const [teamId, setTeamId] = useState(null);
  const [addingId, setAddingId] = useState(null);
  const schedule = useAsync(
    () => (teamId ? getTeamGames(teamId) : Promise.resolve(null)),
    [teamId],
  );

  const teamItems = useMemo(() => teamComboboxItems(teams.data ?? []), [teams.data]);
  const team = teams.data?.find((t) => t.TeamID === teamId);
  const weekEnd = addDays(week.WeekStartDate, 6);
  const gamesThatWeek = (schedule.data ?? []).filter(
    (game) => game.GameDate >= week.WeekStartDate && game.GameDate <= weekEnd,
  );

  async function handleAdd(game) {
    setAddingId(game.GameID);
    try {
      await assignGameToWeek(week.WeeklyGamesOfInterestID, game.GameID);
      toast.success('Game added', {
        description: `${team.UniversityName} ${game.HomeAway === 'Home' ? 'vs' : 'at'} ${game.OpponentUniversity}`,
      });
      schedule.reload();
      onAdded();
    } catch (error) {
      toast.error("Couldn't add the game", { description: error.message });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div className="card">
      <div className="card-body stack">
        <div className="section-title" style={{ marginBottom: 0 }}>
          <h2>Add a game</h2>
          {full && <span className="badge badge-accent">Week is full</span>}
        </div>
        <ComboboxField
          label="Team"
          placeholder={teams.data ? 'Search a team' : 'Loading teams…'}
          items={teamItems}
          value={teamId}
          onChange={setTeamId}
          disabled={!teams.data}
        />
      </div>
      {teamId &&
        (schedule.error ? (
          <ErrorState error={schedule.error} onRetry={schedule.reload} />
        ) : !schedule.data ? (
          <SkeletonRows count={1} height={60} />
        ) : gamesThatWeek.length === 0 ? (
          <EmptyState title="No game that week">
            {team?.UniversityName} doesn't play between {formatWeekRange(week.WeekStartDate)}.
          </EmptyState>
        ) : (
          <ul className="card-list card-list-bordered">
            {gamesThatWeek.map((game) => {
              const inThisWeek = game.WeeklyGamesOfInterestID === week.WeeklyGamesOfInterestID;
              const inOtherWeek = game.WeeklyGamesOfInterestID && !inThisWeek;
              return (
                <li key={game.GameID} className="link-row interest-row">
                  <span className="interest-when">
                    <span className="interest-day">{formatGameDate(game.GameDate)}</span>
                    <span className="muted">{formatGameTime(game.GameTime)}</span>
                  </span>
                  <span className="interest-matchup">
                    {team?.UniversityName}{' '}
                    <span className="muted">{game.HomeAway === 'Home' ? 'vs' : 'at'}</span>{' '}
                    {game.OpponentUniversity}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm interest-add"
                    disabled={inThisWeek || inOtherWeek || full || addingId !== null}
                    onClick={() => handleAdd(game)}
                  >
                    {inThisWeek ? 'Added' : inOtherWeek ? 'In another week' : addingId === game.GameID ? 'Adding…' : 'Add'}
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
    </div>
  );
}
