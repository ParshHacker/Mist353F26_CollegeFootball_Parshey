import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getPredictions, getWeeks } from '../../api/endpoints.js';
import { formatWeekLabel } from '../../lib/format.js';
import { useAsync } from '../../lib/useAsync.js';
import ComboboxField from '../../components/ComboboxField.jsx';
import SelectField from '../../components/SelectField.jsx';
import { EmptyState, ErrorState, SkeletonRows } from '../../components/States.jsx';
import { CheckIcon, XIcon } from '../../components/Icons.jsx';
import './Admin.css';

// Every prediction and how it turned out, grouped by predictor
export default function Predictions() {
  const predictions = useAsync(() => getPredictions(), []);
  const weeks = useAsync(() => getWeeks(), []);
  const [week, setWeek] = useState('all');
  const [predictorId, setPredictorId] = useState(null);

  const weekItems = useMemo(
    () => [
      { value: 'all', label: 'All weeks' },
      ...[...(weeks.data ?? [])]
        .reverse()
        .map((w) => ({ value: w.WeekStartDate, label: formatWeekLabel(w.WeekStartDate) })),
    ],
    [weeks.data],
  );

  const predictorItems = useMemo(() => {
    const byId = new Map();
    for (const p of predictions.data ?? []) {
      if (!byId.has(p.AppUserID)) {
        byId.set(p.AppUserID, { value: p.AppUserID, label: `${p.FirstName} ${p.LastName}`, description: p.AppUserEmail });
      }
    }
    return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [predictions.data]);

  // filter, then group by predictor
  const groups = useMemo(() => {
    const byUser = new Map();
    for (const p of predictions.data ?? []) {
      if (week !== 'all' && p.WeekStartDate !== week) continue;
      if (predictorId && p.AppUserID !== predictorId) continue;
      if (!byUser.has(p.AppUserID)) byUser.set(p.AppUserID, { predictor: p, rows: [] });
      byUser.get(p.AppUserID).rows.push(p);
    }
    return [...byUser.values()].sort((a, b) =>
      `${a.predictor.LastName} ${a.predictor.FirstName}`.localeCompare(`${b.predictor.LastName} ${b.predictor.FirstName}`),
    );
  }, [predictions.data, week, predictorId]);

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Predictions</h1>
          <p>Every predictor's picks and how they turned out.</p>
        </div>
      </div>

      <div className="toolbar predictions-filters">
        <SelectField label="Week" items={weekItems} value={week} onChange={setWeek} />
        <div className="predictions-predictor">
          <ComboboxField
            label="Predictor"
            placeholder="All predictors"
            items={predictorItems}
            value={predictorId}
            onChange={setPredictorId}
            emptyText="No predictor by that name."
          />
        </div>
      </div>

      {predictions.error ? (
        <div className="card">
          <ErrorState error={predictions.error} onRetry={predictions.reload} />
        </div>
      ) : !predictions.data ? (
        <div className="card">
          <SkeletonRows count={5} height={49} />
        </div>
      ) : groups.length === 0 ? (
        <div className="card">
          <EmptyState title="No predictions">
            {predictions.data.length === 0 ? 'Nobody has made a prediction yet.' : 'No predictions match these filters.'}
          </EmptyState>
        </div>
      ) : (
        groups.map(({ predictor, rows }) => <PredictorCard key={predictor.AppUserID} predictor={predictor} rows={rows} />)
      )}
    </div>
  );
}

function PredictorCard({ predictor, rows }) {
  const correct = rows.filter((r) => r.PredictionResult === 'Correct').length;
  const incorrect = rows.filter((r) => r.PredictionResult === 'Incorrect').length;
  const pending = rows.length - correct - incorrect;

  return (
    <section className="card">
      <header className="card-body predictor-header">
        <div>
          <h2>
            {predictor.FirstName} {predictor.LastName}
          </h2>
          <p className="muted">{predictor.AppUserEmail}</p>
        </div>
        <div className="predictor-tally num">
          <span className="badge badge-win">{correct} correct</span>
          <span className="badge badge-loss">{incorrect} missed</span>
          {pending > 0 && <span className="badge">{pending} pending</span>}
        </div>
      </header>
      <div className="table-wrap">
        <table className="table predictions-table">
          <thead>
            <tr>
              <th scope="col">Week</th>
              <th scope="col">Game</th>
              <th scope="col">Pick</th>
              <th scope="col">Result</th>
              <th scope="col" className="align-right">
                Final
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.GamePredictionID}>
                <td className="nowrap">{formatWeekLabel(row.WeekStartDate)}</td>
                <td>
                  <Link to={`/games/${row.GameID}`} className="table-link">
                    {row.AwayUniversity} <span className="muted">at</span> {row.HomeUniversity}
                  </Link>
                </td>
                <td className="nowrap">
                  {row.PredictedWinner} by {row.PredictedMargin}
                </td>
                <td>
                  {row.PredictionResult === 'Correct' ? (
                    <span className="badge badge-win">
                      <CheckIcon width={12} height={12} /> Correct
                      {row.ActualMargin !== null && ` · ${Math.abs(row.PredictedMargin - row.ActualMargin)} off`}
                    </span>
                  ) : row.PredictionResult === 'Incorrect' ? (
                    <span className="badge badge-loss">
                      <XIcon width={12} height={12} /> Missed
                    </span>
                  ) : (
                    <span className="badge">Pending</span>
                  )}
                </td>
                <td className="align-right nowrap">
                  {row.PredictionResult === 'Pending'
                    ? '—'
                    : row.ActualWinner
                      ? `${row.ActualWinner} by ${row.ActualMargin}`
                      : `Tie ${row.HomeScore}–${row.AwayScore}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
