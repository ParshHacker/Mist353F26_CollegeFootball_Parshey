import pymssql
from get_db_connection import get_db_connection
def authenticate_user(app_user_email:str, app_user_password:str):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Check the email and password (the procedure raises an error if they don't match)
        cursor.execute("execute procAuthenticateUser @appUserEmail = %s, @appUserPassword = %s",
            (app_user_email, app_user_password))
        user = cursor.fetchone() #single row returned
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Convert the user to a dictionary (the password is never returned)
    return {
        "AppUserID": user["AppUserID"],
        "FirstName": user["FirstName"],
        "LastName": user["LastName"],
        "AppUserEmail": user["AppUserEmail"],
        "AppUserRole": user["AppUserRole"]
    }
