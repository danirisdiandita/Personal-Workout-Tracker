import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { KindTag } from '@/components/kind-tag';
import { MovementDemo } from '@/components/movement/movement-demo';
import { TabScreen } from '@/components/tab-screen';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useProgramPlan } from '@/hooks/queries/use-program';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { WEEKDAY_SHORT } from '@/lib/dates';
import type { Weekday } from '@/types/models';

const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
const FIGURE = 56;

export default function PlanScreen() {
  const styles = useThemedStyles(makeStyles);
  const { data: plan } = useProgramPlan();
  if (!plan) return <TabScreen />;
  const { guide, days } = plan;

  return (
    <TabScreen>
      <View style={styles.intro}>
        <AppText variant="title">{guide.title}</AppText>
        <AppText variant="small" tone="secondary">
          {guide.subtitle}
        </AppText>
      </View>

      <View style={styles.panel}>
        <AppText variant="caption" tone="muted">
          Weekly schedule · {plan.weeks} weeks
        </AppText>
        {WEEKDAYS.map((weekday) => {
          const day = days.find((d) => d.day.weekday === weekday)?.day;
          return (
            <View key={weekday} style={styles.scheduleRow}>
              <AppText variant="body" tone={day ? 'primary' : 'muted'} style={styles.weekday}>
                {WEEKDAY_SHORT[weekday]}
              </AppText>
              <AppText variant="body" tone={day ? 'accent' : 'muted'}>
                {day ? `${day.focus} · ${day.label}` : guide.restLabel}
              </AppText>
            </View>
          );
        })}
      </View>

      {days.map(({ day, muscles, exercises }) => (
        <View key={day.id} style={styles.panel}>
          <AppText variant="caption" tone="accent">
            {WEEKDAY_SHORT[day.weekday]} · {day.label}
          </AppText>
          <AppText variant="heading">{day.focus}</AppText>
          {muscles.length > 0 && (
            <AppText variant="small" tone="secondary">
              {muscles.join(' · ')}
            </AppText>
          )}
          {exercises.map((exercise) => (
            <View key={exercise.id} style={styles.exercise}>
              <View style={styles.exerciseHeader}>
                <MovementDemo exercise={exercise} size={FIGURE} />
                <View style={styles.exerciseName}>
                  <KindTag kind={exercise.kind} />
                  <AppText variant="body">{exercise.name}</AppText>
                </View>
              </View>
              <AppText variant="small" tone="secondary">
                {exercise.targetSets} × {exercise.repText} · rest {exercise.restSeconds}s ·{' '}
                {exercise.equipment}
              </AppText>
              <AppText variant="small" tone="muted">
                {exercise.muscles}
              </AppText>
              <AppText variant="small" tone="secondary" style={styles.technique}>
                {exercise.technique}
              </AppText>
            </View>
          ))}
        </View>
      ))}

      <View style={styles.panel}>
        <AppText variant="caption" tone="muted">
          How to use
        </AppText>
        {guide.howTo.map((item) => (
          <View key={item.title} style={styles.howTo}>
            <AppText variant="body">{item.title}</AppText>
            <AppText variant="small" tone="secondary">
              {item.body}
            </AppText>
          </View>
        ))}
      </View>

      <AppText variant="small" tone="muted">
        {guide.footerNote}
      </AppText>
    </TabScreen>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    intro: { gap: Spacing.two },
    panel: {
      padding: Spacing.three,
      borderRadius: Radius.large,
      backgroundColor: colors.surface,
      gap: Spacing.two,
    },
    scheduleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 32 },
    weekday: { width: 56 },
    exercise: {
      gap: Spacing.half,
      paddingTop: Spacing.two,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    exerciseHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
    exerciseName: { flex: 1, gap: Spacing.half },
    technique: { fontStyle: 'italic' },
    howTo: { gap: Spacing.half },
  });
