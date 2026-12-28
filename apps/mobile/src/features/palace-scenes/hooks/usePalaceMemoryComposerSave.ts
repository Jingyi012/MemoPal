import * as Crypto from 'expo-crypto';
import { useRef, useState } from 'react';
import { useMemorySetMutations } from '@/features/memory-sets';
import { resolveClientCreateIdentity, type ClientCreateIdentity } from '@/features/memory-sets/utils/clientCreateIdentity';
import type { MemorySetUpsertRequest } from '@/features/memory-sets';

export function usePalaceMemoryComposerSave(editingMemorySetId?: string) {
  const { createMemorySet, updateMemorySet } = useMemorySetMutations();
  const createIdentityRef = useRef<ClientCreateIdentity | null>(null);
  const saveInFlightRef = useRef(false);
  const [isPreparingSave, setIsPreparingSave] = useState(false);
  const isSaving = isPreparingSave || createMemorySet.isPending || updateMemorySet.isPending;

  const save = async (request: MemorySetUpsertRequest) => {
    if (saveInFlightRef.current || isSaving) return null;
    saveInFlightRef.current = true;
    setIsPreparingSave(true);

    try {
      const requestToSave = editingMemorySetId
        ? request
        : await addCreateIdentity(request);
      return editingMemorySetId
        ? await updateMemorySet.mutateAsync({ memorySetId: editingMemorySetId, request: requestToSave })
        : await createMemorySet.mutateAsync(requestToSave);
    } finally {
      saveInFlightRef.current = false;
      setIsPreparingSave(false);
    }
  };

  const reset = () => {
    createMemorySet.reset();
    updateMemorySet.reset();
  };

  return {
    createError: createMemorySet.error,
    isError: createMemorySet.isError || updateMemorySet.isError,
    isSaving,
    reset,
    save,
    saveInFlightRef,
    updateError: updateMemorySet.error,
  };

  async function addCreateIdentity(request: MemorySetUpsertRequest) {
    if (request.clientCreateId) return request;
    const requestFingerprint = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      JSON.stringify(request),
    );
    const identity = resolveClientCreateIdentity(
      createIdentityRef.current,
      requestFingerprint,
      () => Crypto.randomUUID(),
    );
    createIdentityRef.current = identity;
    return { ...request, clientCreateId: identity.clientCreateId };
  }
}
