import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpenCheck,
  LockKeyhole,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { LimitationsModal } from "./components/LimitationsModal";
import { MedicalCardView } from "./components/MedicalCardView";
import { PlaybookChecklist } from "./components/PlaybookChecklist";
import { ResponderQrModal } from "./components/ResponderQrModal";
import {
  VaultLockScreen,
  type VaultSession,
} from "./components/VaultLockScreen";
import type {
  EncryptedVaultEnvelope,
  MedicalVaultPayload,
} from "./crypto/vaultCrypto";

const AUTO_LOCK_SECONDS = 3 * 60;
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
type AppView = "vault" | "playbooks";

export function App() {
  const [payload, setPayload] = useState<MedicalVaultPayload | null>(null);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [salt, setSalt] = useState<Uint8Array | null>(null);
  const [envelope, setEnvelope] = useState<EncryptedVaultEnvelope | null>(null);
  const [isReadOnlyDemo, setIsReadOnlyDemo] = useState(false);
  const [activeView, setActiveView] = useState<AppView>("playbooks");
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isLimitationsOpen, setIsLimitationsOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(AUTO_LOCK_SECONDS);
  const lockDeadline = useRef<number | null>(null);

  const lockVault = useCallback(() => {
    lockDeadline.current = null;
    setPayload(null);
    setCryptoKey(null);
    setSalt(null);
    setEnvelope(null);
    setIsReadOnlyDemo(false);
    setIsQrModalOpen(false);
    setSecondsRemaining(AUTO_LOCK_SECONDS);
  }, []);

  const handleUnlock = useCallback((session: VaultSession) => {
    setIsQrModalOpen(false);
    setActiveView("vault");
    lockDeadline.current = Date.now() + AUTO_LOCK_SECONDS * 1000;
    setPayload(session.payload);
    setCryptoKey(session.key);
    setSalt(new Uint8Array(session.salt));
    setEnvelope(session.envelope);
    setIsReadOnlyDemo(session.isReadOnlyDemo);
    setSecondsRemaining(AUTO_LOCK_SECONDS);
  }, []);

  const openResponderQr = useCallback(() => {
    setIsQrModalOpen(true);
  }, []);

  const closeResponderQr = useCallback(() => {
    setIsQrModalOpen(false);
  }, []);

  const closeLimitations = useCallback(() => {
    setIsLimitationsOpen(false);
  }, []);

  const selectView = useCallback((view: AppView) => {
    setActiveView(view);
    setIsQrModalOpen(false);
  }, []);

  useEffect(() => {
    if (!payload || !cryptoKey || !salt) {
      return;
    }

    const refreshDeadline = () => {
      lockDeadline.current = Date.now() + AUTO_LOCK_SECONDS * 1000;
      setSecondsRemaining(AUTO_LOCK_SECONDS);
    };

    const updateCountdown = () => {
      if (lockDeadline.current === null) {
        return;
      }
      const remaining = Math.max(
        0,
        Math.ceil((lockDeadline.current - Date.now()) / 1000),
      );
      setSecondsRemaining(remaining);
      if (remaining === 0) {
        lockVault();
      }
    };

    refreshDeadline();
    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, refreshDeadline, { passive: true });
    }
    const intervalId = window.setInterval(updateCountdown, 1000);

    return () => {
      for (const eventName of ACTIVITY_EVENTS) {
        window.removeEventListener(eventName, refreshDeadline);
      }
      window.clearInterval(intervalId);
    };
  }, [payload, cryptoKey, salt, lockVault]);

  const isUnlocked =
    payload !== null &&
    cryptoKey !== null &&
    salt !== null &&
    envelope !== null;
  const minutes = Math.floor(secondsRemaining / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (secondsRemaining % 60).toString().padStart(2, "0");

  return (
    <div className="app-shell">
      <ConnectionBanner />
      <main id="top" className="shell-main py-8 sm:py-12">
        <div className="space-y-6">
          <header className="flex flex-col justify-between gap-4 border-b border-[#2A3340] pb-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span
                className={`grid h-11 w-11 place-items-center rounded-md border ${
                  isUnlocked
                    ? "border-[#176A50] bg-[#10251F] text-[#10B981]"
                    : "border-[#3A4656] bg-[#121721] text-[#F59E0B]"
                }`}
              >
                {isUnlocked ? (
                  <ShieldCheck aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <LockKeyhole aria-hidden="true" className="h-5 w-5" />
                )}
              </span>
              <div>
                <p className="m-0 font-mono text-xs uppercase tracking-[0.16em] text-[#A7B0BD]">
                  ZeroKit / Offline emergency kit
                </p>
                <p className="mb-0 mt-1 flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isUnlocked ? "bg-[#10B981]" : "bg-[#F59E0B]"
                    }`}
                  />
                  {isUnlocked ? "Vault unlocked in memory" : "Vault locked"}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {isUnlocked && (
                <div
                  className={`flex min-h-11 items-center gap-3 rounded-md border px-4 font-mono ${
                    secondsRemaining <= 30
                      ? "border-[#7F2D2D] bg-[#321719] text-[#FCA5A5]"
                      : "border-[#3A4656] bg-[#121721] text-[#F59E0B]"
                  }`}
                  role="timer"
                  aria-live="off"
                  aria-label={`Automatic lock in ${minutes} minutes ${seconds} seconds`}
                >
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Auto-lock
                  </span>
                  <strong className="text-lg tabular-nums">
                    {minutes}:{seconds}
                  </strong>
                </div>
              )}
              <button
                type="button"
                onClick={() => setIsLimitationsOpen(true)}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#D3D9E1] transition-colors hover:border-[#F59E0B] hover:text-[#F8FAFC]"
              >
                <ShieldAlert aria-hidden="true" className="h-4 w-4" />
                Security &amp; Boundaries
              </button>
            </div>
          </header>

          <nav
            aria-label="Main sections"
            className="flex flex-wrap gap-2 border-b border-[#2A3340] pb-5"
          >
            <button
              type="button"
              onClick={() => selectView("vault")}
              aria-pressed={activeView === "vault"}
              className={`flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors ${
                activeView === "vault"
                  ? "border-[#F59E0B] bg-[#211B10] text-[#F8FAFC]"
                  : "border-[#2A3340] text-[#A7B0BD] hover:border-[#536172] hover:text-[#F8FAFC]"
              }`}
            >
              <LockKeyhole aria-hidden="true" className="h-4 w-4" />
              Medical Vault
              <span className="font-mono text-[10px] uppercase tracking-wider">
                {isUnlocked ? "Open" : "Locked"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => selectView("playbooks")}
              aria-pressed={activeView === "playbooks"}
              className={`flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors ${
                activeView === "playbooks"
                  ? "border-[#F59E0B] bg-[#211B10] text-[#F8FAFC]"
                  : "border-[#2A3340] text-[#A7B0BD] hover:border-[#536172] hover:text-[#F8FAFC]"
              }`}
            >
              <BookOpenCheck aria-hidden="true" className="h-4 w-4" />
              Emergency Playbooks
            </button>
            {isUnlocked && activeView === "vault" && (
              <button
                type="button"
                onClick={openResponderQr}
                className="flex min-h-11 items-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#F59E0B]"
              >
                <QrCode aria-hidden="true" className="h-4 w-4" />
                Responder QR
              </button>
            )}
          </nav>

          {activeView === "playbooks" ? (
            <PlaybookChecklist />
          ) : isUnlocked && payload && cryptoKey && salt && envelope ? (
            <MedicalCardView
              payload={payload}
              cryptoKey={cryptoKey}
              salt={salt}
              envelope={envelope}
              isReadOnlyDemo={isReadOnlyDemo}
              onPayloadChange={setPayload}
              onEnvelopeChange={setEnvelope}
              onOpenResponderQr={openResponderQr}
              onLock={lockVault}
            />
          ) : (
            <VaultLockScreen onUnlock={handleUnlock} />
          )}

          {isUnlocked &&
            activeView === "vault" &&
            isQrModalOpen &&
            payload &&
            envelope && (
              <ResponderQrModal
                payload={payload}
                envelope={envelope}
                allowTier2={!isReadOnlyDemo}
                onClose={closeResponderQr}
              />
          )}
          {isLimitationsOpen && (
            <LimitationsModal onClose={closeLimitations} />
          )}
        </div>
      </main>
    </div>
  );
}
