import pymssql
from get_db_connection import get_db_connection
def get_weekly_leaderboard(week_start_date:str = None):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #No week asked for: use the current week (the week happening now, or the next one coming up)
        if week_start_date is None:
            cursor.execute("select dbo.fnCurrentWeekStartDate() as WeekStartDate")
            week_start_date = cursor.fetchone()["WeekStartDate"]

        #Fetch the predictors ranked by correct predictions for the week
        cursor.execute("execute procGetWeeklyLeaderboard @weekStartDate = %s", (week_start_date,))
        leaders = cursor.fetchall() #multiple rows returned (one row per predictor)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the list of predictors to a list of dictionaries
    leader_list = []

    for each_leader in leaders:
        leader_list.append({
            "LeaderboardRank": each_leader["LeaderboardRank"],
            "AppUserID": each_leader["AppUserID"],
            "FirstName": each_leader["FirstName"],
            "LastName": each_leader["LastName"],
            "NumberOfCorrectPredictions": each_leader["NumberOfCorrectPredictions"],
            "PredictionsMade": each_leader["PredictionsMade"],
            "GamesFinal": each_leader["GamesFinal"],
            "MarginPointsOff": each_leader["MarginPointsOff"]
        })
    return {"WeekStartDate": week_start_date, "Leaders": leader_list}
