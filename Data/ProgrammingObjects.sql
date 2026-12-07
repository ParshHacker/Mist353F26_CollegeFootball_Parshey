-- 1. Actions for WeeklyPredictionResults
/*
declare @StartDate Date;

select U.AppUserID, U.FirstName, U.LastName, U.AppUserEmail, max(WPR.NumberOfCorrectPredictions)
from WeeklyPredictionResults WPR join AppUser U
	on WPR.AppUserID = U.AppUserID
where WPR.StartDate = @StartDate
--where getdate() between WPR.StartDate and dateadd(day, 6, WPR.StartDate)
group by U.AppUserID, U.FirstName, U.LastName, U.AppUserEmail;

-- stored procedure
-- SQL + Transact-SQL
*/

go

create or alter procedure procGetAllTeamsInAConference
(
	@ConferenceName nvarchar(50)
)
as
begin
	select UniversityName, TeamName
	from Conference C inner join Team T
		on T.ConferenceID = C.ConferenceID
	where ConferenceName = @ConferenceName;
end;

-- execute procGetAllTeamsInAConference @ConferenceName = 'Big 12';
go

-- Optionality for user input
create or alter procedure procGetAllTeamsByConference
(
	@ConferenceName nvarchar(50) = null
)
as
begin
	-- TeamID lets the UI link a team to its schedule, roster and favorites;
	-- StadiumID is the team's home stadium (the default when scheduling a home game)
	select T.TeamID, ConferenceName, UniversityName, TeamName, T.StadiumID
	from Conference C inner join Team T
		on T.ConferenceID = C.ConferenceID
	--where @ConferenceName is null or ConferenceName = @ConferenceName;
	where ConferenceName = IsNull(@ConferenceName, ConferenceName)
	order by ConferenceName, UniversityName;
end;

/*
	execute procGetAllTeamsByConference @ConferenceName = 'Big 12';
	execute procGetAllTeamsByConference;
*/

GO

create or alter procedure procScheduleGame
(
	@homeTeamID int, @awayTeamID int, @gameDate date, 
		@gameStartTime time, @stadiumID int, @gameID int output, @message nvarchar(1000) output
)
as
begin

	begin try	
		insert into Game(homeTeamID, awayTeamID, gameDate,
			gametime, stadiumID)
		values(@homeTeamID, @awayTeamID, @gameDate,
			@gameStartTime, @stadiumID);
		
		set @gameID = SCOPE_IDENTITY();
		set @message = 'Game scheduled successfully.';
	end try

	begin catch
		if error_message() like '%UQ[_]Game%' 
		begin
			set @message = 'Game already scheduled for this time.';
			set @gameID = -1;
		end
	end catch

end;
/*
declare @gameID int, @message nvarchar(1000);
execute procScheduleGame @homeTeamID = 5, @awayTeamID = 6, @gameDate = '2026-12-14', @gameStartTime = '19:00:00', 
	@stadiumID = 1, @gameID = @gameID output, @message = @message output;
print @gameID;
print @message;

select * from Team;
select * from Game;
*/

go

-- RefreshWeeklyPredictionResults
-- Recounts every predictor's correct picks for one week of games of interest.
-- Called whenever a prediction is made or a game in that week gets a score.
create or alter procedure procRefreshWeeklyPredictionResults
(
	@weeklyGamesOfInterestID int
)
as
begin
	set nocount on;
	set xact_abort on; -- any error undoes the whole refresh

	declare @weekStartDate date = (select WeekStartDate from WeeklyGamesOfInterest
		where WeeklyGamesOfInterestID = @weeklyGamesOfInterestID);

	begin transaction;

	-- start the week over, then count again from the predictions
	delete from WeeklyPredictionResults
	where StartDate = @weekStartDate;

	-- a prediction is correct when the predicted winner won (a tie has no winner)
	insert into WeeklyPredictionResults (StartDate, NumberOfCorrectPredictions, AppUserID)
	select @weekStartDate,
		sum(case when GP.PredictedWinnerTeamID = G.WinnerTeamID then 1 else 0 end),
		GP.AppUserID
	from GamePrediction GP inner join Game G
		on GP.GameID = G.GameID
	where G.WeeklyGamesOfInterestID = @weeklyGamesOfInterestID
	group by GP.AppUserID;

	commit transaction;
