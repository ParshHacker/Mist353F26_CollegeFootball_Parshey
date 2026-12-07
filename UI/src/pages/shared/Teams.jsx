import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { getAllTeams } from '../../api/endpoints.js';
import { useAsync } from '../../lib/useAsync.js';
import { useFavorites } from '../../lib/useFavorites.js';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import StarButton from '../../components/StarButton.jsx';
import { EmptyState, ErrorState, Skeleton } from '../../components/States.jsx';
import './Teams.css';

export default function Teams() {
  const teams = useAsync(() => getAllTeams(), []);
  const { favorites, favoriteIds, toggle } = useFavorites();
  // Wait for the favorites too: otherwise "Your teams" appears a moment later and pushes
  // every tile down. If they fail, the teams still show (just without stars).
  const loading = !teams.data || (!favorites.data && !favorites.error);
  const [conference, setConference] = useState('All');
  const [search, setSearch] = useState('');

  const conferences = useMemo(
    () => [...new Set((teams.data ?? []).map((team) => team.ConferenceName))].sort(),
    [teams.data],
  );

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (teams.data ?? []).filter(
      (team) =>
        (conference === 'All' || team.ConferenceName === conference) &&
        (!query ||
          team.UniversityName.toLowerCase().includes(query) ||
          team.TeamName.toLowerCase().includes(query)),
    );
  }, [teams.data, conference, search]);

  const favoritesShown = visible.filter((team) => favoriteIds.has(team.TeamID));
  const byConference = conferences
    .map((name) => ({ name, teams: visible.filter((team) => team.ConferenceName === name) }))
    .filter((group) => group.teams.length > 0);

  const tile = (team) => (
    <li key={team.TeamID}>
      <Link to={`/teams/${team.TeamID}`} className="team-tile">
        <span className="team-tile-text">
          <span className="team-tile-name">{team.UniversityName}</span>
          <span className="team-tile-mascot">{team.TeamName}</span>
        </span>
        <StarButton
          active={favoriteIds.has(team.TeamID)}
          teamName={team.UniversityName}
          onToggle={() => toggle(team)}
        />
      </Link>
    </li>
  );

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-text">
          <h1>Teams</h1>
          <p>Star the teams you follow. Open a team for its schedule, roster and results.</p>
        </div>
      </div>

      <div className="toolbar">
        <label className="visually-hidden" htmlFor="team-search">
          Search teams
        </label>
        <input
          id="team-search"
          className="input teams-search"
          type="search"
          placeholder="Search teams"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {/* Shown from the start (just "All" until the teams load), so its row never pops in */}
        <SegmentedControl
          label="Conference"
          size="sm"
          className="teams-filter"
          value={conference}
          onChange={setConference}
          options={['All', ...conferences].map((name) => ({ value: name, label: name }))}
        />
      </div>

      {teams.error ? (
        <div className="card">
          <ErrorState error={teams.error} onRetry={teams.reload} />
        </div>
      ) : loading ? (
        <ul className="team-grid" aria-busy="true">
          {Array.from({ length: 12 }, (_, index) => (
            <li key={index} className="team-tile">
              <span className="team-tile-text">
                <Skeleton width="60%" height={14} />
                <Skeleton width="40%" height={11} style={{ marginTop: 6 }} />
              </span>
            </li>
          ))}
        </ul>
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState title="No teams match">Try a different name or conference.</EmptyState>
        </div>
      ) : (
        <>
          {favoritesShown.length > 0 && (
            <section>
              <div className="section-title">
                <h2>Your teams</h2>
                <span className="muted num">{favoritesShown.length}</span>
              </div>
              <ul className="team-grid">{favoritesShown.map(tile)}</ul>
            </section>
          )}
          {byConference.map((group) => (
            <section key={group.name}>
              <div className="section-title">
                <h2>{group.name}</h2>
                <span className="muted num">{group.teams.length} teams</span>
              </div>
              <ul className="team-grid">{group.teams.map(tile)}</ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}
