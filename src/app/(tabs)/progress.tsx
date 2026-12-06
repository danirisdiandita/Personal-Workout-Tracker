import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ContributionGraph } from '@/components/progress/contribution-graph';
import { TabScreen } from '@/components/tab-screen';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useProgressSummary } from '@/hooks/queries/use-progress';
import { useThemedStyles } from '@/hooks/use-themed-styles';
import { useToday } from '@/hooks/use-today';
import { buildContributionGrid } from '@/lib/contribution-grid';

const MIN_WEEKS = 8;

export default function ProgressScreen() {
  const styles = useThemedStyles(makeStyles);
  const today = useToday();
  const { data: summary } = useProgressSummary();
  const columns = useMemo(
    () =>
      summary &&
      buildContributionGrid({
        daily: summary.daily,
        programStart: summary.programStart,
        today,
        restWeekdays: summary.restWeekdays,
        minWeeks: MIN_WEEKS,
      }),
    [summary, today]
  );

  if (!summary || !columns) return <TabScreen />;
  const percent = summary.plannedEntries
    ? Math.round((summary.completedEntries / summary.plannedEntries) * 100)
    : 0;

  return (
    <TabScreen>
      <AppText variant="title">Progress</AppText>
      <View style={styles.panel}>
        <ContributionGraph columns={columns} />
      </View>
      <View style={styles.tiles}>
        <StatTile
          label="Completed entries"
          value={String(summary.completedEntries)}
          suffix={`/ ${summary.plannedEntries}`}
          footnote={`${percent}% of the program`}
        />
        <StatTile
          label="Sessions this week"
          value={String(summary.sessionsThisWeek)}
          suffix={`/ ${summary.daysPerWeek}`}
          footnote={`Week ${summary.currentWeek}`}
        />
        <StatTile
          label="Current streak"
          value={String(summary.streak)}
          suffix={summary.streak === 1 ? 'day' : 'days'}
          footnote="Training days in a row"
        />
        <StatTile label="Sets logged" value={String(summary.totalSets)} footnote="All time" />
      </View>
    </TabScreen>
  );
}

function StatTile({
  label,
  value,
  suffix,
  footnote,
}: {
  label: string;
  value: string;
  suffix?: string;
  footnote: string;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tile}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="bigNumber">
        {value}
        {suffix && (
          <AppText variant="heading" tone="muted">
            {' '}
            {suffix}
          </AppText>
        )}
      </AppText>
      <AppText variant="small" tone="secondary">
        {footnote}
      </AppText>
    </View>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    panel: { padding: Spacing.three, borderRadius: Radius.large, backgroundColor: colors.surface },
    tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.three },
    tile: {
      flexGrow: 1,
      flexBasis: '40%',
      padding: Spacing.three,
      borderRadius: Radius.large,
      backgroundColor: colors.surface,
      gap: Spacing.one,
    },
  });
