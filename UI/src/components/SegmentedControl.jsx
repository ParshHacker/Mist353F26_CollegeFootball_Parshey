import { useId } from 'react';
import clsx from 'clsx';
import './SegmentedControl.css';

// A row of mutually exclusive options built on native radio buttons, so arrow keys,
// focus and screen readers work without extra code.
//
//   options: [{ value, label, caption? }]
//   animate: slide the highlight between options. Use it for a state change the user should
//            notice (picking a winner); leave it off for filters and tabs, which are switched
//            often and should respond instantly.
export default function SegmentedControl({
  label,
  options,
  value,
  onChange,
  animate = false,
  disabled = false,
  size = 'md',
  className,
}) {
  const name = useId();
  const index = options.findIndex((option) => option.value === value);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={clsx('segmented', `segmented-${size}`, className)}
      data-animate={animate || undefined}
      data-empty={index < 0 || undefined}
      style={{ '--count': options.length, '--index': Math.max(index, 0) }}
    >
      <span className="segmented-indicator" aria-hidden="true" />
      {options.map((option) => (
        <label
          key={String(option.value)}
          className="segmented-option"
          data-checked={option.value === value || undefined}
        >
          <input
            type="radio"
            className="visually-hidden"
            name={name}
            value={String(option.value)}
            checked={option.value === value}
            disabled={disabled}
            onChange={() => onChange(option.value)}
          />
          <span className="segmented-text">
            <span className="segmented-label">{option.label}</span>
            {option.caption && <span className="segmented-caption">{option.caption}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}
