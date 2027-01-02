import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { IconButton } from '@/components/icon-button';
import { TabScreen } from '@/components/tab-screen';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useProgramStatus, useWeekOverview } from '@/hooks/queries/use-program';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { useToday } from '@/hooks/use-today';
import { WEEKDAY_SHORT, weekdayOf } from '@/lib/dates';
import type { DayOverview, DayState } from '@/types/models';

const STATE_LABEL: Record<DayState, string> = {
  done: 'Done',
  'in-progress': 'In progress',
  today: 'Today',
  'not-started': 'Not started',
};

export default function TodayScreen() {
  const styles = useThemedStyles(makeStyles);
  const { data: status } = useProgramStatus();
  const [pickedWeek, setPickedWeek] = useState<number | null>(null);
  const currentWeek = status?.currentWeek ?? 1;
  const week = pickedWeek ?? currentWeek;
  const lastWeek = Math.max(status?.totalWeeks ?? 1, currentWeek);
  const { data: overview } = useWeekOverview(week);

  return (
    <TabScreen>
      <View style={styles.header}>
        <IconButton
          android="chevron_left"
          ios="chevron.left"
          label="Previous week"
          disabled={week <= 1}
          onPress={() => setPickedWeek(week - 1)}
        />
        <View style={styles.headerTitle}>
          <AppText variant="title">
            Week {week} <AppText variant="heading" tone="muted">of {status?.totalWeeks ?? '–'}</AppText>
          </AppText>
          {week !== currentWeek && (
            <Pressable onPress={() => setPickedWeek(null)} hitSlop={12}>
              <AppText variant="small" tone="accent">
                Back to this week
              </AppText>
            </Pressable>
          )}
        </View>
        <IconButton
          android="chevron_right"
          ios="chevron.right"
          label="Next week"
          disabled={week >= lastWeek}
          onPress={() => setPickedWeek(week + 1)}
        />
      </View>

      {overview && week === currentWeek && <RestDayNote days={overview} />}

      {overview?.map((item) => (
        <DayCard key={item.day.id} item={item} week={week} />
      ))}
    </TabScreen>
  );
}

function RestDayNote({ days }: { days: DayOverview[] }) {
  const styles = useThemedStyles(makeStyles);
  const todayWeekday = weekdayOf(useToday());
  if (days.some((d) => d.day.weekday === todayWeekday)) return null;
  const next = days.find((d) => d.day.weekday > todayWeekday) ?? days[0];
  return (
    <View style={styles.restNote}>
      <AppText variant="body">Rest day — easy walk</AppText>
      {next && (
        <AppText variant="small" tone="secondary">
          Next: {WEEKDAY_SHORT[next.day.weekday]} · {next.day.focus}
        </AppText>
      )}
    </View>
  );
}

function DayCard({ item, week }: { item: DayOverview; week: number }) {
  const styles = useThemedStyles(makeStyles);
  const { day, muscles, completed, total, state, isToday } = item;
  const done = state === 'done';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${day.focus}, ${muscles.join(', ')}, ${completed} of ${total} exercises, ${STATE_LABEL[state]}`}
      onPress={() =>
        router.push({
          pathname: '/session/[week]/[day]',
          params: { week: String(week), day: String(day.id) },
        })
      }
      style={({ pressed }) => [
        styles.card,
        isToday && styles.cardToday,
        done && styles.cardDone,
        pressed && styles.pressed,
      ]}>
      <View style={styles.cardTop}>
        <View style={styles.cardTitle}>
          <AppText variant="caption" tone={isToday ? 'accent' : 'muted'}>
            {WEEKDAY_SHORT[day.weekday]} · {day.label}
          </AppText>
          <AppText variant="heading">{day.focus}</AppText>
          {muscles.length > 0 && (
            <AppText variant="small" tone="secondary">
              {muscles.join(' · ')}
            </AppText>
          )}
        </View>
        <View style={styles.count}>
          <AppText variant="number" tone={done ? 'accent' : 'primary'}>
            {completed}
            <AppText variant="heading" tone="muted">
              /{total}
            </AppText>
          </AppText>
        </View>
      </View>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { flex: total ? completed / total : 0 }]} />
        <View style={{ flex: total ? 1 - completed / total : 1 }} />
      </View>
      <AppText variant="small" tone={done ? 'accent' : state === 'not-started' ? 'muted' : 'secondary'}>
        {STATE_LABEL[state]}
      </AppText>
    </Pressable>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    headerTitle: { alignItems: 'center', gap: Spacing.one },
    restNote: {
      padding: Spacing.three,
      borderRadius: Radius.medium,
      backgroundColor: colors.surface,
      gap: Spacing.one,
    },
    card: {
      padding: Spacing.three,
      borderRadius: Radius.large,
      backgroundColor: colors.surface,
      borderWidth: 2,
      borderColor: colors.surface,
      gap: Spacing.two,
      minHeight: 120,
    },
    cardToday: { borderColor: colors.accent },
    cardDone: { backgroundColor: colors.surfaceRaised, borderColor: colors.surfaceRaised },
    pressed: { opacity: 0.7 },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
    cardTitle: { gap: Spacing.half, flexShrink: 1 },
    count: { alignItems: 'flex-end' },
    progressTrack: {
      height: 6,
      borderRadius: 3,
      overflow: 'hidden',
      flexDirection: 'row',
      backgroundColor: colors.surfaceRaised,
    },
    progressFill: { backgroundColor: colors.accent },
  });
