import { ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Spacing } from '@/constants/theme';
import type { GridCell, GridColumn, Level } from '@/lib/contribution-grid';
import { MONTH_SHORT } from '@/lib/dates';
import { usePalette } from '@/providers/palette-provider';

const CELL = 22;
const GAP = 5;
const ROW_LABELS = ['M', '', 'W', '', 'F', '', ''];
const LEGEND: Level[] = [0, 1, 2, 3, 4];

function Cell({ cell }: { cell: GridCell }) {
  const { colors, levels } = usePalette();
  const dim = cell.isRest && cell.level === 0;
  return (
    <View
      accessibilityLabel={`${cell.date}, level ${cell.level} of 4`}
      style={[
        styles.cell,
        { backgroundColor: levels[cell.level] },
        dim && styles.dim,
        cell.isToday && [styles.today, { borderColor: colors.text }],
      ]}
    />
  );
}

export function ContributionGraph({ columns }: { columns: GridColumn[] }) {
  const { levels } = usePalette();
  return (
    <View style={styles.wrapper}>
      <View style={styles.graph}>
        <View style={styles.rowLabels}>
          {ROW_LABELS.map((label, i) => (
            <AppText key={i} variant="caption" tone="muted" style={styles.rowLabel}>
              {label}
            </AppText>
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View>
            <View style={styles.months}>
              {columns.map((column) => (
                <View key={column.monday} style={styles.monthSlot}>
                  {column.month !== null && (
                    <AppText variant="caption" tone="muted" numberOfLines={1} style={styles.monthLabel}>
                      {MONTH_SHORT[column.month - 1]}
                    </AppText>
                  )}
                </View>
              ))}
            </View>
            <View style={styles.columns}>
              {columns.map((column) => (
                <View key={column.monday} style={styles.column}>
                  {column.cells.map((cell) => (
                    <Cell key={cell.date} cell={cell} />
                  ))}
                </View>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
      <View style={styles.legend}>
        <AppText variant="small" tone="muted">
          Less
        </AppText>
        {LEGEND.map((level) => (
          <View key={level} style={[styles.legendCell, { backgroundColor: levels[level] }]} />
        ))}
        <AppText variant="small" tone="muted">
          More
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: Spacing.three },
  graph: { flexDirection: 'row', gap: Spacing.two },
  rowLabels: { paddingTop: 20, gap: GAP },
  rowLabel: { height: CELL, lineHeight: CELL, width: 14 },
  months: { flexDirection: 'row', height: 20, gap: GAP },
  monthSlot: { width: CELL, overflow: 'visible' },
  monthLabel: { width: CELL * 3, letterSpacing: 0 },
  columns: { flexDirection: 'row', gap: GAP },
  column: { gap: GAP },
  cell: { width: CELL, height: CELL, borderRadius: 6 },
  dim: { opacity: 0.4 },
  today: { borderWidth: 2 },
  legend: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: Spacing.one },
  legendCell: { width: 14, height: 14, borderRadius: 4 },
});
