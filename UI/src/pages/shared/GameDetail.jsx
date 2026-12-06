import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { getGameDetails } from '../../api/endpoints.js';
import { formatGameDate, formatGameTime, formatWeekLabel } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import { useSession } from '../../store/session.js';
import { ErrorState, Skeleton } from '../../components/States.jsx';
import { ArrowLeftIcon } from '../../components/Icons.jsx';
import './GameDetail.css';

export default function GameDetail() {
  const gameId = Number(useParams().gameId);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = useSession((s) => s.user.AppUserRole === 'Admin');
  const game = useAsync(() => getGameDetails(gameId), [gameId]);

  // "Back" returns to wherever the game was opened from (or home when opened directly)
  const canGoBack = location.key !== 'default';

  return (
    <div className="page game-page">
      <button
        type="button"
        className="back-link back-button"
        onClick={() => (canGoBack ? navigate(-1) : navigate('/'))}
      >
        <ArrowLeftIcon /> Back
      </button>

      {game.error ? (
        <div className="card">
          <ErrorState error={game.error} onRetry={game.reload} title="Couldn't load this game" />
        </div>
      ) : (
        <Scoreboard game={game.data} isAdmin={isAdmin} />
      )}
    </div>
  );
}

function Scoreboard({ game, isAdmin }) {
  if (!game) {
    return (
      <div className="card scoreboard" aria-busy="true">
        <Skeleton width={120} height={12} style={{ margin: '0 auto' }} />
        <div className="scoreboard-teams">
          <Skeleton height={72} />
          <Skeleton width={40} height={20} />
          <Skeleton height={72} />
        </div>
        <Skeleton width={260} height={14} style={{ margin: '0 auto' }} />
      </div>
    );
  }

  const final = game.GameStatus === 'Final';
  const tie = final && game.WinnerTeamID === null;
  const winnerName =
    game.WinnerTeamID === game.HomeTeamID ? game.HomeUniversity : game.WinnerTeamID === game.AwayTeamID ? game.AwayUniversity : null;

  const side = (teamId, university, mascot, score, label) => (
    <div className="scoreboard-side" data-winner={final && game.WinnerTeamID === teamId ? true : undefined}>
      <Link to={`/teams/${teamId}`} className="scoreboard-team">
        <span className="scoreboard-university">{university}</span>
        <span className="scoreboard-mascot">
          {mascot} · {label}
        </span>
      </Link>
      <span className="scoreboard-score num">{final ? score : '–'}</span>
    </div>
  );

  return (
    <article className="card scoreboard">
      <div className="scoreboard-status">
        {final ? (
          <span className="badge">Final</span>
        ) : (
          <span className="badge badge-outline">Scheduled</span>
        )}
      </div>

      <div className="scoreboard-teams">
        {side(game.AwayTeamID, game.AwayUniversity, game.AwayTeam, game.AwayScore, 'Away')}
        <span className="scoreboard-at" aria-hidden="true">
          @
        </span>
        {side(game.HomeTeamID, game.HomeUniversity, game.HomeTeam, game.HomeScore, 'Home')}
      </div>

      <p className="scoreboard-summary">
        {final
          ? tie
            ? `Tied ${game.HomeScore}–${game.AwayScore}`
            : `${winnerName} won by ${game.WinningMargin}`
          : 'Not played yet'}
      </p>

      <dl className="scoreboard-facts">
        <div>
          <dt>Date</dt>
          <dd>{formatGameDate(game.GameDate)}</dd>
        </div>
        <div>
          <dt>Kickoff</dt>
          <dd>{formatGameTime(game.GameTime)}</dd>
        </div>
        <div>
          <dt>Stadium</dt>
          <dd>
            {game.StadiumName}, {game.StadiumCity}, {game.StadiumState}
          </dd>
        </div>
        {game.GameOfInterestWeek && (
          <div>
            <dt>Predictions</dt>
            <dd>
              <Link
                className="text-link"
                to={
                  isAdmin
                    ? `/leaderboard?week=${game.GameOfInterestWeek}`
                    : `/week?week=${game.GameOfInterestWeek}`
                }
              >
                Game of interest · {formatWeekLabel(game.GameOfInterestWeek)}
              </Link>
            </dd>
          </div>
        )}
      </dl>
    </article>
  );
}
