import { createStore, del, get, set } from "idb-keyval";
import {
  validateEncryptedVaultEnvelope,
  type EncryptedVaultEnvelope,
} from "../crypto/vaultCrypto";

const vaultStore = createStore("zerokit-vault", "encrypted-records");
const vaultKey = "current";

export async function hasVault(): Promise<boolean> {
  const value: unknown = await get(vaultKey, vaultStore);
  if (value === undefined) {
    return false;
  }

  validateEncryptedVaultEnvelope(value);
  return true;
}

export async function saveEncryptedVault(
  envelope: EncryptedVaultEnvelope,
): Promise<void> {
  validateEncryptedVaultEnvelope(envelope);
  await set(vaultKey, envelope, vaultStore);
}

export async function loadEncryptedVault(): Promise<
  EncryptedVaultEnvelope | null
> {
  const value: unknown = await get(vaultKey, vaultStore);
  if (value === undefined) {
    return null;
  }

  validateEncryptedVaultEnvelope(value);
  return value;
}

export async function deleteVault(): Promise<void> {
  await del(vaultKey, vaultStore);
}

export function serializeEnvelopeForExport(
  envelope: EncryptedVaultEnvelope,
): string {
  validateEncryptedVaultEnvelope(envelope);
  return JSON.stringify(envelope, null, 2);
}

export function parseImportedEnvelope(json: string): EncryptedVaultEnvelope {
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch (error) {
    throw new TypeError("Encrypted vault backup is not valid JSON.", {
      cause: error,
    });
  }

  validateEncryptedVaultEnvelope(value);
  return value;
}
