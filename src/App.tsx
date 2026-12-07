import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpenCheck,
  LockKeyhole,
  QrCode,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { ConnectionBanner } from "./components/ConnectionBanner";
import type { AppScreen, CacheStatus } from "./components/ConnectionBanner";
import { LandingBriefing } from "./components/LandingBriefing";
import { LimitationsModal } from "./components/LimitationsModal";
import { MedicalCardView } from "./components/MedicalCardView";
import { PlaybookChecklist } from "./components/PlaybookChecklist";
import { ResponderQrModal } from "./components/ResponderQrModal";
import {
  createReadOnlyDemoSession,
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
  const [screen, setScreen] = useState<AppScreen>("landing");
  const [payload, setPayload] = useState<MedicalVaultPayload | null>(null);
  const [cryptoKey, setCryptoKey] = useState<CryptoKey | null>(null);
  const [salt, setSalt] = useState<Uint8Array | null>(null);
  const [envelope, setEnvelope] = useState<EncryptedVaultEnvelope | null>(null);
  const [isReadOnlyDemo, setIsReadOnlyDemo] = useState(false);
  const [activeView, setActiveView] = useState<AppView>("playbooks");
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isLimitationsOpen, setIsLimitationsOpen] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(AUTO_LOCK_SECONDS);
  const [cacheStatus, setCacheStatus] = useState<CacheStatus>("loading");
  const [focusVaultRequested, setFocusVaultRequested] = useState(false);
  const lockDeadline = useRef<number | null>(null);

  const isUnlocked =
    payload !== null &&
    cryptoKey !== null &&
    salt !== null &&
    envelope !== null;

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
    setScreen("workspace");
    setActiveView("vault");
    lockDeadline.current = Date.now() + AUTO_LOCK_SECONDS * 1000;
    setPayload(session.payload);
    setCryptoKey(session.key);
    setSalt(new Uint8Array(session.salt));
    setEnvelope(session.envelope);
    setIsReadOnlyDemo(session.isReadOnlyDemo);
    setSecondsRemaining(AUTO_LOCK_SECONDS);
  }, []);

  const handleLaunchDemo = useCallback(async () => {
    if (
      isUnlocked &&
      !window.confirm(
        "Starting the read-only demo replaces the current in-memory session. Any unsaved edits will be lost. Continue?",
      )
    ) {
      return;
    }

    handleUnlock(await createReadOnlyDemoSession());
  }, [handleUnlock, isUnlocked]);

  const handleCacheStatusChange = useCallback((status: CacheStatus) => {
    setCacheStatus(status);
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
    setScreen("workspace");
    setActiveView(view);
    setIsQrModalOpen(false);
  }, []);

  const openVaultFromBriefing = useCallback(() => {
    setScreen("workspace");
    setActiveView("vault");
    setIsQrModalOpen(false);
    setFocusVaultRequested(true);
  }, []);

  const returnToLanding = useCallback(() => {
    setScreen("landing");
    setIsQrModalOpen(false);
    setIsLimitationsOpen(false);
    setFocusVaultRequested(false);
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

  useEffect(() => {
    if (
      screen !== "workspace" ||
      !focusVaultRequested ||
      activeView !== "vault"
    ) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      const target = document.getElementById(
        isUnlocked ? "vault-workspace" : "vault-lock-screen",
      );
      if (!target) {
        return;
      }

      const behavior = window.matchMedia("(prefers-reduced-motion: reduce)")
        .matches
        ? "auto"
        : "smooth";
      target.scrollIntoView({ behavior, block: "start" });
      target.focus({ preventScroll: true });
      setFocusVaultRequested(false);
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [activeView, focusVaultRequested, isUnlocked, screen]);

  const minutes = Math.floor(secondsRemaining / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (secondsRemaining % 60).toString().padStart(2, "0");

  return (
    <div className="app-shell">
      <ConnectionBanner
        screen={screen}
        onCacheStatusChange={handleCacheStatusChange}
        onEnterWorkspace={() => setScreen("workspace")}
        onReturnHome={returnToLanding}
      />
      {screen === "landing" ? (
        <main id="top" className="landing-main">
          <LandingBriefing
            cacheStatus={cacheStatus}
            onOpenVault={openVaultFromBriefing}
            onLaunchDemo={handleLaunchDemo}
            onOpenSecurity={() => setIsLimitationsOpen(true)}
          />
        </main>
      ) : (
        <main id="top" className="shell-main workspace-main">
          <div className="space-y-6">
            <header className="workspace-header">
            <div className="flex items-center gap-3">
              <span
                className="grid h-11 w-11 place-items-center border border-[#848058] bg-[#F4E1D5] text-[#6A2226]"
              >
                {isUnlocked ? (
                  <ShieldCheck aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <LockKeyhole aria-hidden="true" className="h-5 w-5" />
                )}
              </span>
              <div>
                <p className="m-0 font-mono text-xs uppercase tracking-[0.16em] text-[#595639]">
                  Operational workspace
                </p>
                <h1 className="mb-1 mt-1 text-3xl font-semibold tracking-tight text-[#6A2226]">
                  {activeView === "vault"
                    ? "Medical Vault"
                    : "Emergency response"}
                </h1>
                <p className="m-0 text-sm font-semibold text-[#595639]">
                  {activeView === "vault"
                    ? isUnlocked
                      ? "Vault unlocked in memory"
                      : "Vault locked"
                    : "Available offline while the vault is locked"}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              {isUnlocked && (
                <div
                  className={`flex min-h-11 items-center gap-3 rounded-md border px-4 font-mono ${
                    secondsRemaining <= 30
                      ? "border-[#6A2226] bg-[#6A2226] text-[#F4E1D5]"
                      : "border-[#848058] bg-[#F4E1D5] text-[#595639]"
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
                className="workspace-button flex min-h-11 items-center justify-center gap-2 border border-[#848058] px-4 text-sm font-semibold text-[#595639] transition-colors hover:border-[#6A2226] hover:text-[#6A2226]"
              >
                <ShieldAlert aria-hidden="true" className="h-4 w-4" />
                Security &amp; Boundaries
              </button>
            </div>
            </header>

            <nav
              aria-label="Main sections"
              className="flex flex-wrap gap-2 border-b border-[#848058] pb-5"
            >
            <button
              type="button"
              onClick={() => selectView("vault")}
              aria-pressed={activeView === "vault"}
              className={`flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors ${
                activeView === "vault"
                  ? "border-[#6A2226] bg-[#6A2226] text-[#F4E1D5]"
                  : "border-[#848058] bg-[#F4E1D5] text-[#595639] hover:border-[#6A2226] hover:text-[#6A2226]"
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
                  ? "border-[#6A2226] bg-[#6A2226] text-[#F4E1D5]"
                  : "border-[#848058] bg-[#F4E1D5] text-[#595639] hover:border-[#6A2226] hover:text-[#6A2226]"
              }`}
            >
              <BookOpenCheck aria-hidden="true" className="h-4 w-4" />
              Emergency Playbooks
            </button>
            {isUnlocked && activeView === "vault" && (
              <button
                type="button"
                onClick={openResponderQr}
                className="workspace-button flex min-h-11 items-center gap-2 border border-[#848058] px-4 text-sm font-semibold text-[#595639] transition-colors hover:border-[#6A2226] hover:text-[#6A2226]"
              >
                <QrCode aria-hidden="true" className="h-4 w-4" />
                Responder QR
              </button>
            )}
            </nav>

            <div
              id="vault-workspace"
              className="scroll-mt-6 outline-none"
              role="region"
              aria-label={
                activeView === "vault"
                  ? "Medical Vault workspace"
                  : "Emergency Playbooks workspace"
              }
              tabIndex={-1}
            >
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
            </div>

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
          </div>
        </main>
      )}
      {isLimitationsOpen && (
        <LimitationsModal onClose={closeLimitations} />
      )}
    </div>
  );
}
