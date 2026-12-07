import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

interface LimitationsModalProps {
  onClose: () => void;
}

export function LimitationsModal({ onClose }: LimitationsModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) {
        return;
      }

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement) {
        previousFocus.focus();
      }
    };
  }, [onClose]);

  function handleBackdropClick(event: React.MouseEvent<HTMLDivElement>) {
    if (event.target === event.currentTarget) {
      onClose();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#595639] p-3 sm:p-6"
      onMouseDown={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="limitations-title"
        aria-describedby="limitations-intro"
        className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-[#848058] bg-[#F4E1D5]"
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#848058] bg-[#F4E1D5] px-5 py-5 sm:px-7">
          <div>
            <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#6A2226]">
              Security & boundaries
            </p>
            <h2
              id="limitations-title"
              className="m-0 text-2xl font-semibold tracking-tight text-[#6A2226] sm:text-3xl"
            >
              Know what this vault can protect
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close Security & Boundaries"
            className="grid h-11 w-11 shrink-0 place-items-center border border-[#848058] text-[#595639] hover:border-[#6A2226] hover:text-[#6A2226] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#6A2226]"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 px-5 py-6 sm:px-7">
          <p
            id="limitations-intro"
            className="m-0 text-sm leading-6 text-[#595639]"
          >
            ZeroKit is an offline-first preparedness tool, not a medical
            service, a substitute for emergency responders, or protection
            against a compromised device.
          </p>

          <section className="rounded-md border border-[#848058] bg-[#F4E1D5] p-4 sm:p-5">
            <h3 className="mb-2 font-semibold text-[#6A2226]">
              Local encryption at rest
            </h3>
            <p className="m-0 text-sm leading-6 text-[#595639]">
              The vault derives a 256-bit key with PBKDF2-HMAC-SHA-256 using
              600,000 iterations, then encrypts the record with AES-256-GCM and
              a fresh random IV. The non-extractable CryptoKey and decrypted
              payload are held in application memory while unlocked. IndexedDB
              stores the encrypted envelope, not the plaintext record.
            </p>
          </section>

          <section className="rounded-md border border-[#848058] bg-[#F4E1D5] p-4 sm:p-5">
            <h3 className="mb-2 font-semibold text-[#6A2226]">
              Passphrase and recovery
            </h3>
            <p className="m-0 text-sm leading-6 text-[#595639]">
              ZeroKit does not store or recover your passphrase. If it is lost,
              the encrypted vault cannot be unlocked; keep a secure copy of
              your passphrase and an encrypted backup. Anyone who obtains the
              passphrase and backup may be able to decrypt the record. Clearing
              this site’s browser data can permanently delete the local vault
              and checklist progress. A vault created by an earlier build with
              a shared demo passphrase must not be used for personal data; reset
              it and create a new vault with your own private passphrase.
            </p>
          </section>

          <section className="rounded-md border border-[#848058] bg-[#F4E1D5] p-4 sm:p-5">
            <h3 className="mb-2 font-semibold text-[#6A2226]">
              Tier 1 responder QR shares plaintext
            </h3>
            <p className="m-0 text-sm leading-6 text-[#595639]">
              Tier 1 is deliberately readable without ZeroKit: scanning it
              exposes its limited triage summary, and a camera or screenshot
              can retain a copy. Use it only when you accept that disclosure.
              Tier 2 shares the encrypted envelope and requires the passphrase
              and compatible ZeroKit functionality to read.
            </p>
          </section>

          <section className="rounded-md border border-[#848058] bg-[#F4E1D5] p-4 sm:p-5">
            <h3 className="mb-2 font-semibold text-[#6A2226]">
              Inactivity lock and device limits
            </h3>
            <p className="m-0 text-sm leading-6 text-[#595639]">
              The vault locks after three minutes without detected activity and
              clears the key and payload from React state. This is not a
              guaranteed secure memory wipe. A person using an unlocked device,
              malicious software, a compromised browser or operating system,
              screen capture, or physical access may expose data. Local
              encrypted data can also be deleted or tampered with.
            </p>
          </section>

          <section
            className="rounded-md border border-[#6A2226] bg-[#F4E1D5] p-4 sm:p-5"
            aria-labelledby="medical-disclaimer-title"
          >
            <h3
              id="medical-disclaimer-title"
              className="mb-2 flex items-center gap-2 font-semibold text-[#6A2226]"
            >
              <AlertTriangle aria-hidden="true" className="h-4 w-4" />
              Medical and emergency disclaimer
            </h3>
            <p className="m-0 text-sm leading-6 text-[#6A2226]">
              Playbooks are general preparedness information, not diagnosis,
              treatment, or professional training. Situations vary; follow
              local emergency-service instructions and seek qualified medical
              care. Call your local emergency number when possible. Synthetic
              demo information is not a real patient record.
            </p>
          </section>

          <div className="flex justify-end border-t border-[#848058] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 bg-[#6A2226] px-5 text-sm font-semibold text-[#F4E1D5] transition hover:bg-[#595639]"
            >
              I understand
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
