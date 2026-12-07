import React from 'react';
import { RefreshControlProps, ScrollView, StatusBar, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScenicBackground } from '../brand';
import {
  BottomTabBar,
  TabKey,
  useTabBarHeight,
} from '../navigation/BottomTabBar';
import { GoldenDivider } from './GoldenDivider';
import { TabBrandLockup } from './TabBrandLockup';
import { GreetingBlock } from './GreetingBlock';
import { ScreenHeaderBar } from './ScreenHeaderBar';
import { HeaderTitle } from './HeaderTitle';
import { HeaderGlow } from './HeaderGlow';
import { ChevronLeftIcon } from '../../features/tasks/components/TaskIcons';
import { useDesignScale } from '../../theme/responsive';
import { useT } from '../../i18n';

interface MainScreenFrameProps {
  title: string;
  subtitle: string;
  /** Tab highlighted in the bottom bar. */
  active: TabKey;
  /** Greeting line only, no staff name (Profile already shows it). */
  greetingOnly?: boolean;
  /** No greeting block at all; a short gap keeps the sheet below the title. */
  hideGreeting?: boolean;
  /** Shows a back arrow left of the title. */
  onBack?: () => void;
  /** Sits at the right, just above the white sheet (only with hideGreeting). */
  headerRight?: React.ReactNode;
  /** Pull-to-refresh for the scrolling content (optional). */
  refreshControl?: React.ReactElement<RefreshControlProps>;
  children: React.ReactNode;
}

/**
 * Scenic header (back, title, logo), a rounded white sheet with scrolling content, and the tab bar.
 * Same spacing as the Notifications and My Tasks screens; the music button floats above it.
 */
export const MainScreenFrame: React.FC<MainScreenFrameProps> = ({
  title,
  subtitle,
  active,
  greetingOnly,
  hideGreeting,
  onBack,
  headerRight,
  refreshControl,
  children,
}) => {
  const { s, height } = useDesignScale();
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const logoTop = Math.max(s(24), insets.top + 4);

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScenicBackground
        variant="home"
        photoOffsetY={Math.round(height * 0.08)}
      />

      <View style={{ paddingTop: logoTop, alignItems: 'center' }}>
        <TabBrandLockup />
      </View>

      {/* Tab screens keep the title over the photo; screens with a back arrow show it below the header. */}
      {onBack ? null : <ScreenHeaderBar title={title} subtitle={subtitle} />}

      {onBack && (
        <TouchableOpacity
          onPress={onBack}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel={t('Back')}
          style={[styles.back, { left: s(14), top: logoTop, width: s(44), height: s(44) }]}
        >
          <ChevronLeftIcon size={s(34)} />
        </TouchableOpacity>
      )}

      {hideGreeting ? (
        <View
          style={{
            minHeight: s(86),
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            paddingHorizontal: s(18),
            paddingBottom: s(8),
            zIndex: 11,
          }}
        >
          <HeaderGlow />
          {/* Title sits here: below the header, above the white sheet */}
          <View style={{ flex: 1, paddingRight: s(10) }}>
            <HeaderTitle title={title} subtitle={subtitle} />
          </View>
          {headerRight}
        </View>
      ) : (
        <>
          <GreetingBlock greetingOnly={greetingOnly} />
          {!greetingOnly && <GoldenDivider />}
        </>
      )}

      <View
        style={[
          styles.sheet,
          { borderTopLeftRadius: s(28), borderTopRightRadius: s(28) },
        ]}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
          contentContainerStyle={{
            paddingHorizontal: s(18),
            paddingTop: s(18),
            paddingBottom: tabBarHeight + s(24),
          }}
        >
          {children}
        </ScrollView>
      </View>

      <BottomTabBar active={active} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF5EE',
  },
  back: {
    position: 'absolute',
    zIndex: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheet: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
