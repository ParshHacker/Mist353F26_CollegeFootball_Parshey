import pymssql
from get_db_connection import get_db_connection
def assign_game_to_week(weekly_games_of_interest_id:int, game_id:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Add the game to the week (the procedure raises an error if the week is full
        #or the game is not played that week)
        cursor.execute("execute procAssignGameToWeek @weeklyGamesOfInterestID = %s, @gameID = %s",
            (weekly_games_of_interest_id, game_id))

        #Save the changes
        connection.commit()
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    return {"WeeklyGamesOfInterestID": weekly_games_of_interest_id, "GameID": game_id}
