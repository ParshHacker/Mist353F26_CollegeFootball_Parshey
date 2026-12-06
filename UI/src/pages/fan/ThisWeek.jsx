import { useSearchParams } from 'react-router';
import NumberFlow from '@number-flow/react';
import { getWeeklyGamesOfInterest, getWeeks } from '../../api/endpoints.js';
import { useAsync } from '../../lib/useAsync.js';
import { useSession } from '../../store/session.js';
import WeekStepper from '../../components/WeekStepper.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/States.jsx';
import PredictionCard from './PredictionCard.jsx';
import './ThisWeek.css';

export default function ThisWeek() {
  const user = useSession((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedWeek = searchParams.get('week'); // none = the current week (the server decides)

  const weeks = useAsync(() => getWeeks(), []);
  const week = useAsync(
    () => getWeeklyGamesOfInterest(requestedWeek, user.AppUserID),
    [requestedWeek, user.AppUserID],
  );

  const weekDates = (weeks.data ?? []).map((w) => w.WeekStartDate);
  const shownWeek = week.data?.WeekStartDate ?? requestedWeek;
  const games = week.data?.Games ?? [];
  const pickedCount = games.filter((game) => game.PredictedWinnerTeamID).length;
  const correctCount = games.filter((game) => game.IsCorrect === true).length;
  const finalCount = games.filter((game) => game.IsCorrect !== null).length;

  // keep the page's copy of the week in step with a card that just saved
  function handleSaved(gameId, prediction) {
    week.setData((data) => ({
      ...data,
      Games: data.Games.map((game) =>
        game.GameID === gameId
          ? {
              ...game,
              PredictedWinnerTeamID: prediction.PredictedWinnerTeamID,
              PredictedMargin: prediction.PredictedMargin,
            }
          : game,
      ),
    }));
  }

  let content;
  if (week.error) {
    content = (
      <div className="card">
        <ErrorState error={week.error} onRetry={week.reload} />
      </div>
    );
  } else if (!week.data) {
    // Same layout classes as the real cards, so the cards land exactly where the
    // placeholders were when the week arrives
    content = (
      <>
        <div className="pick-progress" aria-hidden="true">
          <Skeleton width={120} height={14} style={{ margin: '3px 0' }} />
        </div>
        <div className="stack" aria-busy="true" aria-label="Loading games">
          {[0, 1, 2].map((key) => (
            <div key={key} className="card prediction-card">
              <div className="prediction-meta">
                <div className="prediction-when">
                  <Skeleton width={170} height={12} style={{ margin: '3px 0' }} />
                  <Skeleton width={230} height={13} style={{ margin: '3px 0' }} />
                </div>
              </div>
              <Skeleton height={60} radius={10} />
              <div className="prediction-actions">
                <Skeleton width={170} height={36} />
                <Skeleton className="prediction-button-skeleton" width={null} height={36} />
              </div>
            </div>
          ))}
        </div>
      </>
    );
  } else if (!week.data.WeeklyGamesOfInterestID) {
    content = (
      <div className="card">
        <EmptyState title="No games to predict yet">
          When the admin posts the games of interest for a week, they'll show up here.
        </EmptyState>
      </div>
    );
  } else if (games.length === 0) {
    content = (
      <div className="card">
        <EmptyState title="Games coming soon">
          The games of interest for this week haven't been posted yet.
        </EmptyState>
      </div>
    );
  } else {
    content = (
      <>
        <div className="pick-progress">
          <span className="pick-progress-text">
            <strong className="num">
              <NumberFlow value={pickedCount} />
            </strong>{' '}
            of {games.length} picked
            {finalCount > 0 && (
              <span className="muted">
                {' '}
                · {correctCount} of {finalCount} correct so far
              </span>
            )}
          </span>
          <span
            className="pick-progress-bar"
            role="progressbar"
            aria-label="Games picked"
            aria-valuemin={0}
            aria-valuemax={games.length}
            aria-valuenow={pickedCount}
          >
            {games.map((game) => (
              <span key={game.GameID} data-filled={Boolean(game.PredictedWinnerTeamID) || undefined} />
            ))}
          </span>
        </div>
        <div className="stack">
          {games.map((game) => (
            <PredictionCard
              key={game.GameID}
              game={game}
              appUserId={user.AppUserID}
              onSaved={handleSaved}
              onStale={week.reload}
            />
          ))}
        </div>
      </>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Your picks</h1>
          <p>
            Pick the winner and the winning margin for each game of interest. Picks lock at
            kickoff.
          </p>
        </div>
        {(weeks.data ? weekDates.length > 0 : !weeks.error) && (
          <WeekStepper
            weeks={weekDates}
            value={shownWeek}
            onChange={(next) => setSearchParams({ week: next })}
          />
        )}
      </div>
      {content}
    </div>
  );
}