end;
/*
execute procRefreshWeeklyPredictionResults @weeklyGamesOfInterestID = 1;
select * from WeeklyPredictionResults;
*/

go

-- UpdateGameScores
create or alter procedure procUpdateGameScores
(
	@gameID int, @homeTeamScore int, @awayTeamScore int
)
as
begin
	if not exists (select 1 from Game where GameID = @gameID)
		throw 50010, 'Game not found.', 1;

	if @homeTeamScore < 0 or @awayTeamScore < 0
		throw 50011, 'Scores cannot be negative.', 1;

	-- the winner is the team with the higher score (no winner when tied)
	update Game
	set HomeScore = @homeTeamScore, AwayScore = @awayTeamScore,
		WinnerTeamID = case when @homeTeamScore > @awayTeamScore then HomeTeamID
							when @awayTeamScore > @homeTeamScore then AwayTeamID
							else null end
	where GameID = @gameID;

	-- a game of interest changes that week's prediction results
	declare @weeklyGamesOfInterestID int = (select WeeklyGamesOfInterestID from Game where GameID = @gameID);

	if @weeklyGamesOfInterestID is not null
		execute procRefreshWeeklyPredictionResults @weeklyGamesOfInterestID = @weeklyGamesOfInterestID;
end;
/*
execute procUpdateGameScores @gameID = 674, @homeTeamScore = 28, @awayTeamScore = 21;
select * from Game order by gameID desc;
*/

go

-- Delete
create or alter procedure procRemoveFavoriteTeam
(
	@AppUserID int, @TeamID int
)
as
begin
	delete from AppUserTeam
	where AppUserID = @AppUserID and TeamID = @TeamID;
end;
/*
execute procRemoveFavoriteTeam @AppUserID = 1, @TeamID = 1;
*/

go

-- RegisterUser
create or alter procedure procRegisterUser
(
	@firstName nvarchar(50), @lastName nvarchar(50),
	@appUserEmail nvarchar(50), @appUserPassword nvarchar(50),
	@appUserRole nvarchar(50) = 'User', @appUserID int output
)
as
begin
	insert into AppUser (FirstName, LastName, AppUserEmail, AppUserPassword, AppUserRole)
	values (trim(@firstName), trim(@lastName), trim(@appUserEmail), @appUserPassword, @appUserRole);

	set @appUserID = SCOPE_IDENTITY();
end;
/*
declare @appUserID int;
execute procRegisterUser @firstName = 'Pat', @lastName = 'Smith',
	@appUserEmail = 'pat.smith@example.com', @appUserPassword = 'Passw0rd!',
	@appUserID = @appUserID output;
print @appUserID;
*/

go

-- AuthenticateUser
create or alter procedure procAuthenticateUser
(
	@appUserEmail nvarchar(50), @appUserPassword nvarchar(50)
)
as
begin
	-- both the email and the password must match; the password match is case-sensitive
	if not exists (select 1 from AppUser
		where AppUserEmail = trim(@appUserEmail)
			and AppUserPassword = @appUserPassword collate Latin1_General_100_CS_AS)
		throw 50001, 'Invalid email or password.', 1;

	select AppUserID, FirstName, LastName, AppUserEmail, AppUserRole
	from AppUser
	where AppUserEmail = trim(@appUserEmail);
end;
/*
execute procAuthenticateUser @appUserEmail = 'pat.smith@example.com', @appUserPassword = 'Passw0rd!';
*/

go

-- AddFavoriteTeam (InterestedIn)
create or alter procedure procAddFavoriteTeam
(
	@appUserID int, @teamID int
)
as
begin
	-- already a favorite: nothing to do
	if exists (select 1 from AppUserTeam where AppUserID = @appUserID and TeamID = @teamID)
	begin
		return;
	end;

	insert into AppUserTeam (AppUserID, TeamID)
	values (@appUserID, @teamID);
