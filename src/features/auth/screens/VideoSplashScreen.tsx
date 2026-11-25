import React, { useCallback, useEffect, useRef } from 'react';
import { Animated, StatusBar, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Video, { OnLoadData } from 'react-native-video';
import { NavigationProp } from '../../../navigation/types';
import { images, videos } from '../../../assets';

/** The intro clip has its own soundtrack; flip this to play it silently. */
const SPLASH_VIDEO_MUTED = false;

/** Give up and move on if the video never reports that it loaded. */
const LOAD_TIMEOUT_MS = 8000;
/** Extra time after the clip's own duration before we stop waiting for onEnd. */
const END_GRACE_MS = 2000;
/** Average colour of the clip's first frame, shown until the player has something to draw. */
const FIRST_FRAME_COLOR = '#9B8C80';

export const VideoSplashScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'VideoSplash'>>();
  const posterOpacity = useRef(new Animated.Value(1)).current;
  const hasLeft = useRef(false);
  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearWatchdog = useCallback(() => {
    if (watchdog.current) {
      clearTimeout(watchdog.current);
      watchdog.current = null;
    }
  }, []);

  const goNext = useCallback(() => {
    if (hasLeft.current) {
      return;
    }
    hasLeft.current = true;
    clearWatchdog();
    navigation.replace('Splash');
  }, [clearWatchdog, navigation]);

  const armWatchdog = useCallback(
    (ms: number) => {
      clearWatchdog();
      watchdog.current = setTimeout(goNext, ms);
    },
    [clearWatchdog, goNext],
  );

  useEffect(() => {
    armWatchdog(LOAD_TIMEOUT_MS);
    return clearWatchdog;
  }, [armWatchdog, clearWatchdog]);

  const handleLoad = useCallback(
    (data: OnLoadData) => armWatchdog(data.duration * 1000 + END_GRACE_MS),
    [armWatchdog],
  );

  const handleReadyForDisplay = useCallback(() => {
    Animated.timing(posterOpacity, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [posterOpacity]);

  return (
    <View style={styles.root}>
      <StatusBar hidden />

      <Video
        source={videos.splash}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
        repeat={false}
        controls={false}
        muted={SPLASH_VIDEO_MUTED}
        playInBackground={false}
        ignoreSilentSwitch="obey"
        shutterColor={FIRST_FRAME_COLOR}
        onLoad={handleLoad}
        onReadyForDisplay={handleReadyForDisplay}
        onEnd={goNext}
        onError={goNext}
      />

      {/* First frame of the clip, so there is no black flash while the player spins up. */}
      <Animated.Image
        source={images.videoPoster}
        style={[styles.poster, { opacity: posterOpacity }]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: FIRST_FRAME_COLOR,
  },
  poster: {
    ...StyleSheet.absoluteFill,
    resizeMode: 'cover',
  },
});
