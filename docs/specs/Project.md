# ZeroKit Project Specification

## Overview
ZeroKit is an offline-first emergency-preparedness PWA for zero-signal situations. It provides an encrypted medical and ICE vault, a responder QR, and practical emergency playbooks. Its SafeSpace Hacks goal is to demonstrate useful safety functionality with privacy, clear limitations, and an immediate synthetic-data demo.

## Architecture
- **Offline shell:** Service Worker precaches the app; after precaching, the app makes no runtime network calls.
- **Vault:** Browser Web Crypto derives a key with PBKDF2-SHA256 (600,000 iterations) and encrypts with AES-256-GCM. Persist ciphertext only in IndexedDB; keep non-extractable keys and decrypted data in RAM, with a 3-minute inactivity auto-lock.
- **Emergency access:** Generate a two-tier, offline responder QR from unlocked data; make emergency playbooks available without unlocking.
- **Demo and disclosure:** Provide fictional demo data and explain privacy boundaries and limitations in the app.

## Tech stack
React 19, TypeScript (strict), Vite 6, Tailwind CSS v4, `vite-plugin-pwa`/Workbox, browser Web Crypto, IndexedDB, `qrcode.react`, and `lucide-react`. Keep dependencies and assets local; do not use external font or CDN links.

## Folder structure
```text
ZeroKit/
├── Agent.md
├── docs/
│   └── specs/
│       ├── Project.md
│       └── requirements.md
├── public/
│   └── icons/
└── src/
    ├── crypto/
    ├── storage/
    ├── data/
    └── components/
```

## Six-phase build tracker
- [ ] **Phase 1 — Offline PWA shell:** precaching, offline status, and locally bundled visual foundation.
- [ ] **Phase 2 — Encrypted vault:** create, unlock, edit, auto-lock, backup, and wipe.
- [ ] **Phase 3 — Responder QR:** minimal/full modes with a strict 280-character limit.
- [ ] **Phase 4 — Emergency playbooks:** offline checklists available without vault access.
- [ ] **Phase 5 — Demo and disclosure:** synthetic judge demo and privacy/limitations modal.
- [ ] **Phase 6 — Verification and submission:** offline/security checks, accessibility review, and SafeSpace Hacks demo materials.
