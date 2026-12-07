import { useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { addFavoriteTeam, getFavoriteTeams, removeFavoriteTeam } from '../api/endpoints.js';
import { useSession } from '../store/session.js';
import { useAsync } from './useAsync.js';

// The signed-in user's favorite teams, with an optimistic follow/unfollow toggle:
// the star changes right away and goes back if the API call fails.
export function useFavorites() {
  const appUserId = useSession((s) => s.user.AppUserID);
  const favorites = useAsync(() => getFavoriteTeams(appUserId), [appUserId]);
  const { setData } = favorites;

  const favoriteIds = useMemo(
    () => new Set((favorites.data ?? []).map((team) => team.TeamID)),
    [favorites.data],
  );

  const toggle = useCallback(
    async (team) => {
      const following = favoriteIds.has(team.TeamID);
      setData((current = []) =>
        following
          ? current.filter((t) => t.TeamID !== team.TeamID)
          : [...current, team].sort((a, b) => a.UniversityName.localeCompare(b.UniversityName)),
      );
      try {
        if (following) await removeFavoriteTeam(appUserId, team.TeamID);
        else await addFavoriteTeam(appUserId, team.TeamID);
      } catch (error) {
        setData((current = []) =>
          following ? [...current, team] : current.filter((t) => t.TeamID !== team.TeamID),
        );
        toast.error(`Couldn't update ${team.UniversityName}`, { description: error.message });
      }
    },
    [appUserId, favoriteIds, setData],
  );

  return { favorites, favoriteIds, toggle };
}