end;
/*
execute procAddFavoriteTeam @appUserID = 1, @teamID = 1;
select * from AppUserTeam where AppUserID = 1;
*/

go

-- GetFavoriteTeams (UI: show which teams a user follows)
create or alter procedure procGetFavoriteTeams
(
	@appUserID int
)
as
begin
	select T.TeamID, T.UniversityName, T.TeamName, C.ConferenceName
	from AppUserTeam AUT
		inner join Team T on AUT.TeamID = T.TeamID
		inner join Conference C on T.ConferenceID = C.ConferenceID
	where AUT.AppUserID = @appUserID
	order by T.UniversityName;
end;
/*
execute procGetFavoriteTeams @appUserID = 1;
*/

go

-- GetTeamSchedule
create or alter procedure procGetTeamSchedule
(
	@teamID int
)
as
begin
		-- view every game from the selected team's side
		select G.GameID, G.GameDate, G.GameTime,
			case when G.HomeTeamID = @teamID then 'Home' else 'Away' end as HomeAway,
			OT.TeamID as OpponentTeamID,
			OT.UniversityName as OpponentUniversity, OT.TeamName as OpponentTeam,
			G.WeeklyGamesOfInterestID,
			S.StadiumName, S.StadiumCity, S.StadiumState,
			case when G.HomeTeamID = @teamID then G.HomeScore else G.AwayScore end as TeamScore,
			case when G.HomeTeamID = @teamID then G.AwayScore else G.HomeScore end as OpponentScore
		from Game G
			inner join Team OT on OT.TeamID =
				case when G.HomeTeamID = @teamID then G.AwayTeamID else G.HomeTeamID end
			inner join Stadium S on G.StadiumID = S.StadiumID
		where (G.HomeTeamID = @teamID or G.AwayTeamID = @teamID)
	    order by GameDate, GameTime;
end;
/*
execute procGetTeamSchedule @teamID = 1;
*/

go

-- GetGameResults (every game the team has played, newest first, with the winner and margin)
create or alter procedure procGetGameResults
(
	@teamID int
)
as
begin
	select G.GameID, G.GameDate, G.GameTime,
		HT.UniversityName as HomeUniversity, HT.TeamName as HomeTeam, G.HomeScore,
		AwT.UniversityName as AwayUniversity, AwT.TeamName as AwayTeam, G.AwayScore,
		isnull(WT.TeamName, 'Tie') as Winner,
		abs(G.HomeScore - G.AwayScore) as WinningMargin,
		S.StadiumName, S.StadiumCity, S.StadiumState
	from Game G
		inner join Team HT on G.HomeTeamID = HT.TeamID
		inner join Team AwT on G.AwayTeamID = AwT.TeamID
		inner join Stadium S on G.StadiumID = S.StadiumID
		left join Team WT on G.WinnerTeamID = WT.TeamID
	where (G.HomeTeamID = @teamID or G.AwayTeamID = @teamID)
		-- a result needs both scores; games not played yet are on the schedule instead
		and G.HomeScore is not null and G.AwayScore is not null
	order by G.GameDate desc, G.GameTime desc;
end;
/*
execute procGetGameResults @teamID = 1;
*/

go

-- GetGameDetails (one game: the final score, or 'Scheduled' if it has not been played)
create or alter procedure procGetGameDetails
(
	@gameID int
)
as
begin
	if not exists (select 1 from Game where GameID = @gameID)
		throw 50012, 'Game not found.', 1;

	select G.GameID, G.GameDate, G.GameTime,
		G.HomeTeamID, HT.UniversityName as HomeUniversity, HT.TeamName as HomeTeam, G.HomeScore,
		G.AwayTeamID, AwT.UniversityName as AwayUniversity, AwT.TeamName as AwayTeam, G.AwayScore,
		case when G.HomeScore is null or G.AwayScore is null then 'Scheduled' else 'Final' end as GameStatus,
		G.WinnerTeamID,
		case when G.HomeScore is null or G.AwayScore is null then null
			else isnull(WT.TeamName, 'Tie') end as Winner,
		abs(G.HomeScore - G.AwayScore) as WinningMargin,
		S.StadiumName, S.StadiumCity, S.StadiumState,
		W.WeekStartDate as GameOfInterestWeek
	from Game G
		inner join Team HT on G.HomeTeamID = HT.TeamID
		inner join Team AwT on G.AwayTeamID = AwT.TeamID
		inner join Stadium S on G.StadiumID = S.StadiumID
		left join Team WT on G.WinnerTeamID = WT.TeamID
		left join WeeklyGamesOfInterest W on G.WeeklyGamesOfInterestID = W.WeeklyGamesOfInterestID
	where G.GameID = @gameID;
