import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLogVisitForm } from '../../core/hooks/useLogVisitForm';
import { placeholderColor, styles } from '../../styles/LogVisitScreen.styles';
import { colors, toneColors } from '../../styles/theme';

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

        <Text style={styles.label}>Shop front photo</Text>
        <Text style={styles.photoExplainer}>Taken here, with your location, to verify the visit.</Text>
        {form.capturing ? (
          <View style={styles.capturing}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.capturingText}>Getting your location…</Text>
          </View>
        ) : form.photoUri && form.proofLocation ? (
          <View testID="visit-proof">
            <View style={styles.photoRow}>
              <Image source={{ uri: form.photoUri }} style={styles.photo} accessibilityLabel="Shop photo preview" />
              <Pressable onPress={form.takePhoto} style={styles.linkButton} accessibilityRole="button">
                <Text style={styles.linkText}>Retake</Text>
              </Pressable>
            </View>
            <Text style={[styles.locationText, { color: toneColors[form.proofLocation.tone].fg }]}>
              {form.proofLocation.text}
            </Text>
            {form.proofLocation.hint ? <Text style={styles.locationHint}>{form.proofLocation.hint}</Text> : null}
          </View>
        ) : (
          <Pressable onPress={form.takePhoto} style={styles.secondaryButton} accessibilityRole="button">
            <Text style={styles.secondaryText}>Take photo</Text>
          </Pressable>
        )}
        {form.proofMessage ? (
          <Text style={styles.proofMessage} testID="proof-message">
            {form.proofMessage}
          </Text>
        ) : null}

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
