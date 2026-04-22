import { View, Text, TextInput, StyleSheet } from 'react-native';
import { useTheme } from '../context/ThemeContext';

type Props = {
  label:            string;
  placeholder?:     string;
  value:            string;
  onChangeText:     (text: string) => void;
  multiline?:       boolean;
  secureTextEntry?: boolean;
  testID?:          string;
};

export default function FormField({
  label, placeholder, value, onChangeText, multiline, secureTextEntry, testID
}: Props) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      <Text
        style={[styles.label, { color: colors.text }]}
        accessibilityLabel={label}
      >
        {label}
      </Text>
      <TextInput
        style={[
          styles.input,
          {
            borderColor:     colors.border,
            backgroundColor: colors.card,
            color:           colors.text,
          },
          multiline && styles.multiline,
        ]}
        placeholder={placeholder}
        placeholderTextColor={colors.subtext}
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        secureTextEntry={secureTextEntry}
        testID={testID ?? label}
        accessibilityLabel={label}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper:   { marginBottom: 14 },
  label:     { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  input:     { borderWidth: 1, borderRadius: 8, padding: 10, fontSize: 15 },
  multiline: { height: 80, textAlignVertical: 'top' },
});