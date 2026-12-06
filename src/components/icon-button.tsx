import type { AndroidSymbol, SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { Icon } from '@/components/icon';
import { Colors, TouchTarget } from '@/constants/theme';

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

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceRaised,
  },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.3 },
});
