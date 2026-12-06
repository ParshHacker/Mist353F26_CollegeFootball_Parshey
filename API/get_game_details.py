import pymssql
from get_db_connection import get_db_connection
def get_game_details(game_id:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Fetch one game (the procedure raises an error if the game does not exist)
        cursor.execute("execute procGetGameDetails @gameID = %s",
            (game_id, ))
        game = cursor.fetchone() #single row returned
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the game to a dictionary (GameStatus is 'Final' or 'Scheduled')
    return {
        "GameID": game["GameID"],
        "GameDate": game["GameDate"],
        "GameTime": game["GameTime"],
        "GameStatus": game["GameStatus"],
        "HomeTeamID": game["HomeTeamID"],
        "HomeUniversity": game["HomeUniversity"],
        "HomeTeam": game["HomeTeam"],
        "HomeScore": game["HomeScore"],
        "AwayTeamID": game["AwayTeamID"],
        "AwayUniversity": game["AwayUniversity"],
        "AwayTeam": game["AwayTeam"],
        "AwayScore": game["AwayScore"],
        "WinnerTeamID": game["WinnerTeamID"],
        "Winner": game["Winner"],
        "WinningMargin": game["WinningMargin"],
        "StadiumName": game["StadiumName"],
        "StadiumCity": game["StadiumCity"],
        "StadiumState": game["StadiumState"],
        "GameOfInterestWeek": game["GameOfInterestWeek"]
    }
