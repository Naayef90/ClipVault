import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Shape, Typography } from '../../utils/theme';

interface AppTextInputProps extends TextInputProps {
  label: string;
  error?: string;
  maxLength?: number;
  helper?: string;
}

export const AppTextInput = forwardRef<TextInput, AppTextInputProps>(
  ({ label, error, maxLength, helper, value = '', style, ...rest }, ref) => {
    const { colors } = useTheme();
    const [focused, setFocused] = useState(false);

    const borderColor = error
      ? colors.error
      : focused
      ? colors.primary
      : colors.outline;

    const labelColor = error
      ? colors.error
      : focused
      ? colors.primary
      : colors.onSurfaceVariant;

    // M3 outlined text field with the label resting on the outline.
    return (
      <View style={styles.wrapper}>
        <View
          style={[
            styles.inputContainer,
            { borderColor, borderWidth: focused || error ? 2 : 1 },
          ]}
        >
          <Text
            style={[
              Typography.bodySmall,
              styles.label,
              { color: labelColor, backgroundColor: colors.surface },
            ]}
          >
            {label}
          </Text>
          <TextInput
            ref={ref}
            value={value}
            maxLength={maxLength}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[
              Typography.bodyLarge,
              styles.input,
              { color: colors.onSurface },
              style,
            ]}
            placeholderTextColor={colors.onSurfaceVariant}
            cursorColor={colors.primary}
            selectionColor={`${colors.primary}60`}
            {...rest}
          />
        </View>
        {(error || helper || maxLength !== undefined) && (
          <View style={styles.supportingRow}>
            <Text
              style={[
                Typography.bodySmall,
                styles.helper,
                { color: error ? colors.error : colors.onSurfaceVariant },
              ]}
            >
              {error ?? helper ?? ''}
            </Text>
            {maxLength !== undefined && (
              <Text style={[Typography.bodySmall, { color: colors.onSurfaceVariant }]}>
                {value.length}/{maxLength}
              </Text>
            )}
          </View>
        )}
      </View>
    );
  },
);

AppTextInput.displayName = 'AppTextInput';

const styles = StyleSheet.create({
  wrapper: {
    gap: 4,
    paddingTop: 8,
  },
  label: {
    position: 'absolute',
    top: -9,
    left: 12,
    paddingHorizontal: 4,
  },
  inputContainer: {
    borderRadius: Shape.extraSmall,
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 56,
    justifyContent: 'center',
  },
  input: {
    padding: 0,
    margin: 0,
    textAlignVertical: 'top',
  },
  supportingRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 16,
  },
  helper: { flex: 1 },
});
