-- Upgrade a database that was created with the earlier CreateTables.sql.
-- Adds what the app needs without dropping any tables, so the loaded teams, games and
-- rosters stay in place. Safe to run more than once.
-- After this, run ProgrammingObjects.sql.

if object_id('WeeklyGamesOfInterest', 'U') is null
create table WeeklyGamesOfInterest(
    WeeklyGamesOfInterestID INT NOT NULL IDENTITY(1,1),
    WeekStartDate Date,
    constraint PK_WeeklyGamesOfInterest PRIMARY KEY (WeeklyGamesOfInterestID),
    constraint UQ_WeeklyGamesOfInterest UNIQUE (WeekStartDate)
);

go

if col_length('Game', 'WeeklyGamesOfInterestID') is null
alter table Game add WeeklyGamesOfInterestID INT NULL
    constraint FK_Game_WeeklyGamesOfInterest FOREIGN KEY REFERENCES WeeklyGamesOfInterest(WeeklyGamesOfInterestID);

go

if object_id('WRStats', 'U') is null
create table WRStats(
    WRStatsId int not null,
    Receptions int not null default 0,
    ReceivingYards int not null default 0,
    ReceivingTouchdowns int not null default 0,
    LongestReception int not null default 0,
    Fumbles int not null default 0,
    constraint PK_WRStats primary key (WRStatsId),
    constraint FK_WRStats_PlayerStats foreign key (WRStatsId)
        references PlayerStats(PlayerStatsID)
);

go

if object_id('GamePrediction', 'U') is null
create table GamePrediction (
    GamePredictionID INT NOT NULL IDENTITY(1,1),
    GameID INT NOT NULL,
    AppUserID INT NOT NULL,
    PredictedWinnerTeamID INT NOT NULL,
    PredictedMargin INT NOT NULL,
    PredictionDateTime DATETIME NOT NULL DEFAULT GETDATE(),
    constraint PK_GamePrediction PRIMARY KEY (GamePredictionID),
    constraint UQ_GamePrediction UNIQUE (GameID, AppUserID),
    constraint FK_GamePrediction_Game FOREIGN KEY (GameID) REFERENCES Game(GameID),
    constraint FK_GamePrediction_AppUser FOREIGN KEY (AppUserID) REFERENCES AppUser(AppUserID),
    constraint FK_GamePrediction_PredictedWinnerTeam FOREIGN KEY (PredictedWinnerTeamID) REFERENCES Team(TeamID)
);

go
