import {
  arrayBufferToBytes,
  base64ToBytes,
  bytesToArrayBuffer,
  bytesToBase64,
  bytesToUtf8,
  randomBytes,
  utf8ToBytes,
} from "./encoding";

export interface EmergencyContact {
  name: string;
  relationship: string;
  phone: string;
}

export interface MedicalVaultPayload {
  fullName: string;
  dob: string;
  bloodType: string;
  allergies: string[];
  medications: string[];
  conditions: string[];
  emergencyNotes: string;
  iceContacts: EmergencyContact[];
  updatedAt: string;
}

export interface EncryptedVaultEnvelope {
  version: 1;
  kdf: "PBKDF2-SHA256";
  iterations: 600000;
  saltB64: string;
  ivB64: string;
  ciphertextB64: string;
  updatedAt: string;
}

export const VAULT_KDF_ITERATIONS = 600000;
export const VAULT_SALT_BYTES = 16;
export const VAULT_IV_BYTES = 12;

const payloadKeys = [
  "fullName",
  "dob",
  "bloodType",
  "allergies",
  "medications",
  "conditions",
  "emergencyNotes",
  "iceContacts",
  "updatedAt",
];
const contactKeys = ["name", "relationship", "phone"];
const envelopeKeys = [
  "version",
  "kdf",
  "iterations",
  "saltB64",
  "ivB64",
  "ciphertextB64",
  "updatedAt",
];

export class VaultAuthenticationError extends Error {
  constructor(options?: ErrorOptions) {
    super(
      "Vault authentication failed. The passphrase may be incorrect or the data may be damaged.",
      options,
    );
    this.name = "VaultAuthenticationError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: string[]): boolean {
  const actualKeys = Object.keys(value).sort();
  const expectedKeys = [...keys].sort();
  return (
    actualKeys.length === expectedKeys.length &&
    actualKeys.every((key, index) => key === expectedKeys[index])
  );
}

function isValidTimestamp(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length > 0 &&
    Number.isFinite(Date.parse(value))
  );
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function validateMedicalVaultPayload(
  value: unknown,
): asserts value is MedicalVaultPayload {
  if (!isRecord(value) || !hasExactKeys(value, payloadKeys)) {
    throw new TypeError("Vault payload does not match the supported schema.");
  }

  const hasStringFields =
    typeof value.fullName === "string" &&
    typeof value.dob === "string" &&
    typeof value.bloodType === "string" &&
    typeof value.emergencyNotes === "string";

  if (
    !hasStringFields ||
    !isStringArray(value.allergies) ||
    !isStringArray(value.medications) ||
    !isStringArray(value.conditions) ||
    !Array.isArray(value.iceContacts) ||
    !isValidTimestamp(value.updatedAt)
  ) {
    throw new TypeError("Vault payload contains invalid field values.");
  }

  for (const contact of value.iceContacts) {
    if (
      !isRecord(contact) ||
      !hasExactKeys(contact, contactKeys) ||
      typeof contact.name !== "string" ||
      typeof contact.relationship !== "string" ||
      typeof contact.phone !== "string"
    ) {
      throw new TypeError("Vault payload contains an invalid emergency contact.");
    }
  }
}

export function validateEncryptedVaultEnvelope(
  value: unknown,
): asserts value is EncryptedVaultEnvelope {
  if (!isRecord(value) || !hasExactKeys(value, envelopeKeys)) {
    throw new TypeError(
      "Encrypted vault envelope does not match the supported schema.",
    );
  }

  if (
    value.version !== 1 ||
    value.kdf !== "PBKDF2-SHA256" ||
    value.iterations !== VAULT_KDF_ITERATIONS ||
    typeof value.saltB64 !== "string" ||
    typeof value.ivB64 !== "string" ||
    typeof value.ciphertextB64 !== "string" ||
    !isValidTimestamp(value.updatedAt)
  ) {
    throw new TypeError("Encrypted vault envelope contains invalid field values.");
  }

  if (
    base64ToBytes(value.saltB64).byteLength !== VAULT_SALT_BYTES ||
    base64ToBytes(value.ivB64).byteLength !== VAULT_IV_BYTES ||
    base64ToBytes(value.ciphertextB64).byteLength < 16
  ) {
    throw new TypeError("Encrypted vault envelope contains invalid cryptographic data.");
  }
}

function webCrypto(): Crypto {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) {
    throw new Error("Web Crypto is unavailable in this browser.");
  }
  return cryptoApi;
}

