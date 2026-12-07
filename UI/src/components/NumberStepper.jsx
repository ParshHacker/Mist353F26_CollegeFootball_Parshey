import { MinusIcon, PlusIcon } from './Icons.jsx';
import './NumberStepper.css';

// A number input with − and + buttons. `value` is a number, or '' while the field is empty.
export default function NumberStepper({ value, onChange, min = 0, max = 999, label, disabled }) {
  const number = value === '' ? null : Number(value);

  function set(next) {
    onChange(Math.min(max, Math.max(min, next)));
  }

  return (
    <div className="stepper" data-disabled={disabled || undefined}>
      <button
        type="button"
        className="stepper-button"
        aria-label={`Decrease ${label}`}
        disabled={disabled || number === null || number <= min}
        onClick={() => set((number ?? min) - 1)}
      >
        <MinusIcon />
      </button>
      <input
        className="stepper-input num"
        type="number"
        inputMode="numeric"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          const text = event.target.value;
          if (text === '') return onChange('');
          const parsed = Math.trunc(Number(text));
          if (!Number.isNaN(parsed)) onChange(Math.min(max, Math.max(0, parsed)));
        }}
        onBlur={() => {
          if (number !== null && number < min) set(min);
        }}
      />
      <button
        type="button"
        className="stepper-button"
        aria-label={`Increase ${label}`}
        disabled={disabled || (number !== null && number >= max)}
        onClick={() => set((number ?? min - 1) + 1)}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
