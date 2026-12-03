# ZeroKit Agent Guardrails

## Engineering and security
- After Service Worker precaching completes, make zero runtime network calls. Do not add analytics, remote APIs, or external CDN/font links.
- Never persist sensitive data in plaintext. Store vault data only as PBKDF2-SHA256 (600,000 iterations) derived, AES-256-GCM ciphertext in IndexedDB.
- Keep decrypted data and non-extractable `CryptoKey`s (`extractable: false`) in memory only. Auto-lock and clear decrypted state after 3 minutes of inactivity.
- Use synthetic demo data only. Never include real PII, medical records, or credentials in code, fixtures, logs, or demos.

## UI work
- Before building or styling any UI component, read `.agents/skills/design-taste-frontend/SKILL.md`.
- Apply a high-contrast obsidian emergency field-kit aesthetic. Bundle required assets locally; use no external font or CDN links.
