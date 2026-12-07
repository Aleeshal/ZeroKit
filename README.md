# ZeroKit

ZeroKit is an offline-first emergency preparedness PWA. It keeps a medical
vault, responder QR tools, and emergency playbooks available from the local
application after its assets have been cached by the service worker. It is not
an emergency service or a substitute for professional medical care.

## Local development

Requirements: Node.js 22 or newer.

```sh
npm ci
npm run dev
```

Create and serve a production build:

```sh
npm run build
npm run preview
```

The production build runs the TypeScript project build before Vite. Serve the
PWA from `localhost` or a secure origin so the browser can register its service
worker.

## Architecture

- **PWA shell:** React, TypeScript, Vite, Tailwind CSS, and `vite-plugin-pwa`.
  The service worker precaches generated application assets. Runtime features
  do not depend on remote APIs, fonts, CDNs, or QR services.
- **Encrypted vault:** PBKDF2-HMAC-SHA-256 (600,000 iterations) derives an
  AES-256-GCM key. A fresh random IV is used for each encryption. IndexedDB
  stores the encrypted envelope; the decrypted record and non-extractable
  `CryptoKey` live in React state while unlocked.
- **Session handling:** The vault displays a three-minute inactivity
  countdown. Locking or timeout clears the payload and key from React state.
  The browser does not guarantee secure erasure of JavaScript memory.
- **Responder QR:** Tier 1 is an intentionally plaintext, compact triage
  summary. Tier 2 encodes the encrypted vault envelope. Both tiers enforce a
  450-byte Tier 1 and 1,200-byte Tier 2 payload ceiling, with Error Correction
  M and L respectively. QR generation runs locally in the browser.
- **Emergency playbooks:** Five bundled offline scenarios have actionable
  steps and warnings. The versioned `zerokit.playbooks.v1` localStorage entry
  contains only known playbook step IDs mapped to completion booleans. It does
  not contain medical data or passphrases.
- **Synthetic demo:** Leaving both passphrase fields empty starts a clearly
  labeled, read-only session with a one-time random key. The demo is not saved
  to IndexedDB and cannot be edited or exported. Enter and confirm a private
  passphrase to create an editable, persistent vault from the synthetic profile.

## Verify offline behavior

1. Build and preview the app, then open it once while connected so the service
   worker can install and precache the production assets.
2. Wait for service-worker registration to complete. In browser developer
   tools, confirm the worker is active for this origin.
3. Switch the browser to offline mode and reload. Open Emergency Playbooks and
   check that scenarios and local completion toggles still work.
4. While offline, verify that the vault shell and locally generated QR UI do
   not request third-party resources. The vault itself requires a previously
   created local vault or an encrypted backup.
5. To confirm the checklist's storage boundary, inspect localStorage for
   `zerokit.playbooks.v1`; its value should contain only step IDs and boolean
   values.

The first visit must load the app from its origin before it can be cached.
Service-worker updates also require the browser to reconnect to that origin.

## Security model and limitations

Vault contents are encrypted before being written to IndexedDB. ZeroKit does
not persist the passphrase or decrypted medical data. A lost passphrase cannot
be recovered; maintain a separate secure copy and encrypted backup. Anyone
with both a backup and its passphrase may be able to decrypt the record.

Encryption at rest does not protect an unlocked or compromised device.
Malicious software, browser or operating-system compromise, screen capture,
physical access, or an unlocked session can expose information. The inactivity
lock is not a guaranteed memory wipe. Tier 1 QR deliberately reveals its
encoded summary to anyone who scans, photographs, or captures it.

Do not use a vault created by an earlier build with a shared demo passphrase
for personal data. Treat any personal data in such a vault as exposed, reset
it, and create a new vault with a private passphrase.

Playbooks provide general preparedness information, not diagnosis,
treatment, or professional training. Follow local emergency-service
instructions and seek qualified care. Call your local emergency number when
possible.
