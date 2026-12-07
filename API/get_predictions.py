import pymssql
from get_db_connection import get_db_connection
def get_predictions(app_user_id:int = None, week_start_date:str = None):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Fetch predictions and how they turned out (both filters are optional)
        cursor.execute("execute procGetPredictions @appUserID = %s, @weekStartDate = %s",
            (app_user_id, week_start_date))
        predictions = cursor.fetchall() #multiple rows returned (one row per prediction)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the list of predictions to a list of dictionaries
    #(PredictionResult is 'Correct', 'Incorrect' or 'Pending' until the game has a score)
    prediction_list = []

    for each_prediction in predictions:
        prediction_list.append({
            "GamePredictionID": each_prediction["GamePredictionID"],
            "AppUserID": each_prediction["AppUserID"],
            "FirstName": each_prediction["FirstName"],
            "LastName": each_prediction["LastName"],
            "AppUserEmail": each_prediction["AppUserEmail"],
            "WeekStartDate": each_prediction["WeekStartDate"],
            "GameID": each_prediction["GameID"],
            "GameDate": each_prediction["GameDate"],
            "GameTime": each_prediction["GameTime"],
            "HomeUniversity": each_prediction["HomeUniversity"],
            "HomeScore": each_prediction["HomeScore"],
            "AwayUniversity": each_prediction["AwayUniversity"],
            "AwayScore": each_prediction["AwayScore"],
            "PredictedWinnerTeamID": each_prediction["PredictedWinnerTeamID"],
            "PredictedWinner": each_prediction["PredictedWinner"],
            "PredictedMargin": each_prediction["PredictedMargin"],
            "WinnerTeamID": each_prediction["WinnerTeamID"],
            "ActualWinner": each_prediction["ActualWinner"],
            "ActualMargin": each_prediction["ActualMargin"],
            "PredictionResult": each_prediction["PredictionResult"],
            "PredictionDateTime": each_prediction["PredictionDateTime"]
        })
    return prediction_list
