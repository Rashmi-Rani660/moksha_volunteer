import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { useFamilyCases, useFamilyCasesLoaded, useRefreshFamilyCasesOnFocus } from '../store';

/**
 * Wraps a Family Support screen that needs at least one case. Until the backend has answered it shows
 * "Loading"; for a volunteer with no case task it explains why the screen is empty, instead of crashing.
 */
export const requireCases = <P extends object>(Screen: React.ComponentType<P>): React.FC<P> => {
  const Guarded: React.FC<P> = props => {
    const cases = useFamilyCases();
    const loaded = useFamilyCasesLoaded();
    const navigation = useNavigation();
    const { t } = useT();
    useRefreshFamilyCasesOnFocus();

    if (cases.length > 0) {
      return <Screen {...props} />;
    }
    return (
      <View style={styles.root}>
        <Text allowFontScaling={false} style={styles.title}>
          {loaded ? t('No cases assigned yet') : t('Loading your cases...')}
        </Text>
        {loaded && (
          <Text allowFontScaling={false} style={styles.body}>
            {t('Cases appear here once the office assigns you a task linked to a case.')}
          </Text>
        )}
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button">
          <Text allowFontScaling={false} style={styles.link}>
            {t('Go back')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };
  Guarded.displayName = `requireCases(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return Guarded;
};

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', padding: 28 },
  title: { fontFamily: typography.fonts.bold, fontSize: 22, color: '#0B2A5B', textAlign: 'center' },
  body: { fontFamily: typography.fonts.medium, fontSize: 17, color: '#3C4F6B', textAlign: 'center', marginTop: 10 },
  link: { fontFamily: typography.fonts.medium, fontSize: 19, color: '#1E56A0', marginTop: 18 },
});
