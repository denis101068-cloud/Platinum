import { ReactNode } from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme/tokens';
import { CosmicBackdrop } from './CosmicBackdrop';

interface Props {
  children: ReactNode;
  style?: ViewStyle;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
  density?: 'sparse' | 'normal' | 'rich';
  background?: boolean;
}

export function Screen({
  children,
  style,
  edges = ['top'],
  density = 'sparse',
  background = true,
}: Props) {
  return (
    <View style={styles.root}>
      {background ? <CosmicBackdrop density={density} /> : null}
      <SafeAreaView edges={edges} style={[styles.safe, style]}>
        {children}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  safe: { flex: 1 },
});
