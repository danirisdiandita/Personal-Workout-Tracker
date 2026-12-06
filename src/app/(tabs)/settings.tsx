import Constants from 'expo-constants';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { ThemePicker } from '@/components/settings/theme-picker';
import { TabScreen } from '@/components/tab-screen';
import { Radius, Spacing, type Palette } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export default function SettingsScreen() {
  const styles = useThemedStyles(makeStyles);
  const version = Constants.expoConfig?.version;

  return (
    <TabScreen>
      <AppText variant="title">Settings</AppText>

      <View style={styles.section}>
        <AppText variant="caption" tone="muted">
          Theme
        </AppText>
        <ThemePicker />
      </View>

      <View style={styles.section}>
        <AppText variant="caption" tone="muted">
          About
        </AppText>
        <View style={styles.panel}>
          <AppText variant="heading">Workoutz</AppText>
          {version && (
            <AppText variant="small" tone="secondary">
              Version {version}
            </AppText>
          )}
          <AppText variant="small" tone="secondary">
            Your data stays on this phone. No account needed.
          </AppText>
        </View>
      </View>
    </TabScreen>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    section: { gap: Spacing.two },
    panel: {
      padding: Spacing.three,
      borderRadius: Radius.large,
      backgroundColor: colors.surface,
      gap: Spacing.one,
    },
  });
