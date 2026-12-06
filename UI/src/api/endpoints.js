// One function per FastAPI endpoint in API/main_apis.py.
import { get, post } from './client.js';

// ---- Accounts ----------------------------------------------------------------

// role is "User" (a fan, the default) or "Admin"
export const registerUser = ({ firstName, lastName, email, password, role = 'User' }) =>
  post('/register_user', {
    first_name: firstName,
    last_name: lastName,
    app_user_email: email,
    app_user_password: password,
    app_user_role: role,
  });

export const authenticateUser = (email, password) =>
  post('/authenticate_user', { app_user_email: email, app_user_password: password });

// ---- Teams -------------------------------------------------------------------

// Teams rarely change, so the full list is fetched once per page load and shared.
let allTeamsPromise = null;
export function getAllTeams() {
  if (!allTeamsPromise) {
    allTeamsPromise = get('/get_all_teams_by_conference').catch((error) => {
      allTeamsPromise = null; // let the next caller try again
      throw error;
    });
  }
  return allTeamsPromise;
}

export const getFavoriteTeams = (appUserId) =>
  get('/get_favorite_teams', { app_user_id: appUserId });

export const addFavoriteTeam = (appUserId, teamId) =>
  post('/add_favorite_team', { app_user_id: appUserId, team_id: teamId });

export const removeFavoriteTeam = (appUserId, teamId) =>
  post('/remove_favorite_team', { app_user_id: appUserId, team_id: teamId });

// Every game for a team, from that team's side (played or not)
export const getTeamSchedule = (teamId) => get('/get_team_schedule', { team_id: teamId });

// Every game the team has played, with both scores, the winner and the margin (newest first)
export const getGameResults = (teamId) => get('/get_game_results', { team_id: teamId });

// Admin: a team's games including the week each one is assigned to
export const getTeamGames = (teamId) => get('/get_team_games', { team_id: teamId });

export const getTeamRoster = (teamId, rosterYear) =>
  get('/get_team_roster', { team_id: teamId, roster_year: rosterYear });

// ---- Games -------------------------------------------------------------------

// One game by its ID (the game page)
export const getGameDetails = (gameId) => get('/get_game_details', { game_id: gameId });

export const getStadiums = () => get('/get_stadiums');

export const scheduleGame = ({ homeTeamId, awayTeamId, gameDate, gameStartTime, stadiumId }) =>
  post('/schedule_game', {
    home_team_id: homeTeamId,
    away_team_id: awayTeamId,
    game_date: gameDate,
    game_start_time: gameStartTime,
    stadium_id: stadiumId,
  });

export const updateGameScores = ({ gameId, homeTeamScore, awayTeamScore }) =>
  post('/update_game_scores', {
    game_id: gameId,
    home_team_score: homeTeamScore,
    away_team_score: awayTeamScore,
  });

// ---- Weekly games of interest, predictions, leaderboard ----------------------

export const getWeeks = () => get('/get_weeks');

// No week = the current week (decided by the server)
export const getWeeklyGamesOfInterest = (weekStartDate, appUserId) =>
  get('/get_weekly_games_of_interest', { week_start_date: weekStartDate, app_user_id: appUserId });

export const makePrediction = ({ appUserId, gameId, predictedWinnerTeamId, predictedMargin }) =>
  post('/make_prediction', {
    app_user_id: appUserId,
    game_id: gameId,
    predicted_winner_team_id: predictedWinnerTeamId,
    predicted_margin: predictedMargin,
  });

export const getWeeklyLeaderboard = (weekStartDate) =>
  get('/get_weekly_leaderboard', { week_start_date: weekStartDate });

export const createWeeklyGamesOfInterest = (weekStartDate) =>
  post('/create_weekly_games_of_interest', { week_start_date: weekStartDate });

export const assignGameToWeek = (weeklyGamesOfInterestId, gameId) =>
  post('/assign_game_to_week', {
    weekly_games_of_interest_id: weeklyGamesOfInterestId,
    game_id: gameId,
  });

export const getPredictions = ({ appUserId, weekStartDate } = {}) =>
  get('/get_predictions', { app_user_id: appUserId, week_start_date: weekStartDate });
