import pymssql
from get_db_connection import get_db_connection
def get_team_roster(team_id:int, roster_year:int = None):
    connection = get_db_connection()
    cursor = connection.cursor(as_dict=True)

    try:
        #Fetch the team's roster (no year = the latest season)
        cursor.execute("execute procGetTeamRoster @teamID = %s, @rosterYear = %s",
            (team_id, roster_year))
        players = cursor.fetchall() #multiple rows returned (one row per player)
    finally:
        #Close the cursor and connection (runs even if the procedure raises an error)
        cursor.close()
        connection.close()

    #Every row repeats the team, its record and its coach
    first = players[0]
    roster = {
        "TeamID": first["TeamID"],
        "UniversityName": first["UniversityName"],
        "TeamName": first["TeamName"],
        "ConferenceName": first["ConferenceName"],
        "RosterYear": first["RosterYear"],
        "SeasonWins": first["SeasonWins"],
        "SeasonLosses": first["SeasonLosses"],
        "SeasonTies": first["SeasonTies"],
        "CoachName": first["CoachName"],
        "Players": []
    }

    for each_player in players:
        if each_player["PlayerID"] is None:
            continue #no roster for that season
        roster["Players"].append({
            "PlayerID": each_player["PlayerID"],
            "PlayerName": each_player["PlayerName"],
            "PositionName": each_player["PositionName"]
        })
    return roster
