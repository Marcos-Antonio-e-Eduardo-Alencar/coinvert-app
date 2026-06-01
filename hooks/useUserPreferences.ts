import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_PREFERENCES,
  loadPreferences,
  savePreferences,
  UserPreferences,
} from "@/services/storage";

export function useUserPreferences() {
  const [preferences, setPreferencesState] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [loadingPreferences, setLoadingPreferences] = useState(true);

  const refreshPreferences = useCallback(async () => {
    setLoadingPreferences(true);
    const loaded = await loadPreferences();
    setPreferencesState(loaded);
    setLoadingPreferences(false);
    return loaded;
  }, []);

  useEffect(() => {
    refreshPreferences();
  }, [refreshPreferences]);

  const setPreferences = useCallback(async (next: UserPreferences) => {
    setPreferencesState(next);
    await savePreferences(next);
  }, []);

  return { preferences, setPreferences, refreshPreferences, loadingPreferences };
}
