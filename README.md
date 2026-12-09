# ZeroKit

**Offline-first emergency medical vault, two-tier responder QR transponder, and zero-signal crisis field manual.**

ZeroKit is a zero-knowledge Progressive Web App (PWA) designed to keep critical patient triage records, offline responder QR handoffs, and emergency checklists accessible when cellular networks, power grids, and cloud health portals fail. Once precached by its Service Worker, the entire application runs **100% locally in the browser** with zero remote APIs, third-party fonts, CDNs, or network calls.

> **Medical & Emergency Disclaimer:** ZeroKit is a personal preparedness and triage reference tool—not an emergency service or a substitute for professional medical care. Always contact local emergency services and follow qualified responder instructions when possible.

---

## Key Features

### 1. Zero-Knowledge Client-Side Medical Vault
- **Strong Local Key Derivation:** Passphrases are never stored or transmitted. Keys are derived in-browser via Web Crypto `PBKDF2-HMAC-SHA-256` (**`600,000` iterations**) into a non-extractable `AES-256-GCM` `CryptoKey` held only in React state while unlocked.
- **Authenticated Encryption at Rest:** Every save generates a fresh random `12`-byte Initialization Vector (IV) and writes only the encrypted envelope (`salt`, `iv`, `ciphertext`, and KDF parameters) to `IndexedDB`. No plaintext medical fields or cleartext update timestamps touch disk.
- **3-Minute Inactivity Auto-Lock:** Displays a live countdown and immediately clears the decrypted record, `CryptoKey`, and any open QR modal from memory on lock or timeout.
- **Ephemeral Read-Only Demo Mode:** Leaving both passphrase fields empty opens a labeled, read-only synthetic patient record (`O-`, severe allergies, ICE contacts) backed by a single-use random in-memory key—never saved to `IndexedDB` and barred from editing or export. Entering and confirming a private passphrase creates a persistent, editable vault.
- **Portable Encrypted Backups:** Export and re-import `.json` encrypted vault envelopes offline across devices.

### 2. Offline Two-Tier Responder QR Transponder
Generated 100% locally via HTML5 Canvas (`qrcode`) with zero external QR services:
- **Tier 1 — Critical Triage Summary (`<= 450` bytes, Error Correction `M`):** Intentionally plaintext, high-contrast summary (full name, DOB, blood type, critical allergies, primary ICE contact, and emergency notes) formatted for instant smartphone camera scanning by first responders.
- **Tier 2 — Full Encrypted Envelope (`<= 1,200` bytes, Error Correction `L`):** Encodes the complete `AES-256-GCM` ciphertext envelope for zero-plaintext device-to-device handoff or offline recovery.

### 3. Locked-Mode Emergency Playbooks
Five bundled crisis protocols remain accessible **even while the medical vault stays locked**:
1. **Severe Bleeding & Trauma**
2. **Anaphylaxis & Airway Emergency**
3. **Earthquake & Structural Collapse**
4. **Grid Blackout & Zero-Signal Comms**
5. **Lost Wallet & Compromised Phone**

Checklist progress is persisted in `localStorage` under `zerokit.playbooks.v1`, storing **only known playbook step IDs mapped to completion booleans**—completely isolated from medical records and passphrases.

---

## Technical Architecture

| Layer | Implementation |
| :--- | :--- |
| **Frontend & PWA** | React 19, TypeScript, Vite 6, Tailwind CSS v4, `vite-plugin-pwa` (Workbox asset precaching) |
| **Cryptography** | Native Web Crypto API (`PBKDF2-HMAC-SHA-256` @ 600,000 iterations + `AES-256-GCM` with fresh 12-byte IVs) |
| **Client Storage** | `IndexedDB` (`idb-keyval`) for ciphertext envelopes; `localStorage` (`zerokit.playbooks.v1`) for checklist booleans |
| **Offline QR Engine** | Local in-browser `qrcode` renderer (Tier 1: `450B` / EC `M`; Tier 2: `1,200B` / EC `L`) |
| **Design System** | Zero-gradient, 3-color flat field-manual palette (`#F4E1D5` Parchment, `#848058` / `#595639` Field Olive, `#6A2226` Oxblood) |
| **Network Policy** | Zero outbound network calls, external fonts, analytics, or CDNs at runtime |

### Repository Layout
```text
src/
├── components/
│   ├── ConnectionBanner.tsx    # Top status bar, offline indicator & live auto-lock countdown
│   ├── LandingBriefing.tsx     # Field-manual overview & one-click workspace entry
│   ├── VaultLockScreen.tsx     # Passphrase unlock/setup, read-only demo & backup import
│   ├── MedicalCardView.tsx     # High-contrast triage card, ICE tel: actions & inline editor
│   ├── ResponderQrModal.tsx    # Local Tier 1 (Triage) & Tier 2 (Encrypted) QR modal
│   ├── PlaybookChecklist.tsx   # Locked-mode interactive crisis checklists
│   └── LimitationsModal.tsx    # Cryptographic guarantees & threat-model disclosure
├── crypto/
│   ├── vaultCrypto.ts          # PBKDF2-SHA256 (600k) & AES-256-GCM encryption/decryption
│   └── qrSerializer.ts         # Deterministic Tier 1 & Tier 2 QR byte-bounded encoders
├── storage/
│   ├── vaultDb.ts              # Ciphertext-only IndexedDB persistence
│   └── checklistStore.ts       # Boolean-only localStorage checklist store
├── data/
│   ├── demoRecord.ts           # Synthetic patient triage profile
│   └── emergencyPlaybooks.ts   # Bundled offline emergency response playbooks
└── App.tsx                     # Landing/workspace routing, auto-lock timer & state orchestration