end;
/*
execute procGetGameDetails @gameID = 1;
*/

go

------------------------------------------------------------------------------------------
-- Weekly games of interest, predictions and the leaderboard
------------------------------------------------------------------------------------------

-- EasternNow: the current date and time in Eastern time.
-- Kickoff times are stored in Eastern time, but the Azure SQL server clock runs on UTC.
create or alter function fnEasternNow()
returns datetime
as
begin
	return cast(sysdatetimeoffset() at time zone 'Eastern Standard Time' as datetime);
end;
/*
select dbo.fnEasternNow();
*/

go

-- CurrentWeekStartDate: the week to show when none is asked for.
-- The week happening now, otherwise the next week coming up, otherwise the most recent week.
-- A week covers 7 days, starting on its WeekStartDate.
create or alter function fnCurrentWeekStartDate()
returns date
as
begin
	declare @today date = cast(dbo.fnEasternNow() as date);

	return coalesce(
		(select max(WeekStartDate) from WeeklyGamesOfInterest
			where @today between WeekStartDate and dateadd(day, 6, WeekStartDate)),
		(select min(WeekStartDate) from WeeklyGamesOfInterest where WeekStartDate > @today),
		(select max(WeekStartDate) from WeeklyGamesOfInterest));
end;
/*
select dbo.fnCurrentWeekStartDate();
*/

go

-- GetWeeks: every week of games of interest, with how many games it has
create or alter procedure procGetWeeks
as
begin
	select W.WeeklyGamesOfInterestID, W.WeekStartDate,
		dateadd(day, 6, W.WeekStartDate) as WeekEndDate,
		count(G.GameID) as NumberOfGames
	from WeeklyGamesOfInterest W left join Game G
		on G.WeeklyGamesOfInterestID = W.WeeklyGamesOfInterestID
	group by W.WeeklyGamesOfInterestID, W.WeekStartDate
	order by W.WeekStartDate;
end;
/*
execute procGetWeeks;
*/

go

-- CreateWeeklyGamesOfInterest (Admin)
create or alter procedure procCreateWeeklyGamesOfInterest
(
	@weekStartDate date, @weeklyGamesOfInterestID int output
)
as
begin
	-- weeks cannot overlap, otherwise a game could fall in two weeks
	if exists (select 1 from WeeklyGamesOfInterest
		where abs(datediff(day, WeekStartDate, @weekStartDate)) < 7)
		throw 50030, 'That week overlaps an existing week. Each week covers 7 days from its start date.', 1;

	insert into WeeklyGamesOfInterest (WeekStartDate)
	values (@weekStartDate);

	set @weeklyGamesOfInterestID = SCOPE_IDENTITY();
end;
/*
declare @weeklyGamesOfInterestID int;
execute procCreateWeeklyGamesOfInterest @weekStartDate = '2026-12-01',
	@weeklyGamesOfInterestID = @weeklyGamesOfInterestID output;
print @weeklyGamesOfInterestID;
*/

go

