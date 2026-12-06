import pymssql
from get_db_connection import get_db_connection
def create_weekly_games_of_interest(week_start_date:str):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Create the week; the new WeeklyGamesOfInterestID comes back through the output parameter
        cursor.execute("""
            declare @weeklyGamesOfInterestID int;
            execute procCreateWeeklyGamesOfInterest @weekStartDate = %s,
                @weeklyGamesOfInterestID = @weeklyGamesOfInterestID output;
            select @weeklyGamesOfInterestID as WeeklyGamesOfInterestID;
            """, (week_start_date,))
        result = cursor.fetchone() #single row returned

        #Save the changes
        connection.commit()
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    return {"WeeklyGamesOfInterestID": result["WeeklyGamesOfInterestID"], "WeekStartDate": week_start_date}
