import { useCallback, useEffect, useRef, useState } from 'react';

// Loads data with an async function and re-loads it when `deps` change.
//   const teams = useAsync(() => getAllTeams(), []);
//   teams.loading / teams.error / teams.data / teams.reload() / teams.setData(...)
// reload() keeps the current data on screen while refreshing (no flash of skeletons);
// a change in `deps` clears it, because the old data belongs to something else.
export function useAsync(load, deps) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true });
  const [reloadCount, setReloadCount] = useState(0);
  const lastDepsKey = useRef(null);
  const depsKey = JSON.stringify(deps);

  useEffect(() => {
    let cancelled = false;
    const depsChanged = lastDepsKey.current !== depsKey;
    lastDepsKey.current = depsKey;

    setState((current) => ({
      data: depsChanged ? undefined : current.data,
      error: null,
      loading: true,
    }));

    load().then(
      (data) => !cancelled && setState({ data, error: null, loading: false }),
      (error) => !cancelled && setState((current) => ({ data: current.data, error, loading: false })),
    );

    return () => {
      cancelled = true;
    };
    // `load` is a new function every render; `depsKey` is what decides a reload
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depsKey, reloadCount]);

  const reload = useCallback(() => setReloadCount((count) => count + 1), []);
  const setData = useCallback(
    (update) =>
      setState((current) => ({
        ...current,
        data: typeof update === 'function' ? update(current.data) : update,
      })),
    [],
  );

  return { ...state, reload, setData };
}