-- AssignGameToWeek (Admin): make a game one of the (at most 5) games of interest for a week
create or alter procedure procAssignGameToWeek
(
	@weeklyGamesOfInterestID int, @gameID int
)
as
begin
	declare @weekStartDate date = (select WeekStartDate from WeeklyGamesOfInterest
		where WeeklyGamesOfInterestID = @weeklyGamesOfInterestID);
	declare @gameDate date, @currentWeekID int;

	select @gameDate = GameDate, @currentWeekID = WeeklyGamesOfInterestID
	from Game
	where GameID = @gameID;

	if @weekStartDate is null
		throw 50040, 'Week not found.', 1;

	if @gameDate is null
		throw 50041, 'Game not found.', 1;

	if @currentWeekID = @weeklyGamesOfInterestID
		throw 50042, 'This game is already a game of interest for this week.', 1;

	if @currentWeekID is not null
		throw 50043, 'This game is already a game of interest for another week.', 1;

	if @gameDate not between @weekStartDate and dateadd(day, 6, @weekStartDate)
		throw 50044, 'This game is not played during this week.', 1;

	if (select count(*) from Game where WeeklyGamesOfInterestID = @weeklyGamesOfInterestID) >= 5
		throw 50045, 'This week already has 5 games of interest.', 1;

	update Game
	set WeeklyGamesOfInterestID = @weeklyGamesOfInterestID
	where GameID = @gameID;
end;
/*
execute procAssignGameToWeek @weeklyGamesOfInterestID = 1, @gameID = 1;
*/

go

-- GetWeeklyGamesOfInterest: a week's games, with the user's own prediction for each game
create or alter procedure procGetWeeklyGamesOfInterest
(
	@weekStartDate date = null,		-- null = the current week
	@appUserID int = null			-- null = no predictions
)
as
begin
	if @weekStartDate is null
		set @weekStartDate = dbo.fnCurrentWeekStartDate();

	-- left joins: a week with no games yet still returns one row (with a null GameID)
	select W.WeeklyGamesOfInterestID, W.WeekStartDate,
		G.GameID, G.GameDate, G.GameTime,
		G.HomeTeamID, HT.UniversityName as HomeUniversity, HT.TeamName as HomeTeam, G.HomeScore,
		G.AwayTeamID, AwT.UniversityName as AwayUniversity, AwT.TeamName as AwayTeam, G.AwayScore,
		G.WinnerTeamID,
		S.StadiumName, S.StadiumCity, S.StadiumState,
		-- predictions close at kickoff, or as soon as a score is entered
		case when G.HomeScore is not null
				or cast(G.GameDate as datetime) + cast(G.GameTime as datetime) <= dbo.fnEasternNow()
			then 1 else 0 end as IsLocked,
		GP.PredictedWinnerTeamID, GP.PredictedMargin,
		case when GP.GamePredictionID is null or G.HomeScore is null or G.AwayScore is null then null
			when GP.PredictedWinnerTeamID = G.WinnerTeamID then 1
			else 0 end as IsCorrect
	from WeeklyGamesOfInterest W
		left join Game G on G.WeeklyGamesOfInterestID = W.WeeklyGamesOfInterestID
		left join Team HT on G.HomeTeamID = HT.TeamID
		left join Team AwT on G.AwayTeamID = AwT.TeamID
		left join Stadium S on G.StadiumID = S.StadiumID
		left join GamePrediction GP on GP.GameID = G.GameID and GP.AppUserID = @appUserID
	where W.WeekStartDate = @weekStartDate
	order by G.GameDate, G.GameTime;
end;
/*
execute procGetWeeklyGamesOfInterest;
execute procGetWeeklyGamesOfInterest @weekStartDate = '2026-12-01', @appUserID = 1;
*/

go

