import pymssql
from get_db_connection import get_db_connection
def get_weeks():
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Fetch every week of games of interest (oldest first)
        cursor.execute("execute procGetWeeks")
        weeks = cursor.fetchall() #multiple rows returned (one row per week)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the list of weeks to a list of dictionaries
    week_list = []

    for each_week in weeks:
        week_list.append({
            "WeeklyGamesOfInterestID": each_week["WeeklyGamesOfInterestID"],
            "WeekStartDate": each_week["WeekStartDate"],
            "WeekEndDate": each_week["WeekEndDate"],
            "NumberOfGames": each_week["NumberOfGames"]
        })
    return week_list
