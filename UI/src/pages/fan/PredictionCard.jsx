import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { makePrediction } from '../../api/endpoints.js';
import { formatGameDate, formatGameTime, isFinal, stadiumLine } from '../../lib/format.js';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import NumberStepper from '../../components/NumberStepper.jsx';
import { CheckIcon, LockIcon, XIcon } from '../../components/Icons.jsx';

const DEFAULT_MARGIN = 7;
const MAX_MARGIN = 99;

// One game of interest: pick the winner and the margin, or see how the pick turned out.
export default function PredictionCard({ game, appUserId, onSaved, onStale }) {
  const savedWinner = game.PredictedWinnerTeamID ?? null;
  const savedMargin = game.PredictedMargin ?? null;
  const [winner, setWinner] = useState(savedWinner);
  const [margin, setMargin] = useState(savedMargin ?? DEFAULT_MARGIN);
  const [saving, setSaving] = useState(false);

  const final = isFinal(game.HomeScore, game.AwayScore);
  const locked = game.IsLocked || final;
  const dirty = winner !== savedWinner || Number(margin) !== savedMargin;
  const marginValid = margin !== '' && Number(margin) >= 1;
  const canSave = !locked && winner !== null && marginValid && dirty && !saving;

  const teamName = (teamId) =>
    teamId === game.HomeTeamID ? game.HomeUniversity : teamId === game.AwayTeamID ? game.AwayUniversity : '';

  async function handleSave() {
    setSaving(true);
    try {
      const prediction = await makePrediction({
        appUserId,
        gameId: game.GameID,
        predictedWinnerTeamId: winner,
        predictedMargin: Number(margin),
      });
      onSaved(game.GameID, prediction);
      toast.success(savedWinner ? 'Pick updated' : 'Pick saved', {
        description: `${teamName(winner)} by ${prediction.PredictedMargin}`,
      });
    } catch (error) {
      toast.error("Couldn't save your pick", { description: error.message });
      if (error.status === 400) onStale(); // e.g. the game kicked off meanwhile: refresh the week
    } finally {
      setSaving(false);
    }
  }

  // Which of the three button labels shows. All three share one grid cell, so the button
  // never changes width when the label swaps.
  const buttonState = dirty || !savedWinner ? (savedWinner ? 'update' : 'save') : 'saved';

  return (
    <article className="card prediction-card" data-locked={locked || undefined}>
      <header className="prediction-meta">
        <div className="prediction-when">
          <span className="prediction-date">
            {formatGameDate(game.GameDate)} · {formatGameTime(game.GameTime)}
          </span>
          <span className="prediction-venue">{stadiumLine(game)}</span>
        </div>
        <StatusBadge final={final} locked={locked} picked={Boolean(savedWinner)} />
      </header>

      {final ? (
        <FinalResult game={game} teamName={teamName} />
      ) : locked ? (
        <LockedPick game={game} teamName={teamName} />
      ) : (
        <>
          <SegmentedControl
            label={`Winner of ${game.AwayUniversity} at ${game.HomeUniversity}`}
            size="lg"
            animate
            value={winner}
            onChange={setWinner}
            options={[
              { value: game.AwayTeamID, label: game.AwayUniversity, caption: `${game.AwayTeam} · Away` },
              { value: game.HomeTeamID, label: game.HomeUniversity, caption: `${game.HomeTeam} · Home` },
            ]}
          />
          <div className="prediction-actions">
            <div className="prediction-margin">
              <span className="subtle">Wins by</span>
              <NumberStepper
                label="winning margin in points"
                value={margin}
                onChange={setMargin}
                min={1}
                max={MAX_MARGIN}
              />
              <span className="subtle">pts</span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              data-saved={buttonState === 'saved' || undefined}
              disabled={!canSave}
              onClick={handleSave}
            >
              <span className="swap-label">
                <span data-hidden={buttonState !== 'save'} aria-hidden={buttonState !== 'save'}>
                  Save pick
                </span>
                <span data-hidden={buttonState !== 'update'} aria-hidden={buttonState !== 'update'}>
                  Update pick
                </span>
                <span
                  className="saved-label"
                  data-hidden={buttonState !== 'saved'}
                  aria-hidden={buttonState !== 'saved'}
                >
                  <CheckIcon /> Saved
                </span>
              </span>
            </button>
          </div>
        </>
      )}
    </article>
  );
}

function StatusBadge({ final, locked, picked }) {
  if (final) return <span className="badge">Final</span>;
  if (locked)
    return (
      <span className="badge">
        <LockIcon width={12} height={12} /> Locked
      </span>
    );
  if (picked) return <span className="badge badge-accent">Picked</span>;
  return <span className="badge badge-outline">Open</span>;
}

function LockedPick({ game, teamName }) {
  return (
    <div className="prediction-summary">
      <Matchup game={game} />
      <p className="subtle">
        {game.PredictedWinnerTeamID ? (
          <>
            Your pick: <strong>{teamName(game.PredictedWinnerTeamID)}</strong> by{' '}
            <span className="num">{game.PredictedMargin}</span>
          </>
        ) : (
          'You didn’t make a pick before kickoff.'
        )}
      </p>
    </div>
  );
}

function FinalResult({ game, teamName }) {
  const actualMargin = Math.abs(game.HomeScore - game.AwayScore);
  const pointsOff = game.IsCorrect ? Math.abs(game.PredictedMargin - actualMargin) : null;

  return (
    <div className="prediction-summary">
      <Matchup game={game} />
      <div className="prediction-outcome">
        <p className="subtle">
          {game.PredictedWinnerTeamID ? (
            <>
              Your pick: <strong>{teamName(game.PredictedWinnerTeamID)}</strong> by{' '}
              <span className="num">{game.PredictedMargin}</span>
            </>
          ) : (
            'No pick'
          )}
        </p>
        {game.IsCorrect === true && (
          <span className="badge badge-win">
            <CheckIcon width={12} height={12} /> Correct
            {pointsOff !== null && <span className="num"> · {pointsOff === 0 ? 'exact margin' : `${pointsOff} ${pointsOff === 1 ? 'pt' : 'pts'} off`}</span>}
          </span>
        )}
        {game.IsCorrect === false && (
          <span className="badge badge-loss">
            <XIcon width={12} height={12} /> Missed
          </span>
        )}
      </div>
    </div>
  );
}

// Away team on the left, home team on the right, with scores once the game is final
function Matchup({ game }) {
  const final = isFinal(game.HomeScore, game.AwayScore);
  const side = (teamId, university, mascot, score, label) => (
    <div className="matchup-side" data-winner={final && game.WinnerTeamID === teamId ? true : undefined}>
      <span className="matchup-team">
        <span className="matchup-university">{university}</span>
        <span className="matchup-mascot">
          {mascot} · {label}
        </span>
      </span>
      {final && <span className="matchup-score num">{score}</span>}
    </div>
  );

  return (
    <Link to={`/games/${game.GameID}`} className="matchup">
      {side(game.AwayTeamID, game.AwayUniversity, game.AwayTeam, game.AwayScore, 'Away')}
      <span className="matchup-at" aria-hidden="true">
        @
      </span>
      {side(game.HomeTeamID, game.HomeUniversity, game.HomeTeam, game.HomeScore, 'Home')}
    </Link>
  );
}
