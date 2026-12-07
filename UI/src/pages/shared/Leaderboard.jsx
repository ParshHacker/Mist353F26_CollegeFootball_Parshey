import { useSearchParams } from 'react-router';
import { getWeeklyLeaderboard, getWeeks } from '../../api/endpoints.js';
import { useAsync } from '../../lib/useAsync.js';
import { useSession } from '../../store/session.js';
import WeekStepper from '../../components/WeekStepper.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/States.jsx';
import './Leaderboard.css';

export default function Leaderboard() {
  const user = useSession((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedWeek = searchParams.get('week'); // none = the current week

  const weeks = useAsync(() => getWeeks(), []);
  const board = useAsync(() => getWeeklyLeaderboard(requestedWeek), [requestedWeek]);

  const weekDates = (weeks.data ?? []).map((w) => w.WeekStartDate);
  const shownWeek = board.data?.WeekStartDate ?? requestedWeek;
  const leaders = board.data?.Leaders ?? [];

  let content;
  if (board.error) {
    content = <ErrorState error={board.error} onRetry={board.reload} />;
  } else if (!board.data) {
    content = (
      <div className="leaderboard-skeleton" aria-busy="true">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="leaderboard-skeleton-row">
            <Skeleton width={24} height={14} />
            <Skeleton width={`${30 + index * 7}%`} height={14} />
            <Skeleton width={40} height={14} />
          </div>
        ))}
      </div>
    );
  } else if (!board.data.WeekStartDate) {
    content = <EmptyState title="No weeks yet">The leaderboard starts once the first week of games is posted.</EmptyState>;
  } else if (leaders.length === 0) {
    content = <EmptyState title="No predictions yet">Nobody has made a pick for this week.</EmptyState>;
  } else {
    content = (
      <div className="table-wrap">
        <table className="table leaderboard-table">
          <thead>
            <tr>
              <th scope="col" className="leaderboard-rank">
                Rank
              </th>
              <th scope="col">Predictor</th>
              <th scope="col" className="align-right">
                Correct
              </th>
              <th scope="col" className="align-right">
                Picks
              </th>
              <th scope="col" className="align-right">
                <abbr title="Points off the real margin, on correct picks (lower is better)">Pts off</abbr>
              </th>
            </tr>
          </thead>
          <tbody>
            {leaders.map((leader) => {
              const isYou = leader.AppUserID === user.AppUserID;
              return (
                <tr key={leader.AppUserID} data-you={isYou || undefined}>
                  <td className="leaderboard-rank">
                    <span className="rank-number" data-podium={leader.LeaderboardRank <= 3 || undefined}>
                      {leader.LeaderboardRank}
                    </span>
                  </td>
                  <td>
                    <span className="leaderboard-name">
                      {leader.FirstName} {leader.LastName}
                    </span>
                    {isYou && <span className="badge badge-accent">You</span>}
                  </td>
                  <td className="align-right">
                    <strong>{leader.NumberOfCorrectPredictions}</strong>
                    <span className="muted"> / {leader.GamesFinal}</span>
                  </td>
                  <td className="align-right">{leader.PredictionsMade}</td>
                  {/* points off is only counted on correct picks: with none, there's nothing to show */}
                  <td className="align-right">
                    {leader.NumberOfCorrectPredictions > 0 ? leader.MarginPointsOff : <span className="muted">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Leaderboard</h1>
          <p>
            Ranked by correct picks among the week's final games. Ties go to whoever was closest on
            the winning margins.
          </p>
        </div>
        {(weeks.data ? weekDates.length > 0 : !weeks.error) && (
          <WeekStepper weeks={weekDates} value={shownWeek} onChange={(next) => setSearchParams({ week: next })} />
        )}
      </div>
      <div className="card">{content}</div>
    </div>
  );
}
