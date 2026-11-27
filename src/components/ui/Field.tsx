import { forwardRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, fonts, radius, space } from '@/theme/tokens';
import { AppText } from './Text';

interface Props extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string | null;
  containerStyle?: ViewStyle;
  right?: React.ReactNode;
}

export const Field = forwardRef<TextInput, Props>(function Field(
  { label, hint, error, containerStyle, right, style, onFocus, onBlur, ...props },
  ref,
) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.root, containerStyle]}>
      {label ? (
        <View style={styles.labelRow}>
          <AppText variant="micro" style={styles.label}>
            {label}
          </AppText>
          {right}
        </View>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          focused && styles.inputWrapFocused,
          error ? styles.inputWrapError : null,
        ]}
      >
        <TextInput
          ref={ref}
          {...props}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          placeholderTextColor={colors.textFaint}
          selectionColor={colors.neon}
          style={[styles.input, props.multiline && styles.multiline, style]}
        />
      </View>
      {error ? (
        <AppText variant="small" style={styles.error}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="small" style={styles.hint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  root: { gap: 8 },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: { color: colors.textFaint },
  inputWrap: {
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.glass,
    paddingHorizontal: space.md,
    minHeight: 48,
    justifyContent: 'center',
  },
  inputWrapFocused: {
    borderColor: colors.lineStrong,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  inputWrapError: { borderColor: 'rgba(234,246,255,0.75)' },
  input: {
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    paddingVertical: 12,
    minHeight: 46,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: 'top',
    fontFamily: fonts.mono,
    fontSize: 13,
    lineHeight: 19,
  },
  hint: { color: colors.textFaint },
  error: { color: colors.neon },
});