function assertVaultKey(key: CryptoKey, usage: KeyUsage): void {
  if (
    key.algorithm.name !== "AES-GCM" ||
    key.extractable ||
    !key.usages.includes(usage)
  ) {
    throw new TypeError("A non-extractable AES-GCM vault key is required.");
  }
}

export async function deriveVaultKey(
  passphrase: string,
  salt: Uint8Array,
): Promise<CryptoKey> {
  if (passphrase.length === 0) {
    throw new TypeError("A non-empty passphrase is required.");
  }
  if (salt.byteLength !== VAULT_SALT_BYTES) {
    throw new RangeError(`Vault salt must be ${VAULT_SALT_BYTES} bytes.`);
  }

  const cryptoApi = webCrypto();
  const material = await cryptoApi.subtle.importKey(
    "raw",
    bytesToArrayBuffer(utf8ToBytes(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );

  return cryptoApi.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: bytesToArrayBuffer(salt),
      iterations: VAULT_KDF_ITERATIONS,
      hash: "SHA-256",
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encryptVault(
  payload: MedicalVaultPayload,
  passphrase: string,
  salt: Uint8Array = randomBytes(VAULT_SALT_BYTES),
): Promise<EncryptedVaultEnvelope> {
  validateMedicalVaultPayload(payload);
  const saltCopy = new Uint8Array(salt);
  const key = await deriveVaultKey(passphrase, saltCopy);
  return encryptVaultWithKey(payload, key, saltCopy);
}

export async function encryptVaultWithKey(
  payload: MedicalVaultPayload,
  key: CryptoKey,
  salt: Uint8Array,
): Promise<EncryptedVaultEnvelope> {
  validateMedicalVaultPayload(payload);
  assertVaultKey(key, "encrypt");
  if (salt.byteLength !== VAULT_SALT_BYTES) {
    throw new RangeError(`Vault salt must be ${VAULT_SALT_BYTES} bytes.`);
  }

  const cryptoApi = webCrypto();
  const iv = randomBytes(VAULT_IV_BYTES);
  const ciphertext = await cryptoApi.subtle.encrypt(
    { name: "AES-GCM", iv: bytesToArrayBuffer(iv) },
    key,
    bytesToArrayBuffer(utf8ToBytes(JSON.stringify(payload))),
  );

  return {
    version: 1,
    kdf: "PBKDF2-SHA256",
    iterations: VAULT_KDF_ITERATIONS,
    saltB64: bytesToBase64(salt),
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(arrayBufferToBytes(ciphertext)),
    updatedAt: payload.updatedAt,
  };
}

export async function decryptVault(
  envelope: EncryptedVaultEnvelope,
  passphrase: string,
): Promise<MedicalVaultPayload> {
  validateEncryptedVaultEnvelope(envelope);
  const salt = base64ToBytes(envelope.saltB64);
  const key = await deriveVaultKey(passphrase, salt);
  return decryptVaultWithKey(envelope, key);
}

export async function decryptVaultWithKey(
  envelope: EncryptedVaultEnvelope,
  key: CryptoKey,
): Promise<MedicalVaultPayload> {
  validateEncryptedVaultEnvelope(envelope);
  assertVaultKey(key, "decrypt");

  const cryptoApi = webCrypto();
  let plaintext: ArrayBuffer;
  try {
    plaintext = await cryptoApi.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: bytesToArrayBuffer(base64ToBytes(envelope.ivB64)),
      },
      key,
      bytesToArrayBuffer(base64ToBytes(envelope.ciphertextB64)),
    );
  } catch (error) {
    throw new VaultAuthenticationError({ cause: error });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(bytesToUtf8(arrayBufferToBytes(plaintext)));
  } catch (error) {
    throw new TypeError("Decrypted vault data is not valid UTF-8 JSON.", {
      cause: error,
    });
  }

  validateMedicalVaultPayload(parsed);
  return parsed;
}
