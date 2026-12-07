import { StarIcon } from './Icons.jsx';
import './StarButton.css';

// Follow / unfollow a team
export default function StarButton({ active, onToggle, teamName, disabled }) {
  return (
    <button
      type="button"
      className="star-button"
      aria-pressed={active}
      aria-label={active ? `Remove ${teamName} from your teams` : `Add ${teamName} to your teams`}
      title={active ? 'Following' : 'Follow'}
      disabled={disabled}
      onClick={(event) => {
        // stars sit inside clickable rows: don't follow the row's link too
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
    >
      <StarIcon filled={active} width={18} height={18} />
    </button>
  );
}
