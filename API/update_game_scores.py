import pymssql
from get_db_connection import get_db_connection
def update_game_scores(game_id:int, home_score:int, away_score:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Save the scores; the procedure also sets the winner and re-scores that week's predictions
        cursor.execute("execute procUpdateGameScores @gameID = %s, @homeTeamScore = %s, @awayTeamScore = %s",
            (game_id, home_score, away_score))

        #Save the changes
        connection.commit()
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error;
        #the error itself goes back to the caller as an HTTP error, not as a success)
        cursor.close()
        connection.close()

    return {
        "status_message": "Game updated successfully.",
        "GameID": game_id,
        "HomeScore": home_score,
        "AwayScore": away_score
    }
