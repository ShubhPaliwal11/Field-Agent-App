import { useRouter } from 'expo-router';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLogVisitForm } from '../../core/hooks/useLogVisitForm';
import { placeholderColor, styles } from '../../styles/LogVisitScreen.styles';

export default function LogVisitScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const form = useLogVisitForm({ onSaved: () => router.back() });

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.form, { paddingBottom: styles.form.padding + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Shop name</Text>
        <TextInput
          style={styles.input}
          value={form.shopName}
          onChangeText={form.setShopName}
          placeholder="e.g. Sharma General Store"
          placeholderTextColor={placeholderColor}
          autoCapitalize="words"
          autoFocus
          returnKeyType="next"
          accessibilityLabel="Shop name"
        />

        <Text style={styles.label}>Outcome</Text>
        <View style={styles.outcomes} accessibilityRole="radiogroup">
          {form.outcomeOptions.map((option) => {
            const selected = form.outcome === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => form.setOutcome(option.value)}
                style={[styles.outcome, selected && styles.outcomeSelected]}
                accessibilityRole="radio"
                accessibilityLabel={option.label}
                accessibilityState={{ checked: selected, selected }}
              >
                <Text style={[styles.outcomeText, selected && styles.outcomeTextSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>
          Note <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={[styles.input, styles.noteInput]}
          value={form.note}
          onChangeText={form.setNote}
          placeholder="What happened? Next steps?"
          placeholderTextColor={placeholderColor}
          multiline
          textAlignVertical="top"
          accessibilityLabel="Note"
        />

        <Text style={styles.label}>
          Shop front photo <Text style={styles.optional}>(optional)</Text>
        </Text>
        {form.photoUri ? (
          <View style={styles.photoRow}>
            <Image source={{ uri: form.photoUri }} style={styles.photo} accessibilityLabel="Shop photo preview" />
            <Pressable onPress={form.removePhoto} style={styles.linkButton} accessibilityRole="button">
              <Text style={styles.linkText}>Remove</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.photoButtons}>
            <Pressable onPress={form.takePhoto} style={styles.secondaryButton} accessibilityRole="button">
              <Text style={styles.secondaryText}>Take photo</Text>
            </Pressable>
            <Pressable onPress={form.choosePhoto} style={styles.secondaryButton} accessibilityRole="button">
              <Text style={styles.secondaryText}>From gallery</Text>
            </Pressable>
          </View>
        )}
        {form.photoMessage ? <Text style={styles.photoMessage}>{form.photoMessage}</Text> : null}

        {form.error ? (
          <Text style={styles.error} accessibilityLiveRegion="assertive" testID="form-error">
            {form.error}
          </Text>
        ) : null}

        <Pressable
          onPress={form.save}
          disabled={form.saving}
          style={({ pressed }) => [styles.primaryButton, (pressed || form.saving) && styles.pressed]}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>{form.saving ? 'Saving…' : 'Save visit'}</Text>
        </Pressable>
        <Text style={styles.hint}>Saved on this phone straight away. It sends to the office when there's signal.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
