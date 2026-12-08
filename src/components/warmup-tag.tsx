import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export function WarmupTag() {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.tag}>
      <AppText variant="caption" tone="muted">
        Warm-up
      </AppText>
    </View>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    tag: {
      alignSelf: 'flex-start',
      paddingHorizontal: Spacing.two,
      paddingVertical: Spacing.half,
      borderRadius: Radius.small,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
