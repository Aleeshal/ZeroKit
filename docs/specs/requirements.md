# ZeroKit Functional Requirements

These requirements target SafeSpace Hacks judging priorities: meaningful safety benefit, a working and practical implementation, trustworthy privacy, and clear, usable presentation.

## FR-1: Verified Offline PWA Shell
- Precache the application shell and required assets with a Service Worker.
- After precaching, make zero runtime network calls; show connection and offline-cache readiness clearly.

## FR-2: Encrypted Medical/ICE Vault
- Let users create and unlock a passphrase-protected vault for medical details and emergency contacts.
- Use PBKDF2-SHA256 with 600,000 iterations and AES-256-GCM. Persist ciphertext only in IndexedDB; keep non-extractable keys and plaintext in RAM.
- Auto-lock after 3 minutes of inactivity; support manual lock, encrypted backup/restore, and local vault deletion.

## FR-3: 1-Click Synthetic Judge Demo
- Offer a one-click demo using clearly fictional profile data, so judges can explore the product without entering personal information.
- Keep all demo names, medical details, and contact values synthetic; include no real PII or credentials.

## FR-4: Two-Tier <=280-char Offline Responder QR
- Generate an offline-scannable QR from unlocked vault data, with a minimal ICE tier and an optional fuller medical tier.
- Enforce a hard maximum payload of 280 characters and clearly disclose that QR contents are readable as plain text when scanned.

## FR-5: Zero-Signal Emergency Playbooks
- Make concise, actionable emergency checklists available offline without unlocking the vault.
- Cover power outage, earthquake/severe weather, and lost wallet or compromised phone; persist only non-sensitive checklist progress locally.

## FR-6: Privacy & Honest Limitations Modal
- Explain local encrypted storage, the risk of losing data when browser site data is cleared, and that forgotten passphrases cannot be recovered.
- Explain the plaintext visibility of responder QR data and the need to share it knowingly.
- State clearly that the app is an emergency-preparedness aid, not a substitute for emergency services or professional medical advice.
