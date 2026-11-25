import React from 'react';
import {
  View,
  StatusBar,
  KeyboardAvoidingView,
  ScrollView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ViewStyle,
  StatusBarStyle,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ScreenContainerProps {
  children: React.ReactNode;
  scrollable?: boolean;
  statusBarStyle?: StatusBarStyle;
  statusBarColor?: string;
  backgroundColor?: string;
  contentContainerStyle?: ViewStyle;
  style?: ViewStyle;
  safeAreaEdges?: Array<'top' | 'bottom' | 'left' | 'right'>;
  className?: string;
}

export const ScreenContainer: React.FC<ScreenContainerProps> = ({
  children,
  scrollable = false,
  statusBarStyle = 'dark-content',
  statusBarColor: _statusBarColor = 'transparent',
  backgroundColor = '#ffffff',
  contentContainerStyle,
  style,
  safeAreaEdges = ['top', 'bottom'],
  className = '',
}) => {
  const insets = useSafeAreaInsets();

  const safePaddingTop = safeAreaEdges.includes('top') ? insets.top : 0;
  const safePaddingBottom = safeAreaEdges.includes('bottom') ? insets.bottom : 0;
  const safePaddingLeft = safeAreaEdges.includes('left') ? insets.left : 0;
  const safePaddingRight = safeAreaEdges.includes('right') ? insets.right : 0;

  const dynamicPaddingStyle: ViewStyle = {
    paddingTop: safePaddingTop,
    paddingBottom: safePaddingBottom,
    paddingLeft: safePaddingLeft,
    paddingRight: safePaddingRight,
    backgroundColor,
  };

  const innerContent = scrollable ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.scrollGrow, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.flexFull, contentContainerStyle]}>
      {children}
    </View>
  );

  return (
    <View
      style={[styles.flexFull, dynamicPaddingStyle, style]}
      className={className}
    >
      <StatusBar barStyle={statusBarStyle} />
      <KeyboardAvoidingView
        style={styles.flexFull}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          {innerContent}
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  flexFull: {
    flex: 1,
  },
  scrollGrow: {
    flexGrow: 1,
  },
});
