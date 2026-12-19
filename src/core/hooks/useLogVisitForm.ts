import { useState } from 'react';

import { pickShopPhoto, takeShopPhoto, type PhotoResult } from '../device/camera';
import { OUTCOME_OPTIONS, validateDraft, type Outcome } from '../domain/visit';
import { useServices } from './useServices';

/**
 * State and actions for the log-a-visit form. `onSaved` runs only after the
 * visit is safely stored on the phone; on failure the input is kept.
 */
export function useLogVisitForm({ onSaved }: { onSaved: () => void }) {
  const { repository } = useServices();
  const [shopName, setShopName] = useState('');
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [note, setNote] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoMessage, setPhotoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function applyPhoto(result: PhotoResult) {
    if (result.kind === 'picked') {
      setPhotoUri(result.uri);
      setPhotoMessage(null);
    } else if (result.kind === 'error') {
      setPhotoMessage(result.message);
    }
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
      onSaved();
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      setError(`Couldn't save on this phone (${reason}). Your entry is still here; try again.`);
      setSaving(false);
    }
  }

  return {
    outcomeOptions: OUTCOME_OPTIONS,
    shopName,
    setShopName,
    outcome,
    setOutcome,
    note,
    setNote,
    photoUri,
    photoMessage,
    takePhoto: async () => applyPhoto(await takeShopPhoto()),
    choosePhoto: async () => applyPhoto(await pickShopPhoto()),
    removePhoto: () => setPhotoUri(null),
    error,
    saving,
    save,
  };
}
