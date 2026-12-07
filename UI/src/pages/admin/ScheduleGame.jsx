import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { getAllTeams, getStadiums, scheduleGame } from '../../api/endpoints.js';
import { formatGameDate, formatGameTime } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import ComboboxField, { teamComboboxItems } from '../../components/ComboboxField.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { ErrorState } from '../../components/States.jsx';
import './Admin.css';

const EMPTY_FORM = { homeTeamId: null, awayTeamId: null, gameDate: '', gameStartTime: '12:00', stadiumId: null };

export default function ScheduleGame() {
  const teams = useAsync(() => getAllTeams(), []);
  const stadiums = useAsync(() => getStadiums(), []);
  const [form, setForm] = useState(EMPTY_FORM);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastScheduled, setLastScheduled] = useState(null);

  const teamById = (id) => teams.data?.find((team) => team.TeamID === id);
  const stadiumById = (id) => stadiums.data?.find((stadium) => stadium.StadiumID === id);
  const homeTeam = teamById(form.homeTeamId);
  const awayTeam = teamById(form.awayTeamId);
  const stadium = stadiumById(form.stadiumId);

  const homeItems = useMemo(() => teamComboboxItems(teams.data ?? []), [teams.data]);
  const awayItems = useMemo(
    () => teamComboboxItems(teams.data ?? [], { excludeTeamId: form.homeTeamId }),
    [teams.data, form.homeTeamId],
  );
  const stadiumItems = useMemo(
    () =>
      (stadiums.data ?? []).map((s) => ({
        value: s.StadiumID,
        label: s.StadiumName,
        description: `${s.StadiumCity}, ${s.StadiumState}`,
      })),
    [stadiums.data],
  );

  // choosing the home team also chooses its home stadium (it can still be changed)
  function setHomeTeam(teamId) {
    setForm((current) => ({
      ...current,
      homeTeamId: teamId,
      awayTeamId: current.awayTeamId === teamId ? null : current.awayTeamId,
      stadiumId: teamId ? teamById(teamId)?.StadiumID ?? current.stadiumId : current.stadiumId,
    }));
  }

  const complete = form.homeTeamId && form.awayTeamId && form.gameDate && form.gameStartTime && form.stadiumId;

  async function handleConfirm() {
    setBusy(true);
    try {
      const result = await scheduleGame(form);
      if (result.GameID > 0) {
        toast.success('Game scheduled', { description: `${awayTeam.UniversityName} at ${homeTeam.UniversityName}` });
        setLastScheduled({ ...form, gameId: result.GameID, home: homeTeam, away: awayTeam, stadium });
        // keep the date and time: admins often add several games for the same day
        setForm((current) => ({ ...EMPTY_FORM, gameDate: current.gameDate, gameStartTime: current.gameStartTime }));
        setConfirmOpen(false);
      } else {
        toast.error("Couldn't schedule the game", {
          description: result.Message ?? 'The database did not accept this game.',
        });
      }
    } catch (error) {
      toast.error("Couldn't schedule the game", { description: error.message });
    } finally {
      setBusy(false);
    }
  }

  if (teams.error || stadiums.error) {
    return (
      <div className="page">
        <div className="card">
          <ErrorState
            error={teams.error ?? stadiums.error}
            onRetry={() => {
              teams.reload();
              stadiums.reload();
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page schedule-page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Schedule a game</h1>
          <p>Add a game to the schedule. Scores are entered later on the Scores page.</p>
        </div>
      </div>

      <form
        className="card card-body stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (complete) setConfirmOpen(true);
        }}
      >
        <div className="form-grid">
          <ComboboxField
            label="Away team"
            placeholder={teams.data ? 'Search a team' : 'Loading teams…'}
            items={awayItems}
            value={form.awayTeamId}
            onChange={(id) => setForm((current) => ({ ...current, awayTeamId: id }))}
            disabled={!teams.data}
          />
          <ComboboxField
            label="Home team"
            placeholder={teams.data ? 'Search a team' : 'Loading teams…'}
            items={homeItems}
            value={form.homeTeamId}
            onChange={setHomeTeam}
            disabled={!teams.data}
          />
          <div className="field">
            <label className="field-label" htmlFor="game-date">
              Date
            </label>
            <input
              id="game-date"
              className="input"
              type="date"
              required
              value={form.gameDate}
              onChange={(event) => setForm((current) => ({ ...current, gameDate: event.target.value }))}
            />
          </div>
          <div className="field">
            <label className="field-label" htmlFor="game-time">
              Kickoff (Eastern time)
            </label>
            <input
              id="game-time"
              className="input"
              type="time"
              required
              value={form.gameStartTime}
              onChange={(event) => setForm((current) => ({ ...current, gameStartTime: event.target.value }))}
            />
          </div>
          <div className="span-2">
            <ComboboxField
              label="Stadium"
              placeholder={stadiums.data ? 'Search a stadium' : 'Loading stadiums…'}
              items={stadiumItems}
              value={form.stadiumId}
              onChange={(id) => setForm((current) => ({ ...current, stadiumId: id }))}
              disabled={!stadiums.data}
            />
          </div>
        </div>
        <div className="form-footer">
          <span className="field-hint">The home team's stadium is filled in for you.</span>
          <button type="submit" className="btn btn-primary" disabled={!complete}>
            Review game
          </button>
        </div>
      </form>

      {lastScheduled && (
        <div className="card card-body last-scheduled">
          <div>
            <span className="eyebrow">Just scheduled</span>
            <p>
              <strong>
                {lastScheduled.away.UniversityName} at {lastScheduled.home.UniversityName}
              </strong>{' '}
              · {formatGameDate(lastScheduled.gameDate)} · {formatGameTime(lastScheduled.gameStartTime)}
            </p>
          </div>
          <div className="toolbar">
            <Link to={`/games/${lastScheduled.gameId}`} className="btn btn-secondary btn-sm">
              View game
            </Link>
            <Link to="/admin/weeks" className="btn btn-ghost btn-sm">
              Add to a week
            </Link>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Schedule this game?"
        confirmLabel="Schedule game"
        onConfirm={handleConfirm}
        busy={busy}
      >
        {complete && (
          <dl className="confirm-facts">
            <div>
              <dt>Matchup</dt>
              <dd>
                {awayTeam?.UniversityName} at {homeTeam?.UniversityName}
              </dd>
            </div>
            <div>
              <dt>When</dt>
              <dd>
                {formatGameDate(form.gameDate)} · {formatGameTime(form.gameStartTime)}
              </dd>
            </div>
            <div>
              <dt>Where</dt>
              <dd>
                {stadium?.StadiumName}, {stadium?.StadiumCity}, {stadium?.StadiumState}
              </dd>
            </div>
          </dl>
        )}
      </ConfirmDialog>
    </div>
  );
}
