import { useState } from 'react';

import { describeLocation } from '../../utils/location';
import { takeShopPhoto } from '../device/camera';
import { ensureLocationAccess, getCurrentLocation } from '../device/location';
import { captureProof, type VisitProof } from '../domain/proof';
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
  const [proof, setProof] = useState<VisitProof | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [proofMessage, setProofMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** Camera, then a fresh GPS fix. A rejected capture (e.g. fake GPS) clears any earlier photo. */
  async function takePhoto() {
    setCapturing(true);
    setProofMessage(null);
    try {
      const result = await captureProof({
        ensureLocationAccess,
        takePhoto: takeShopPhoto,
        getLocation: getCurrentLocation,
        now: Date.now,
      });
      if (result.kind === 'captured') {
        setProof(result.proof);
        setError(null);
      } else if (result.kind === 'error') {
        setProof(null);
        setProofMessage(result.message);
      }
    } finally {
      setCapturing(false);
    }
  }

  async function save() {
    const draft = { shopName, outcome, note, proof };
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
      setError(`Couldn't save this visit. ${reason}`);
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
    photoUri: proof?.photoUri ?? null,
    proofLocation: proof ? describeLocation(proof.location) : null,
    capturing,
    proofMessage,
    takePhoto,
    error,
    saving,
    save,
  };
}
