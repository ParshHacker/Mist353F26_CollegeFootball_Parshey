import { Link } from 'react-router';
import { formatGameDate, formatGameTime, resultFromTeamSide } from '../lib/format.js';
import './GameRow.css';

// One game from a team's side (a row from /get_team_schedule), linking to the game page.
//   teamLabel: put the team's own name first ("Alabama vs Auburn"), for lists that mix teams
export default function GameRow({ game, teamLabel }) {
  const result = resultFromTeamSide(game.TeamScore, game.OpponentScore);
  const home = game.HomeAway === 'Home';

  return (
    <Link to={`/games/${game.GameID}`} className="link-row game-row">
      <span className="game-row-date">
        <span className="game-row-day">{formatGameDate(game.GameDate)}</span>
        <span className="game-row-time">{result ? 'Final' : formatGameTime(game.GameTime)}</span>
      </span>
      <span className="game-row-matchup">
        <span className="game-row-opponent">
          {teamLabel && <span className="game-row-team">{teamLabel} </span>}
          <span className="game-row-vs">{home ? 'vs' : 'at'}</span> {game.OpponentUniversity}
        </span>
        <span className="game-row-venue">
          {game.OpponentTeam} · {game.StadiumName}
        </span>
      </span>
      <span className="game-row-result">
        {result ? (
          <>
            <span className="result-letter" data-result={result.letter}>
              {result.letter}
            </span>
            <span className="num game-row-score">{result.text}</span>
          </>
        ) : (
          <span className="badge badge-outline">{home ? 'Home' : 'Away'}</span>
        )}
      </span>
    </Link>
  );
}

// One played game (a row from /get_game_results): both teams, the final score and who won.
export function ResultRow({ game }) {
  const tie = game.HomeScore === game.AwayScore;
  return (
    <Link to={`/games/${game.GameID}`} className="link-row game-row">
      <span className="game-row-date">
        <span className="game-row-day">{formatGameDate(game.GameDate)}</span>
        <span className="game-row-time">Final</span>
      </span>
      <span className="game-row-matchup">
        <span className="game-row-opponent">
          {game.AwayUniversity} <span className="game-row-vs">at</span> {game.HomeUniversity}
        </span>
        <span className="game-row-venue">
          {tie ? 'Tie' : `${game.Winner} won by ${game.WinningMargin}`} · {game.StadiumName}
        </span>
      </span>
      <span className="game-row-result">
        <span className="num game-row-score">
          {game.AwayScore}–{game.HomeScore}
        </span>
      </span>
    </Link>
  );
}
