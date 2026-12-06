import { useCallback, useEffect, useRef, useState } from "react";
import { LockKeyhole, QrCode, ShieldCheck } from "lucide-react";
import { ConnectionBanner } from "./components/ConnectionBanner";
import { MedicalCardView } from "./components/MedicalCardView";
import { ResponderQrModal } from "./components/ResponderQrModal";
import {
  VaultLockScreen,
  type VaultSession,
} from "./components/VaultLockScreen";
import type { MedicalVaultPayload } from "./crypto/vaultCrypto";

const AUTO_LOCK_SECONDS = 3 * 60;
const ACTIVITY_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;

export function App() {
  const [payload, setPayload] = useState<MedicalVaultPayload | null>(null);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [salt, setSalt] = useState<Uint8Array | null>(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(AUTO_LOCK_SECONDS);
  const lockDeadline = useRef<number | null>(null);

  const lockVault = useCallback(() => {
    lockDeadline.current = null;
    setPayload(null);
    setCryptoKey(null);
    setSalt(null);
    setIsQrModalOpen(false);
    setSecondsRemaining(AUTO_LOCK_SECONDS);
  }, []);

  const handleUnlock = useCallback((session: VaultSession) => {
    setIsQrModalOpen(false);
    lockDeadline.current = Date.now() + AUTO_LOCK_SECONDS * 1000;
    setPayload(session.payload);
    setCryptoKey(session.key);
    setSalt(new Uint8Array(session.salt));
    setSecondsRemaining(AUTO_LOCK_SECONDS);
  }, []);

  const openResponderQr = useCallback(() => {
    setIsQrModalOpen(true);
  }, []);

  const closeResponderQr = useCallback(() => {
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

  const isUnlocked = payload !== null && cryptoKey !== null && salt !== null;
  const minutes = Math.floor(secondsRemaining / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (secondsRemaining % 60).toString().padStart(2, "0");

  return (
    <div className="app-shell">
      <ConnectionBanner />
      <main id="top" className="shell-main py-8 sm:py-12">
        {isUnlocked && payload && cryptoKey && salt ? (
          <div className="space-y-6">
            <header className="flex flex-col justify-between gap-4 border-b border-[#2A3340] pb-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-md border border-[#176A50] bg-[#10251F] text-[#10B981]">
                  <ShieldCheck aria-hidden="true" className="h-5 w-5" />
                </span>
                <div>
                  <p className="m-0 font-mono text-xs uppercase tracking-[0.16em] text-[#A7B0BD]">
                    ZeroKit / Secure workspace
                  </p>
                  <p className="mb-0 mt-1 flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                    <span className="h-2 w-2 rounded-full bg-[#10B981]" />
                    Vault unlocked in memory
                  </p>
                </div>
              </div>
              <div
                className={`flex min-h-11 items-center gap-3 self-start rounded-md border px-4 font-mono sm:self-auto ${
                  secondsRemaining <= 30
                    ? "border-[#7F2D2D] bg-[#321719] text-[#FCA5A5]"
                    : "border-[#3A4656] bg-[#121721] text-[#F59E0B]"
                }`}
                role="timer"
                aria-live="off"
                aria-label={`Automatic lock in ${minutes} minutes ${seconds} seconds`}
              >
                <LockKeyhole aria-hidden="true" className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wide">
                  Auto-lock
                </span>
                <strong className="text-lg tabular-nums">
                  {minutes}:{seconds}
                </strong>
              </div>
            </header>

            <nav
              aria-label="Vault sections"
              className="flex flex-wrap gap-2 border-b border-[#2A3340] pb-5"
            >
              <a
                href="#medical-record"
                className="flex min-h-11 items-center rounded-md bg-[#181F2A] px-4 text-sm font-semibold text-[#F8FAFC] ring-1 ring-[#3A4656]"
              >
                Medical Record
              </a>
              <button
                type="button"
                onClick={openResponderQr}
                className="flex min-h-11 items-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
              >
                <QrCode aria-hidden="true" className="h-4 w-4" />
                Responder QR
              </button>
              <span
                aria-disabled="true"
                className="flex min-h-11 items-center gap-2 rounded-md border border-[#2A3340] px-4 text-sm text-[#7D8795]"
              >
                Emergency Playbooks <span className="font-mono text-[10px]">PHASE 5</span>
              </span>
            </nav>

            <div id="medical-record">
              <MedicalCardView
                payload={payload}
                cryptoKey={cryptoKey}
                salt={salt}
                onPayloadChange={setPayload}
                onOpenResponderQr={openResponderQr}
                onLock={lockVault}
              />
            </div>
            {isQrModalOpen && (
              <ResponderQrModal payload={payload} onClose={closeResponderQr} />
            )}
          </div>
        ) : (
          <VaultLockScreen onUnlock={handleUnlock} />
        )}
      </main>
    </div>
  );
}
