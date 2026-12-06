import pymssql
from get_db_connection import get_db_connection
def make_prediction(app_user_id:int, game_id:int, predicted_winner_team_id:int, predicted_margin:int):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Add or change the prediction (the procedure raises an error once the game has kicked off)
        cursor.execute("""execute procMakePrediction @appUserID = %s, @gameID = %s,
            @predictedWinnerTeamID = %s, @predictedMargin = %s""",
            (app_user_id, game_id, predicted_winner_team_id, predicted_margin))
        prediction = cursor.fetchone() #single row returned

        #Save the changes
        connection.commit()
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    return {
        "GamePredictionID": prediction["GamePredictionID"],
        "GameID": prediction["GameID"],
        "AppUserID": prediction["AppUserID"],
        "PredictedWinnerTeamID": prediction["PredictedWinnerTeamID"],
        "PredictedMargin": prediction["PredictedMargin"],
        "PredictionDateTime": prediction["PredictionDateTime"]
    }
