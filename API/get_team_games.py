import pymssql
from get_db_connection import get_db_connection
def get_team_games(team_id:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Same procedure as get_team_schedule, but this version keeps the IDs the admin
        #pages need to put a game into a week of games of interest
        cursor.execute("execute procGetTeamSchedule @teamID = %s",
            (team_id,))
        games = cursor.fetchall() #multiple rows returned (one row per game)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the list of games to a list of dictionaries
    game_list = []

    for each_game in games:
        game_list.append({
            "GameID": each_game["GameID"],
            "GameDate": each_game["GameDate"],
            "GameTime": each_game["GameTime"],
            "HomeAway": each_game["HomeAway"],
            "OpponentTeamID": each_game["OpponentTeamID"],
            "OpponentUniversity": each_game["OpponentUniversity"],
            "OpponentTeam": each_game["OpponentTeam"],
            "StadiumName": each_game["StadiumName"],
            "StadiumCity": each_game["StadiumCity"],
            "StadiumState": each_game["StadiumState"],
            "TeamScore": each_game["TeamScore"],
            "OpponentScore": each_game["OpponentScore"],
            "WeeklyGamesOfInterestID": each_game["WeeklyGamesOfInterestID"]
        })
    return game_list