-- MakePrediction: add or change a user's pick (winner and winning margin) for a game of interest
create or alter procedure procMakePrediction
(
	@appUserID int, @gameID int, @predictedWinnerTeamID int, @predictedMargin int
)
as
begin
	set nocount on;

	declare @homeTeamID int, @awayTeamID int, @kickoff datetime,
		@weeklyGamesOfInterestID int, @homeScore int;

	select @homeTeamID = HomeTeamID, @awayTeamID = AwayTeamID,
		@kickoff = cast(GameDate as datetime) + cast(GameTime as datetime),
		@weeklyGamesOfInterestID = WeeklyGamesOfInterestID, @homeScore = HomeScore
	from Game
	where GameID = @gameID;

	if @homeTeamID is null
		throw 50020, 'Game not found.', 1;

	if not exists (select 1 from AppUser where AppUserID = @appUserID)
		throw 50021, 'User not found.', 1;

	if @weeklyGamesOfInterestID is null
		throw 50022, 'Predictions are only open for the weekly games of interest.', 1;

	if @predictedWinnerTeamID not in (@homeTeamID, @awayTeamID)
		throw 50023, 'The predicted winner must be one of the two teams playing.', 1;

	if @predictedMargin < 1
		throw 50024, 'The winning margin must be at least 1 point.', 1;

	if @homeScore is not null or @kickoff <= dbo.fnEasternNow()
		throw 50025, 'This game has kicked off, so predictions are closed.', 1;

	-- one prediction per user per game: change it if it exists, otherwise add it
	if exists (select 1 from GamePrediction where GameID = @gameID and AppUserID = @appUserID)
		update GamePrediction
		set PredictedWinnerTeamID = @predictedWinnerTeamID, PredictedMargin = @predictedMargin,
			PredictionDateTime = getdate()
		where GameID = @gameID and AppUserID = @appUserID;
	else
		insert into GamePrediction (GameID, AppUserID, PredictedWinnerTeamID, PredictedMargin)
		values (@gameID, @appUserID, @predictedWinnerTeamID, @predictedMargin);

	-- puts the predictor on this week's leaderboard
	execute procRefreshWeeklyPredictionResults @weeklyGamesOfInterestID = @weeklyGamesOfInterestID;

	select GamePredictionID, GameID, AppUserID, PredictedWinnerTeamID, PredictedMargin, PredictionDateTime
	from GamePrediction
	where GameID = @gameID and AppUserID = @appUserID;
end;
/*
execute procMakePrediction @appUserID = 1, @gameID = 1, @predictedWinnerTeamID = 1, @predictedMargin = 7;
*/

go

-- GetWeeklyLeaderboard: predictors ranked by correct picks for a week.
-- Ties are broken by MarginPointsOff: how far the predicted margins were from the real
-- margins on the games picked correctly (lower is better).
create or alter procedure procGetWeeklyLeaderboard
(
	@weekStartDate date = null		-- null = the current week
)
as
begin
	if @weekStartDate is null
		set @weekStartDate = dbo.fnCurrentWeekStartDate();

	with PredictionSummary as (
		select GP.AppUserID,
			count(*) as PredictionsMade,
			sum(case when G.HomeScore is not null and G.AwayScore is not null then 1 else 0 end) as GamesFinal,
			sum(case when GP.PredictedWinnerTeamID = G.WinnerTeamID
				then abs(GP.PredictedMargin - abs(G.HomeScore - G.AwayScore)) else 0 end) as MarginPointsOff
		from GamePrediction GP
			inner join Game G on GP.GameID = G.GameID
			inner join WeeklyGamesOfInterest W on G.WeeklyGamesOfInterestID = W.WeeklyGamesOfInterestID
		where W.WeekStartDate = @weekStartDate
		group by GP.AppUserID
	)
	select rank() over (order by WPR.NumberOfCorrectPredictions desc, PS.MarginPointsOff) as LeaderboardRank,
		U.AppUserID, U.FirstName, U.LastName,
		WPR.StartDate as WeekStartDate, WPR.NumberOfCorrectPredictions,
		PS.PredictionsMade, PS.GamesFinal, PS.MarginPointsOff
	from WeeklyPredictionResults WPR
		inner join AppUser U on WPR.AppUserID = U.AppUserID
		inner join PredictionSummary PS on PS.AppUserID = WPR.AppUserID
	where WPR.StartDate = @weekStartDate
	order by LeaderboardRank, U.LastName, U.FirstName;
end;
/*
execute procGetWeeklyLeaderboard;
execute procGetWeeklyLeaderboard @weekStartDate = '2026-12-01';
*/

go

