import type { MedicalVaultPayload } from "../crypto/vaultCrypto";

export const SYNTHETIC_DEMO_LABEL =
  "SYNTHETIC DEMO RECORD // NOT A REAL PATIENT";
export const DEMO_PASSPHRASE = "ZeroKit-Demo-Only-2026!";

export const SYNTHETIC_DEMO_PROFILE: MedicalVaultPayload = {
  fullName: "Jordan Sample",
  dob: "1988-04-15",
  bloodType: "O-",
  allergies: [
    "PENICILLIN — SEVERE ANAPHYLAXIS",
    "PEANUTS — SEVERE ANAPHYLAXIS",
  ],
  medications: ["Epinephrine auto-injector", "Albuterol inhaler"],
  conditions: ["Asthma"],
  emergencyNotes: `${SYNTHETIC_DEMO_LABEL}\nSynthetic training record only.`,
  iceContacts: [
    {
      name: "Riley Example",
      relationship: "Sibling",
      phone: "+1-202-555-0147",
    },
    {
      name: "Casey Example",
      relationship: "Friend",
      phone: "+1-202-555-0188",
    },
  ],
  updatedAt: "2026-01-15T12:00:00.000Z",
};
