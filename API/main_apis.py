import pymssql
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database_error_handler import database_error_handler
from get_all_teams_by_conference import get_all_teams_by_conference
from register_user import register_user
from authenticate_user import authenticate_user
from add_favorite_team import add_favorite_team
from remove_favorite_team import remove_favorite_team
from get_favorite_teams import get_favorite_teams
from schedule_game import schedule_game
from update_game_scores import update_game_scores
from get_game_results import get_game_results
from get_team_schedule import get_team_schedule
from get_team_roster import get_team_roster
from get_stadiums import get_stadiums
from get_weeks import get_weeks
from get_weekly_games_of_interest import get_weekly_games_of_interest
from make_prediction import make_prediction
from get_weekly_leaderboard import get_weekly_leaderboard
from create_weekly_games_of_interest import create_weekly_games_of_interest
from assign_game_to_week import assign_game_to_week
from get_predictions import get_predictions
from get_game_details import get_game_details
from get_team_games import get_team_games

app = FastAPI()

#Cross-Origin Resource Sharing (CORS)
#Allows the frontend (Vite dev server on localhost:5173) to make requests to the
#backend (this FastAPI server on localhost:8000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

#Database errors go back as a JSON {"detail": message} with a matching HTTP status
#(for example, 400 "Invalid email or password.") instead of a bare 500 error
app.add_exception_handler(pymssql.Error, database_error_handler)

@app.get("/get_all_teams_by_conference")
def get_teams_by_conference_endpoint(conference:str = None):
    return get_all_teams_by_conference(conference)

@app.post("/schedule_game")
def schedule_game_endpoint(home_team_id:int, away_team_id:int, game_date:str, game_start_time:str, stadium_id:int):
    return schedule_game(home_team_id, away_team_id, game_date, game_start_time, stadium_id)

@app.post("/register_user")
def register_user_endpoint(first_name:str, last_name:str, app_user_email:str, app_user_password:str, app_user_role:str = "User"):
    return register_user(first_name, last_name, app_user_email, app_user_password, app_user_role)

@app.post("/authenticate_user")
def authenticate_user_endpoint(app_user_email:str, app_user_password:str):
    return authenticate_user(app_user_email, app_user_password)

@app.post("/add_favorite_team")
def add_team_to_favorites_endpoint(app_user_id:int, team_id:int):
    return add_favorite_team(app_user_id, team_id)

@app.post("/remove_favorite_team")
def remove_team_from_favorites_endpoint(app_user_id:int, team_id:int):
    return remove_favorite_team(app_user_id, team_id)

@app.get("/get_favorite_teams")
def get_favorites_for_user_endpoint(app_user_id:int):
    return get_favorite_teams(app_user_id)

@app.post("/update_game_scores")
def update_game_scores_endpoint(game_id:int, home_team_score:int, away_team_score:int):
    return update_game_scores(game_id, home_team_score, away_team_score)

@app.get("/get_game_results")
def get_game_results_endpoint(team_id:int):
    return get_game_results(team_id)

@app.get("/get_team_schedule")
def get_schedule_for_team_endpoint(team_id:int):
    return get_team_schedule(team_id)

@app.get("/get_team_roster")
def get_team_roster_endpoint(team_id:int, roster_year:int = None):
    return get_team_roster(team_id, roster_year)

@app.get("/get_stadiums")
def get_stadiums_endpoint():
    return get_stadiums()

@app.get("/get_weeks")
def get_weeks_endpoint():
    return get_weeks()

@app.get("/get_weekly_games_of_interest")
def get_weekly_games_of_interest_endpoint(week_start_date:str = None, app_user_id:int = None):
    return get_weekly_games_of_interest(week_start_date, app_user_id)

@app.post("/make_prediction")
def make_prediction_endpoint(app_user_id:int, game_id:int, predicted_winner_team_id:int, predicted_margin:int):
    return make_prediction(app_user_id, game_id, predicted_winner_team_id, predicted_margin)

@app.get("/get_weekly_leaderboard")
def get_weekly_leaderboard_endpoint(week_start_date:str = None):
    return get_weekly_leaderboard(week_start_date)

#One game by its ID (the game page)
@app.get("/get_game_details")
def get_game_details_endpoint(game_id:int):
    return get_game_details(game_id)

#Admin only

#A team's games with the IDs needed to add a game to a week
@app.get("/get_team_games")
def get_team_games_endpoint(team_id:int):
    return get_team_games(team_id)

@app.post("/create_weekly_games_of_interest")
def create_weekly_games_of_interest_endpoint(week_start_date:str):
    return create_weekly_games_of_interest(week_start_date)

@app.post("/assign_game_to_week")
def assign_game_to_week_endpoint(weekly_games_of_interest_id:int, game_id:int):
    return assign_game_to_week(weekly_games_of_interest_id, game_id)

@app.get("/get_predictions")
def get_predictions_endpoint(app_user_id:int = None, week_start_date:str = None):
    return get_predictions(app_user_id, week_start_date)
