import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import Video from 'react-native-video';
import { audio } from '../../assets';

/** Loudness of the looping soundtrack, 0 to 1. */
const MUSIC_VOLUME = 0.7;

interface BackgroundMusicContextValue {
  /** Whether the soundtrack is switched on. */
  enabled: boolean;
  toggle: () => void;
  /** Begins playback; the first screen that wants music calls this once. */
  start: () => void;
}

const BackgroundMusicContext = createContext<BackgroundMusicContextValue | undefined>(undefined);

/**
 * Plays one looping soundtrack for the whole app once a screen calls `start()`.
 * The player is invisible and lives above the navigator, so it keeps playing across screens.
 */
export const BackgroundMusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [enabled, setEnabled] = useState(true);
  const [started, setStarted] = useState(false);
  const toggle = useCallback(() => setEnabled(prev => !prev), []);
  const start = useCallback(() => setStarted(true), []);
  const value = useMemo(() => ({ enabled, toggle, start }), [enabled, toggle, start]);

  return (
    <BackgroundMusicContext.Provider value={value}>
      {children}
      <Video
        source={audio.background}
        style={styles.player}
        paused={!started || !enabled}
        repeat
        volume={MUSIC_VOLUME}
        controls={false}
        playInBackground={false}
        ignoreSilentSwitch="ignore"
        pointerEvents="none"
      />
    </BackgroundMusicContext.Provider>
  );
};

export const useBackgroundMusic = (): BackgroundMusicContextValue => {
  const context = useContext(BackgroundMusicContext);
  if (!context) {
    throw new Error('useBackgroundMusic must be used inside <BackgroundMusicProvider>');
  }
  return context;
};

const styles = StyleSheet.create({
  player: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
});
