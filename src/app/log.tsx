import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OUTCOMES, OUTCOME_LABELS, validateDraft, type Outcome } from '../domain/visit';
import { useServices } from '../state/ServicesContext';
import { colors, radius, space } from '../ui/theme';

const PHOTO_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.5 };

export default function LogVisitScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { repository } = useServices();
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function takePhoto() {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Camera not allowed', 'Allow camera access in settings to add a shop photo.');
      return;
    }
    try {
      const result = await ImagePicker.launchCameraAsync(PHOTO_OPTIONS);
      if (!result.canceled) setPhotoUri(result.assets[0].uri);
    } catch {
      Alert.alert('No camera available', 'Choose a photo from the gallery instead.');
    }
  }

  async function choosePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync(PHOTO_OPTIONS);
    if (!result.canceled) setPhotoUri(result.assets[0].uri);
  }

  async function save() {
    const draft = { shopName, outcome, note, photoUri };
    const problem = validateDraft(draft);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await repository.logVisit(draft);
      router.back(); // the new visit is at the top of the list, with its sync status
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      setError(`Couldn't save on this phone (${reason}). Your entry is still here; try again.`);
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.form, { paddingBottom: space.xl + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Shop name</Text>
        <TextInput
          style={styles.input}
          value={shopName}
          onChangeText={setShopName}
          placeholder="e.g. Sharma General Store"
          placeholderTextColor="#9CA3AF"
          autoCapitalize="words"
          autoFocus
          returnKeyType="next"
          accessibilityLabel="Shop name"
        />

        <Text style={styles.label}>Outcome</Text>
        <View style={styles.outcomes} accessibilityRole="radiogroup">
          {OUTCOMES.map((o) => {
            const selected = outcome === o;
            return (
              <Pressable
                key={o}
                onPress={() => setOutcome(o)}
                style={[styles.outcome, selected && styles.outcomeSelected]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.outcomeText, selected && styles.outcomeTextSelected]}>{OUTCOME_LABELS[o]}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>
          Note <Text style={styles.optional}>(optional)</Text>
        </Text>
        <TextInput
          style={[styles.input, styles.noteInput]}
          value={note}
          onChangeText={setNote}
          placeholder="What happened? Next steps?"
          placeholderTextColor="#9CA3AF"
          multiline
          textAlignVertical="top"
          accessibilityLabel="Note"
        />

        <Text style={styles.label}>
          Shop front photo <Text style={styles.optional}>(optional)</Text>
        </Text>
        {photoUri ? (
          <View style={styles.photoRow}>
            <Image source={{ uri: photoUri }} style={styles.photo} accessibilityLabel="Shop photo preview" />
            <Pressable onPress={() => setPhotoUri(null)} style={styles.linkButton}>
              <Text style={styles.linkText}>Remove</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.photoButtons}>
            <Pressable onPress={takePhoto} style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>Take photo</Text>
            </Pressable>
            <Pressable onPress={choosePhoto} style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>From gallery</Text>
            </Pressable>
          </View>
        )}

        {error ? (
          <Text style={styles.error} accessibilityLiveRegion="assertive">
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={save}
          disabled={saving}
          style={({ pressed }) => [styles.primaryButton, (pressed || saving) && styles.pressed]}
          accessibilityRole="button"
        >
          <Text style={styles.primaryText}>{saving ? 'Saving…' : 'Save visit'}</Text>
        </Pressable>
        <Text style={styles.hint}>Saved on this phone straight away. It sends to the office when there's signal.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  form: { padding: space.lg },
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: space.lg, marginBottom: space.sm },
  optional: { fontWeight: '400', color: colors.muted },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    fontSize: 16,
    color: colors.text,
  },
  noteInput: { minHeight: 96 },
  outcomes: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  outcome: {
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  outcomeSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  outcomeText: { fontSize: 15, fontWeight: '600', color: colors.text },
  outcomeTextSelected: { color: colors.primaryText },
  photoButtons: { flexDirection: 'row', gap: space.sm },
  photoRow: { flexDirection: 'row', alignItems: 'center' },
  photo: { width: 120, height: 120, borderRadius: radius.md, backgroundColor: colors.greyBg },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: space.md,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  secondaryText: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  linkButton: { marginLeft: space.lg, padding: space.sm },
  linkText: { color: colors.red, fontSize: 15, fontWeight: '600' },
  error: {
    marginTop: space.lg,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.redBg,
    color: colors.red,
    fontSize: 15,
    fontWeight: '600',
  },
  primaryButton: {
    marginTop: space.xl,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 16,
    alignItems: 'center',
  },
  primaryText: { color: colors.primaryText, fontSize: 17, fontWeight: '700' },
  pressed: { opacity: 0.7 },
  hint: { marginTop: space.sm, fontSize: 13, color: colors.muted, textAlign: 'center' },
});
