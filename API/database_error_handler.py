import pymssql
from fastapi import Request
from fastapi.responses import JSONResponse

#Errors that mean the database could not be reached (an Azure SQL database that is paused
#or waking up returns 40613)
CONNECTION_ERRORS = (40613, 20002, 20009)

#Errors from a unique constraint (for example, an email that is already registered)
DUPLICATE_ERRORS = (2627, 2601)

def database_error_message(error:pymssql.Error):
    #pymssql errors carry (error number, b'message.DB-Lib error message ...')
    details = error.args
    if len(details) == 1 and isinstance(details[0], tuple):
        details = details[0]
    if len(details) == 2 and isinstance(details[0], int):
        number, message = details
        if isinstance(message, bytes):
            message = message.decode(errors="replace")
        #keep only the SQL Server message, not the driver's text after it
        return number, message.split("DB-Lib error message")[0].strip()
    return None, str(error)

async def database_error_handler(request:Request, error:pymssql.Error):
    number, message = database_error_message(error)

    if number is not None and number >= 50000:
        #raised by a stored procedure with throw: a message meant for the user
        status_code = 400
    elif number in DUPLICATE_ERRORS:
        status_code = 409
    elif number in CONNECTION_ERRORS:
        status_code = 503
        message = "The database is not available right now (it may be waking up). Try again in a minute."
    else:
        status_code = 500

    #The UI shows "detail" to the user
    return JSONResponse(status_code=status_code, content={"detail": message, "error_number": number})
