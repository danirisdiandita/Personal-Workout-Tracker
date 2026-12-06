import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';

import { Colors } from '@/constants/theme';

/** Material symbol on Android, SF Symbol on iOS. */
export function Icon({
  android,
  ios,
  size = 24,
  color = Colors.text,
}: {
  android: AndroidSymbol;
  ios: SFSymbol;
  size?: number;
  color?: string;
}) {
  return <SymbolView name={{ android, ios }} size={size} tintColor={color} />;
}
