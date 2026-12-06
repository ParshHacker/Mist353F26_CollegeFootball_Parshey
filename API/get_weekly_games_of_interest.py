import pymssql
from get_db_connection import get_db_connection
def get_weekly_games_of_interest(week_start_date:str = None, app_user_id:int = None):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #No week asked for: use the current week (the week happening now, or the next one coming up)
        if week_start_date is None:
            cursor.execute("select dbo.fnCurrentWeekStartDate() as WeekStartDate")
            week_start_date = cursor.fetchone()["WeekStartDate"]

        #Fetch the week's games, with this user's prediction for each game
        cursor.execute("execute procGetWeeklyGamesOfInterest @weekStartDate = %s, @appUserID = %s",
            (week_start_date, app_user_id))
        games = cursor.fetchall() #multiple rows returned (one row per game)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #No rows: there is no week starting on that date
    if len(games) == 0:
        return {"WeeklyGamesOfInterestID": None, "WeekStartDate": week_start_date, "Games": []}

    #Every row repeats the week; a week with no games yet returns one row with no GameID
    week = {
        "WeeklyGamesOfInterestID": games[0]["WeeklyGamesOfInterestID"],
        "WeekStartDate": games[0]["WeekStartDate"],
        "Games": []
    }

    for each_game in games:
        if each_game["GameID"] is None:
            continue
        week["Games"].append({
            "GameID": each_game["GameID"],
            "GameDate": each_game["GameDate"],
            "GameTime": each_game["GameTime"],
            "HomeTeamID": each_game["HomeTeamID"],
            "HomeUniversity": each_game["HomeUniversity"],
            "HomeTeam": each_game["HomeTeam"],
            "HomeScore": each_game["HomeScore"],
            "AwayTeamID": each_game["AwayTeamID"],
            "AwayUniversity": each_game["AwayUniversity"],
            "AwayTeam": each_game["AwayTeam"],
            "AwayScore": each_game["AwayScore"],
            "WinnerTeamID": each_game["WinnerTeamID"],
            "StadiumName": each_game["StadiumName"],
            "StadiumCity": each_game["StadiumCity"],
            "StadiumState": each_game["StadiumState"],
            "IsLocked": each_game["IsLocked"] == 1,
            "PredictedWinnerTeamID": each_game["PredictedWinnerTeamID"],
            "PredictedMargin": each_game["PredictedMargin"],
            "IsCorrect": None if each_game["IsCorrect"] is None else each_game["IsCorrect"] == 1
        })
    return week
