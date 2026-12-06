import { SymbolView, type AndroidSymbol, type SFSymbol } from 'expo-symbols';

import { usePalette } from '@/providers/palette-provider';

export function Icon({
  android,
  ios,
  size = 24,
  color,
}: {
  android: AndroidSymbol;
  ios: SFSymbol;
  size?: number;
  color?: string;
}) {
  const { colors } = usePalette();
  return <SymbolView name={{ android, ios }} size={size} tintColor={color ?? colors.text} />;
}
