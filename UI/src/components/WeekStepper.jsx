import { formatWeekLabel, formatWeekRange } from '../lib/format.js';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons.jsx';
import { Skeleton } from './States.jsx';
import './WeekStepper.css';

// ‹ Week of Dec 7 › — steps through the weeks that exist (week start dates, "YYYY-MM-DD").
// Switching weeks is frequent, so nothing animates.
// With no value yet (the week is still loading) it holds its place with a placeholder label,
// so the page doesn't move when the week arrives.
export default function WeekStepper({ weeks, value, onChange }) {
  const sorted = [...weeks].sort();
  // ISO dates sort as text, so "earlier" and "later" are plain string comparisons
  const previous = value ? sorted.filter((week) => week < value).at(-1) : undefined;
  const next = value ? sorted.find((week) => week > value) : undefined;

  return (
    <div className="week-stepper">
      <button
        type="button"
        className="btn btn-secondary btn-icon btn-sm"
        aria-label="Previous week"
        disabled={!previous}
        onClick={() => onChange(previous)}
      >
        <ChevronLeftIcon />
      </button>
      <div className="week-stepper-label" aria-live="polite">
        {value ? (
          <>
            <span className="week-stepper-title">{formatWeekLabel(value)}</span>
            <span className="week-stepper-range num">{formatWeekRange(value)}</span>
          </>
        ) : (
          <>
            <Skeleton width={100} height={13} style={{ margin: '2px 0' }} />
            <Skeleton width={64} height={10} style={{ margin: '3px 0 2px' }} />
          </>
        )}
      </div>
      <button
        type="button"
        className="btn btn-secondary btn-icon btn-sm"
        aria-label="Next week"
        disabled={!next}
        onClick={() => onChange(next)}
      >
        <ChevronRightIcon />
      </button>
    </div>
  );
}
