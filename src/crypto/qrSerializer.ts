import {
  validateEncryptedVaultEnvelope,
  validateMedicalVaultPayload,
  type EncryptedVaultEnvelope,
  type MedicalVaultPayload,
} from "./vaultCrypto";

export const TIER1_QR_MAX_BYTES = 450;
export const TIER2_QR_MAX_BYTES = 1_200;

export interface SerializedQrPayload {
  payload: string;
  byteLength: number;
  maxCapacityBytes: number;
  remainingBytes: number;
  fitsCapacity: boolean;
}

const utf8Encoder = new TextEncoder();

function byteLength(value: string): number {
  return utf8Encoder.encode(value).byteLength;
}

function cleanLine(value: string): string {
  return value
    .replace(/[\u0000-\u001f\u007f-\u009f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncateUtf8(value: string, maximumBytes: number): string {
  if (byteLength(value) <= maximumBytes) {
    return value;
  }

  const suffix = "…";
  const suffixBytes = byteLength(suffix);
  if (maximumBytes < suffixBytes) {
    return "";
  }

  let result = "";
  let resultBytes = 0;
  for (const character of value) {
    const characterBytes = byteLength(character);
    if (resultBytes + characterBytes + suffixBytes > maximumBytes) {
      break;
    }
    result += character;
    resultBytes += characterBytes;
  }

  return `${result}${suffix}`;
}

function withCapacity(payload: string, maxCapacityBytes: number): SerializedQrPayload {
  const payloadBytes = byteLength(payload);
  return {
    payload,
    byteLength: payloadBytes,
    maxCapacityBytes,
    remainingBytes: maxCapacityBytes - payloadBytes,
    fitsCapacity: payloadBytes <= maxCapacityBytes,
  };
}

export function serializeTier1CriticalQr(
  payload: MedicalVaultPayload,
): SerializedQrPayload {
  validateMedicalVaultPayload(payload);

  const name = truncateUtf8(cleanLine(payload.fullName) || "Not provided", 48);
  const dob = truncateUtf8(cleanLine(payload.dob) || "Not provided", 16);
  const bloodType = truncateUtf8(
    cleanLine(payload.bloodType) || "Not provided",
    8,
  );
  const allergies = truncateUtf8(
    payload.allergies.map(cleanLine).filter(Boolean).join(", ") ||
      "None recorded",
    120,
  );
  const primaryContact = payload.iceContacts[0];
  const iceContact = primaryContact
    ? `${truncateUtf8(cleanLine(primaryContact.name) || "Not provided", 32)} / ${truncateUtf8(cleanLine(primaryContact.phone) || "Not provided", 24)}`
    : "None recorded";
  const lines = [
    "ZEROKIT // EMERGENCY ID",
    `Name: ${name}`,
    `DOB: ${dob}`,
    `Blood Type: ${bloodType}`,
    `Allergies: ${allergies}`,
    `Primary ICE: ${iceContact}`,
    "Emergency Notes:",
  ];
  const notesPrefix = `${lines.join("\n")} `;
  const noteCapacity = Math.max(
    0,
    TIER1_QR_MAX_BYTES - byteLength(notesPrefix),
  );
  const notes = truncateUtf8(
    cleanLine(payload.emergencyNotes) || "None recorded",
    noteCapacity,
  );

  return withCapacity(
    `${notesPrefix}${notes}`,
    TIER1_QR_MAX_BYTES,
  );
}

export function serializeTier2EncryptedQr(
  envelope: EncryptedVaultEnvelope,
): SerializedQrPayload {
  validateEncryptedVaultEnvelope(envelope);
  return withCapacity(JSON.stringify(envelope), TIER2_QR_MAX_BYTES);
}
