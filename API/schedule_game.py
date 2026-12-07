import pymssql
from datetime import date
from get_db_connection import get_db_connection
def schedule_game(home_team_id:int, away_team_id:int, game_date:date, game_start_time:str, stadium_id:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Schedule the game; the new GameID comes back through the output parameter
        cursor.execute("""
            declare @gameID int;
            declare @message nvarchar(255);
            execute procScheduleGame @homeTeamID = %s, @awayTeamID = %s, @gameDate = %s,
                @gameStartTime = %s, @stadiumID = %s, @gameID = @gameID output, @message = @message output;
            select @gameID as GameID, @message as Message;
            """, (home_team_id, away_team_id, game_date, game_start_time, stadium_id))
        result = cursor.fetchone() #single row returned

        #Save the changes
        connection.commit()
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    return {"GameID": result["GameID"], "Message": result["Message"]}
