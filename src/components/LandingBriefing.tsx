import { useState } from "react";
import type { CacheStatus } from "./ConnectionBanner";

interface LandingBriefingProps {
  cacheStatus: CacheStatus;
  onOpenVault: () => void;
  onLaunchDemo: () => Promise<void>;
  onOpenSecurity: () => void;
}

const cacheLabels: Record<CacheStatus, string> = {
  loading: "CACHE CHECK IN PROGRESS",
  ready: "SERVICE WORKER ACTIVE",
  unsupported: "SERVICE WORKER UNAVAILABLE",
  error: "CACHE STATUS ERROR",
};

const architectureSpecs = [
  {
    number: "01",
    title: "ZERO-KNOWLEDGE CRYPTO",
    description:
      "PBKDF2-SHA256 at 600,000 iterations and AES-256-GCM. Non-extractable keys stay in RAM; plaintext never goes to disk.",
  },
  {
    number: "02",
    title: "TWO-TIER RESPONDER QR",
    description:
      "A critical triage QR for responders and a full encrypted handoff QR, both generated locally without network services.",
  },
  {
    number: "03",
    title: "LOCKED-MODE PLAYBOOKS",
    description:
      "Trauma, anaphylaxis, earthquake, and blackout protocols remain available while the medical vault stays locked.",
  },
];

export function LandingBriefing({
  cacheStatus,
  onOpenVault,
  onLaunchDemo,
  onOpenSecurity,
}: LandingBriefingProps) {
  const [isLaunchingDemo, setIsLaunchingDemo] = useState(false);
  const [demoError, setDemoError] = useState("");

  async function handleLaunchDemo() {
    setIsLaunchingDemo(true);
    setDemoError("");
    try {
      await onLaunchDemo();
    } catch (error: unknown) {
      setDemoError(
        error instanceof Error
          ? error.message
          : "The synthetic demo record could not be opened.",
      );
    } finally {
      setIsLaunchingDemo(false);
    }
  }

  return (
    <section
      id="field-manual"
      className="landing-briefing"
      aria-labelledby="field-manual-title"
    >
      <div className="landing-hero">
        <p className="landing-kicker">ZERO SIGNAL / FIELD MANUAL 01</p>
        <h1 id="field-manual-title" className="landing-title">
          Offline emergency medical vault
          <span>&amp; zero-signal field manual</span>
        </h1>
        <div className="landing-mission-row">
          <p className="landing-mission">
            Keep an emergency medical record on this device, encrypted until its
            owner unlocks it. Use the field manual offline when networks fail.
          </p>
          <div className="landing-actions">
            <button
              type="button"
              className="landing-action landing-action--primary"
              onClick={onOpenVault}
            >
              Open / Unlock Medical Vault
            </button>
            <button
              type="button"
              className="landing-action landing-action--secondary"
              onClick={() => void handleLaunchDemo()}
              disabled={isLaunchingDemo}
            >
              {isLaunchingDemo
                ? "Opening synthetic record…"
                : "Launch Read-Only Demo Record"}
            </button>
            {demoError && (
              <p className="landing-error" role="alert">
                {demoError}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="landing-spec-strip" aria-label="ZeroKit architecture">
        {architectureSpecs.map((spec) => (
          <article className="landing-spec" key={spec.number}>
            <p className="landing-spec-number">{spec.number} //</p>
            <h2>{spec.title}</h2>
            <p>{spec.description}</p>
          </article>
        ))}
      </div>

      <div className="landing-readiness">
        <div className="landing-readiness-status" aria-live="polite">
          <span className="landing-readiness-label">OFFLINE READINESS</span>
          <span>{cacheLabels[cacheStatus]}</span>
        </div>
        <div className="landing-readiness-status">
          <span className="landing-readiness-label">NETWORK POLICY</span>
          <span>0 OUTBOUND NETWORK CALLS</span>
        </div>
        <button
          type="button"
          className="landing-security-button"
          onClick={onOpenSecurity}
        >
          Security &amp; Boundaries
        </button>
      </div>
    </section>
  );
}
