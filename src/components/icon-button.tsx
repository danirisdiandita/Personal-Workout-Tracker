import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/icon';
import { TouchTarget, type Palette } from '@/constants/theme';
import { useThemedStyles } from '@/hooks/use-themed-styles';

export function IconButton({
  android,
  ios,
  label,
  onPress,
  disabled = false,
  size = TouchTarget.min,
}: {
  android: AndroidSymbol;
  ios: SFSymbol;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  size?: number;
}) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size, borderRadius: size / 2 },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Icon android={android} ios={ios} size={size * 0.5} />
    </Pressable>
  );
}

const makeStyles = ({ colors }: Palette) =>
  StyleSheet.create({
    button: {
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surfaceRaised,
    },
    pressed: { opacity: 0.6 },
    disabled: { opacity: 0.3 },
  });