-- GetPredictions (Admin): every prediction and how it turned out, optionally for one predictor or week
create or alter procedure procGetPredictions
(
	@appUserID int = null,			-- null = all predictors
	@weekStartDate date = null		-- null = all weeks
)
as
begin
	select GP.GamePredictionID, U.AppUserID, U.FirstName, U.LastName, U.AppUserEmail,
		W.WeekStartDate, G.GameID, G.GameDate, G.GameTime,
		HT.UniversityName as HomeUniversity, G.HomeScore,
		AwT.UniversityName as AwayUniversity, G.AwayScore,
		GP.PredictedWinnerTeamID, PT.UniversityName as PredictedWinner, GP.PredictedMargin,
		G.WinnerTeamID, WT.UniversityName as ActualWinner,
		abs(G.HomeScore - G.AwayScore) as ActualMargin,
		case when G.HomeScore is null or G.AwayScore is null then 'Pending'
			when GP.PredictedWinnerTeamID = G.WinnerTeamID then 'Correct'
			else 'Incorrect' end as PredictionResult,
		GP.PredictionDateTime
	from GamePrediction GP
		inner join AppUser U on GP.AppUserID = U.AppUserID
		inner join Game G on GP.GameID = G.GameID
		inner join Team HT on G.HomeTeamID = HT.TeamID
		inner join Team AwT on G.AwayTeamID = AwT.TeamID
		inner join Team PT on GP.PredictedWinnerTeamID = PT.TeamID
		left join Team WT on G.WinnerTeamID = WT.TeamID
		left join WeeklyGamesOfInterest W on G.WeeklyGamesOfInterestID = W.WeeklyGamesOfInterestID
	where (@appUserID is null or GP.AppUserID = @appUserID)
		and (@weekStartDate is null or W.WeekStartDate = @weekStartDate)
	order by W.WeekStartDate desc, U.LastName, U.FirstName, G.GameDate, G.GameTime;
end;
/*
execute procGetPredictions;
execute procGetPredictions @appUserID = 1;
*/

go

-- GetTeamRoster: a team's season record, coach and players (no year = the latest season)
create or alter procedure procGetTeamRoster
(
	@teamID int, @rosterYear int = null
)
as
begin
	if not exists (select 1 from Team where TeamID = @teamID)
		throw 50050, 'Team not found.', 1;

	if @rosterYear is null
		set @rosterYear = (select max(RosterYear) from Roster where TeamID = @teamID);

	-- one row per player; the team, record and coach repeat on every row
	select T.TeamID, T.UniversityName, T.TeamName, C.ConferenceName,
		R.RosterYear, R.SeasonWins, R.SeasonLosses, R.SeasonTies,
		(select string_agg(Co.CoachName, ', ')
			from CoachRoster CR inner join Coach Co on CR.CoachID = Co.CoachID
			where CR.RosterID = R.RosterID) as CoachName,
		P.PlayerID, P.PlayerName, Po.PositionName
	from Team T
		inner join Conference C on T.ConferenceID = C.ConferenceID
		left join Roster R on R.TeamID = T.TeamID and R.RosterYear = @rosterYear
		left join PlayerStats PS on PS.RosterID = R.RosterID
		left join Player P on PS.PlayerID = P.PlayerID
		left join PlayerPosition PP on PP.PlayerID = P.PlayerID
		left join Position Po on PP.PositionID = Po.PositionID
	where T.TeamID = @teamID
	order by case Po.PositionName when 'QB' then 1 when 'RB' then 2 when 'WR' then 3 when 'TE' then 4
		when 'OL' then 5 when 'DL' then 6 when 'LB' then 7 when 'CB' then 8 when 'S' then 9
		when 'K' then 10 when 'P' then 11 else 12 end, P.PlayerName;
end;
/*
execute procGetTeamRoster @teamID = 1;
execute procGetTeamRoster @teamID = 1, @rosterYear = 2025;
*/

go

-- GetStadiums (Admin: pick the stadium when scheduling a game)
create or alter procedure procGetStadiums
as
begin
	select StadiumID, StadiumName, StadiumCity, StadiumState, StadiumCapacity, TypeOfField
	from Stadium
	order by StadiumName;
end;
/*
execute procGetStadiums;
*/
