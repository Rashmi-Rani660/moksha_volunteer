import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import { useDesignScale } from '../../theme/responsive';
import { MusicToggleButton } from './MusicToggleButton';

interface Position {
  /** Distance from the top edge, in px on the design mock-up. */
  top: number;
  /** Distance from the right edge, in px on the design mock-up. */
  right: number;
}

/** Where the button sits on screens whose layout leaves a gap for it. */
const FIXED_POSITIONS: Record<string, Position> = {
  Splash: { top: 95, right: 34 },
  LanguageSelect: { top: 95, right: 34 },
  Login: { top: 95, right: 247 },
  OtpVerify: { top: 95, right: 34 },
  Home: { top: 90, right: 93 },
  Tasks: { top: 74, right: 27 },
  Notifications: { top: 74, right: 27 },
  Schedule: { top: 74, right: 27 },
  Profile: { top: 74, right: 27 },
  // Live Event has its own title bar and a tall camera right below it, so the button sits in the title row.
  LiveStream: { top: 66, right: 20 },
};

/** Screens with a title bar and kebab menu: the button sits just left of the menu. */
const TASK_HEADER_ROUTES = ['TaskDetails', 'TaskProgress', 'TaskSummary', 'TaskSubmitted', 'TaskResubmitted'];

/** Screens that never show the music button (the intro video has no soundtrack yet). */
// The chat screen has its own header (name, online / last seen), like WhatsApp: no music button over it.
const HIDDEN_ROUTES = ['VideoSplash', 'Conversation'];

interface MusicButtonOverlayProps {
  /** Name of the screen currently in front. */
  routeName?: string;
}

/**
 * One speaker button for the whole app. It floats above the navigator, so the user can switch the
 * background music on or off from any screen.
 */
export const MusicButtonOverlay: React.FC<MusicButtonOverlayProps> = ({ routeName }) => {
  const { s, k } = useDesignScale();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  if (!routeName || HIDDEN_ROUTES.includes(routeName) || keyboardVisible) {
    return null;
  }

  let position = FIXED_POSITIONS[routeName];

  if (!position && TASK_HEADER_ROUTES.includes(routeName)) {
    // Same row as the back arrow and the kebab menu (see TaskScreenShell), centred on the menu.
    const headerTop = Math.max(s(56), insets.top + s(30)) + s(8);
    position = { top: (headerTop - s(15)) / k, right: 62 };
  }

  if (!position) {
    position = { top: 95, right: 34 };
  }

  return <MusicToggleButton top={position.top} right={position.right} />;
};
