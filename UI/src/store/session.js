import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// The signed-in user, as returned by /authenticate_user:
// { AppUserID, FirstName, LastName, AppUserEmail, AppUserRole: 'User' | 'Admin' }
// Saved in localStorage so a page refresh keeps you signed in.
// Note: the API has no tokens, so hiding admin pages is a UI convenience, not security.
export const useSession = create(
  persist(
    (set) => ({
      user: null,
      signIn: (user) => set({ user }),
      signOut: () => set({ user: null }),
    }),
    { name: 'gridiron-picks-session' },
  ),
);

export const homePathFor = (user) => (user?.AppUserRole === 'Admin' ? '/admin/weeks' : '/my-teams');
