// Dates come from the API as "2026-12-12" and times as "19:30:00" (Eastern time).
// Dates are parsed as local calendar dates so they never shift a day because of time zones.

export function parseDate(isoDate) {
  const [year, month, day] = String(isoDate).slice(0, 10).split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(isoDate, days) {
  const date = parseDate(isoDate);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export const todayISO = () => toISODate(new Date());

// "Sat, Dec 12" (adds the year when it isn't this year)
export function formatGameDate(isoDate, { weekday = true } = {}) {
  if (!isoDate) return '';
  const date = parseDate(isoDate);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('en-US', {
    weekday: weekday ? 'short' : undefined,
    month: 'short',
    day: 'numeric',
    year: sameYear ? undefined : 'numeric',
  });
}

// "7:30 PM ET". Kickoff times of midnight mean the time hasn't been announced.
export function formatGameTime(isoTime) {
  if (!isoTime) return '';
  const [hours, minutes] = isoTime.split(':').map(Number);
  if (hours === 0 && minutes === 0) return 'Time TBA';
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix} ET`;
}

// "Week of Dec 7"
export const formatWeekLabel = (weekStartDate) =>
  weekStartDate ? `Week of ${formatGameDate(weekStartDate, { weekday: false })}` : 'No week';

// "Dec 7 – 13" or "Nov 30 – Dec 6"
export function formatWeekRange(weekStartDate) {
  if (!weekStartDate) return '';
  const start = parseDate(weekStartDate);
  const end = parseDate(addDays(weekStartDate, 6));
  const startText = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endText =
    start.getMonth() === end.getMonth()
      ? String(end.getDate())
      : end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return `${startText} – ${endText}`;
}

// Bowl games in January belong to the season that started the previous fall.
export function seasonOf(isoDate) {
  const date = parseDate(isoDate);
  return date.getMonth() === 0 ? date.getFullYear() - 1 : date.getFullYear();
}

export const isFinal = (homeScore, awayScore) =>
  homeScore !== null && homeScore !== undefined && awayScore !== null && awayScore !== undefined;

export const fullName = (person) => `${person.FirstName} ${person.LastName}`;

export function stadiumLine(game) {
  if (!game.StadiumName) return '';
  return `${game.StadiumName} · ${game.StadiumCity}, ${game.StadiumState}`;
}

// "W 24–17", "L 10–31", "T 21–21" from one team's side
export function resultFromTeamSide(teamScore, opponentScore) {
  if (!isFinal(teamScore, opponentScore)) return null;
  const letter = teamScore > opponentScore ? 'W' : teamScore < opponentScore ? 'L' : 'T';
  return { letter, text: `${teamScore}–${opponentScore}` };
}
