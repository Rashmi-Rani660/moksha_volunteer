import { useEffect, useState } from 'react';

export type ToggleKey =
  | 'taskUpdates'
  | 'deadlines'
  | 'managerComments'
  | 'announcements'
  | 'expenses'
  | 'location'
  | 'autoUpload';

export interface AppSettings {
  toggles: Record<ToggleKey, boolean>;
}

let current: AppSettings = {
  toggles: {
    taskUpdates: true,
    deadlines: true,
    managerComments: true,
    announcements: true,
    expenses: false,
    location: true,
    autoUpload: true,
  },
};

const listeners = new Set<(settings: AppSettings) => void>();

const update = (next: AppSettings) => {
  current = next;
  listeners.forEach(listener => listener(current));
};

export const setToggle = (key: ToggleKey, value: boolean) =>
  update({ ...current, toggles: { ...current.toggles, [key]: value } });

/** Settings chosen on the System Settings screen; kept while the app is open. */
export const useAppSettings = (): AppSettings => {
  const [settings, setSettings] = useState(current);
  useEffect(() => {
    listeners.add(setSettings);
    setSettings(current);
    return () => {
      listeners.delete(setSettings);
    };
  }, []);
  return settings;
};
