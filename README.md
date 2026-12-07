# Mist353F26_CollegeFootball_Parshey

A web app for following college football: fans follow teams and see each team's schedule and
results; admins schedule games and enter scores.

| Folder | What it is |
|---|---|
| `Data/` | SQL Server scripts: `CreateTables.sql` (tables), `ProgrammingObjects.sql` (stored procedures and functions) |
| `API/` | FastAPI app (`main_apis.py`), one Python file per endpoint, each calling a stored procedure |
| `UI/` | Vite + React front end |

## One-time setup

1. **Database.** Run `Data/CreateTables.sql`, then `Data/ProgrammingObjects.sql`, against your
   SQL Server database, then load the teams, games and rosters with the loaders in `Data/`
   (`load_teams.py`, `load_games.py`, `load_rosters.py`, in that order; they read `Data/.env`,
   see `Data/env.example`). If the database was created with the earlier table script and
   already has data, run `Data/UpgradeExistingDatabase.sql` and then
   `Data/ProgrammingObjects.sql` instead: nothing is dropped. (`Data/FinalChanges.sql` holds
   just the two procedures changed last, for a database that already has the rest.)
2. **API settings.** Create `API/.env` (never committed) with:

   ```
   DB_SERVER=...
   DB_NAME=...
   DB_LOGIN=...
   DB_PASSWORD=...
   ```

3. **API packages.** From the `API` folder: `pip install -r requirements.txt`
4. **UI packages.** From the `UI` folder: `npm install`
5. **UI design skills** (used by AI coding tools, not by the app). Create `UI/UISkills` and,
   inside it, run `npx skills@latest add emilkowalski/skills`

## Run the app

1. Start the backend from the `API` folder:

   ```
   uvicorn main_apis:app --reload
   ```

   It runs on http://localhost:8000 (endpoint list: http://localhost:8000/docs).

2. Start the frontend from the `UI` folder:

   ```
   npm run dev
   ```

   Open http://localhost:5173.

The UI always calls the API at `http://localhost:8000`, and the API allows requests from
`http://localhost:5173` through CORS, so keep both on those ports.

## Using it

- **Register** as a Fan (role `User`) or an Admin, then sign in.
- **Fans** land on **My Teams**: every team they follow, each with a *Game schedule* link and a
  *Game results* link. **All Teams** is where teams are followed (starred) or removed.
- **Admins** get **Schedule** (schedule a game) and **Scores** (enter final scores).

## API endpoints

Every endpoint takes its inputs as query-string parameters, for GET and POST alike.

| Endpoint | Method | Parameters |
|---|---|---|
| `/get_all_teams_by_conference` | GET | `conference` (optional) |
| `/register_user` | POST | `first_name`, `last_name`, `app_user_email`, `app_user_password`, `app_user_role` (`User` or `Admin`, default `User`) |
| `/authenticate_user` | POST | `app_user_email`, `app_user_password` |
| `/add_favorite_team` | POST | `app_user_id`, `team_id` |
| `/remove_favorite_team` | POST | `app_user_id`, `team_id` |
| `/get_favorite_teams` | GET | `app_user_id` |
| `/schedule_game` | POST | `home_team_id`, `away_team_id`, `game_date`, `game_start_time`, `stadium_id` |
| `/update_game_scores` | POST | `game_id`, `home_team_score`, `away_team_score` |
| `/get_game_results` | GET | `team_id` (every game the team has played) |
| `/get_team_schedule` | GET | `team_id` |

### Beyond the required ten

The app also has weekly games of interest, score predictions and a leaderboard. Those use
`/get_team_roster`, `/get_stadiums`, `/get_weeks`, `/get_weekly_games_of_interest`,
`/make_prediction`, `/get_weekly_leaderboard`, `/get_game_details`, `/get_team_games`,
`/create_weekly_games_of_interest`, `/assign_game_to_week` and `/get_predictions`.
