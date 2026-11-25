import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NavigationProp, ScreenRouteProp } from '../../../navigation/types';
import { useDesignScale } from '../../../theme/responsive';
import { useT } from '../../../i18n';
import { typography } from '../../../theme/typography';
import { STEP_META } from '../data';
import { GOLD, TITLE_NAVY, useEvidencePicker, BLUE } from '../progress/common';
import { CheckOutlineIcon, SaveIcon } from '../progress/ProgressIcons';
import { stepsDone, StepperBar, TaskHeaderCard, TaskScreenShell } from '../progress/Shell';
import { Step1, Step2, Step3, Step4, Step5, STEP_INFO, StepBannerIcon, StepProps } from '../progress/Steps';
import { missingForStep, useTaskProgress } from '../progress/store';

const STEP_COMPONENTS: Array<React.FC<StepProps>> = [Step1, Step2, Step3, Step4, Step5];

export const TaskProgressScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<'TaskProgress'>>();
  const route = useRoute<ScreenRouteProp<'TaskProgress'>>();
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  const p = useTaskProgress(route.params.taskId);
  const { task, state } = p;

  const [viewStep, setViewStep] = useState(() => {
    const open = state?.statuses.findIndex(status => status !== 'completed') ?? 0;
    const firstOpen = open === -1 ? 4 : open;
    const wanted = route.params.step;
    // A locked (pending) step can't be opened directly; fall back to the first unfinished one.
    return wanted !== undefined && state?.statuses[wanted] !== 'pending' ? wanted : firstOpen;
  });

  const picker = useEvidencePicker((key, files, replace) => p.addMedia(key, files, replace));

  // Opening this screen starts the task: the first step becomes "In Progress".
  React.useEffect(() => {
    p.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!task || !state) {
    return (
      <View style={styles.notFound}>
        <Text allowFontScaling={false} style={{ fontSize: fs(24), fontFamily: typography.fonts.bold, color: TITLE_NAVY }}>
          {t('Task not found')}
        </Text>
        <TouchableOpacity onPress={() => navigation.goBack()} accessibilityRole="button">
          <Text allowFontScaling={false} style={{ fontSize: fs(22), fontFamily: typography.fonts.medium, color: BLUE, marginTop: 10 }}>
            {t('Go back')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const goBack = () => navigation.goBack();
  const status = state.statuses[viewStep];
  const meta = STEP_META[status];
  const allDone = stepsDone(state);
  const isLast = viewStep === state.statuses.length - 1;
  const Content = STEP_COMPONENTS[viewStep];

  const selectStep = (index: number) => {
    if (state.statuses[index] === 'pending') {
      Alert.alert(t('Step locked'), t('Complete step {prev} first to open step {n}.', { prev: index, n: index + 1 }));
      return;
    }
    setViewStep(index);
  };

  const saveDraft = () => Alert.alert(t('Draft saved'), t('Your progress on this step is saved.'));

  const completeCurrent = async () => {
    const missing = missingForStep(viewStep, state);
    if (missing.length > 0) {
      Alert.alert(t('Complete the required items'), missing.join('\n'));
      return;
    }
    // Saves the step (with what was typed/ticked) on the backend as well as on the phone.
    const filled = Object.fromEntries(Object.entries(state.fields).filter(([, v]) => v.trim() !== ''));
    try {
      await p.syncStep(viewStep, 'completed', filled, state.checks);
    } catch (error: any) {
      Alert.alert(t('Could not save this step'), error?.message ?? t('Please check your connection and try again.'));
      return;
    }
    if (isLast) {
      navigation.navigate('TaskSummary', { taskId: task.id });
    } else {
      setViewStep(viewStep + 1);
    }
  };

  const primaryLabel = isLast ? t('Close Task & Submit for Review') : t('Mark Step {n} as Completed', { n: viewStep + 1 });

  const footer =
    status === 'completed' ? (
      <View style={[styles.row, { columnGap: s(12) }]}>
        <ActionButton
          label={isLast ? t('View Summary') : t('Go to Step {n}', { n: viewStep + 2 })}
          onPress={() => (isLast ? navigation.navigate('TaskSummary', { taskId: task.id }) : setViewStep(viewStep + 1))}
          dark
          icon={<CheckOutlineIcon size={s(28)} />}
        />
      </View>
    ) : (
      <View style={[styles.row, { columnGap: s(12) }]}>
        <ActionButton
          label={t('Save as Draft')}
          onPress={saveDraft}
          gold={viewStep === 0}
          outlineGold={viewStep !== 0}
          icon={<SaveIcon size={s(26)} color={viewStep === 0 ? '#FFFFFF' : GOLD} />}
        />
        <ActionButton
          label={primaryLabel}
          onPress={completeCurrent}
          dark
          icon={<CheckOutlineIcon size={s(28)} />}
          flex={1.35}
        />
      </View>
    );

  return (
    <TaskScreenShell title={t('Task Progress')} onBack={goBack} footer={footer} scrollKey={viewStep}>
      <TaskHeaderCard task={task} completed={allDone} completedAt={state.completedAt[4]} />
      <StepperBar
        statuses={state.statuses}
        current={viewStep}
        onSelect={selectStep}
        doneColor={allDone ? '#2E9D5B' : '#14407F'}
      />

      <View style={[styles.banner, { borderRadius: s(12), padding: s(12), marginTop: s(10) }]}>
        <StepBannerIcon step={viewStep} size={s(40)} />
        <View style={[styles.grow, { marginLeft: s(12) }]}>
          <Text allowFontScaling={false} style={[styles.bannerTitle, { fontSize: fs(25), lineHeight: fs(32) }]}>
            {t('Step {n}: {title}', { n: viewStep + 1, title: t(STEP_INFO[viewStep].title) })}
          </Text>
          <Text allowFontScaling={false} style={[styles.bannerSub, { fontSize: fs(17.5), lineHeight: fs(23) }]}>
            {t(STEP_INFO[viewStep].subtitle)}
          </Text>
        </View>
        <View
          style={[
            styles.statusPill,
            {
              minHeight: s(34),
              borderRadius: s(17),
              paddingHorizontal: s(12),
              paddingVertical: s(3),
              marginLeft: s(8),
              backgroundColor: status === 'in_progress' ? '#FFF1CC' : meta.background,
            },
          ]}
        >
          <View style={{ width: s(11), height: s(11), borderRadius: s(6), backgroundColor: status === 'in_progress' ? '#F5A623' : meta.color }} />
          <Text allowFontScaling={false} style={[styles.statusText, { fontSize: fs(17.5), marginLeft: s(6), color: status === 'in_progress' ? '#B8760A' : meta.color }]}>
            {meta.label}
          </Text>
        </View>
      </View>

      <Content task={task} p={p} pick={picker.open} />
      {picker.sheet}
    </TaskScreenShell>
  );
};

interface ActionButtonProps {
  label: string;
  onPress: () => void;
  icon: React.ReactNode;
  dark?: boolean;
  gold?: boolean;
  outlineGold?: boolean;
  flex?: number;
}

const ActionButton: React.FC<ActionButtonProps> = ({ label, onPress, icon, dark, gold, outlineGold, flex = 1 }) => {
  const { s, fsl: fs } = useDesignScale();
  const { t } = useT();
  const background = dark ? TITLE_NAVY : gold ? GOLD : '#FFFFFF';
  const color = dark || gold ? '#FFFFFF' : GOLD;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.action,
        {
          flex,
          minHeight: s(60),
          paddingVertical: s(6),
          borderRadius: s(12),
          backgroundColor: background,
          borderWidth: outlineGold ? 1.5 : 0,
          borderColor: GOLD,
        },
      ]}
    >
      {icon}
      <Text allowFontScaling={false} style={[styles.actionText, { fontSize: fs(20), lineHeight: fs(25), marginLeft: s(8), color }]}>
        {t(label)}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FAF5EE' },
  row: { flexDirection: 'row' },
  grow: { flex: 1, minWidth: 0 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF4FC',
    borderWidth: 1,
    borderColor: '#DCE7F6',
  },
  bannerTitle: { fontFamily: typography.fonts.bold, color: '#14407F' },
  bannerSub: { fontFamily: typography.fonts.regular, color: BLUE },
  statusPill: { flexDirection: 'row', alignItems: 'center' },
  statusText: { fontFamily: typography.fonts.medium },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  actionText: { flexShrink: 1, fontFamily: typography.fonts.medium, textAlign: 'center' },
});
