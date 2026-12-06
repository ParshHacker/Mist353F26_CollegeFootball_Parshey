-- Final changes: run this once against your database (it is safe to run again).
-- 1. procGetGameResults now takes a team and returns every game that team has played.
-- 2. procGetGameDetails is the old one-game lookup under a new name (used by the game page).
-- Both are also in ProgrammingObjects.sql, so a full re-run of that file does the same thing.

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
