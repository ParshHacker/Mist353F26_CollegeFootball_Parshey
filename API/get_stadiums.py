import pymssql
from get_db_connection import get_db_connection
def get_stadiums():
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Fetch every stadium (used when scheduling a game)
        cursor.execute("execute procGetStadiums")
        stadiums = cursor.fetchall() #multiple rows returned (one row per stadium)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the list of stadiums to a list of dictionaries
    stadium_list = []

    for each_stadium in stadiums:
        stadium_list.append({
            "StadiumID": each_stadium["StadiumID"],
            "StadiumName": each_stadium["StadiumName"],
            "StadiumCity": each_stadium["StadiumCity"],
            "StadiumState": each_stadium["StadiumState"],
            "StadiumCapacity": each_stadium["StadiumCapacity"],
            "TypeOfField": each_stadium["TypeOfField"]
        })
    return stadium_list
