import {
  ArrowDownToLine,
  Check,
  Globe2,
  HardDrive,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { ConnectionBanner } from "./components/ConnectionBanner";

export function App() {
  return (
    <div className="app-shell">
      <ConnectionBanner />
      <main id="top" className="shell-main">
        <section className="hero-grid" aria-labelledby="page-title">
          <div className="hero-copy" data-enter>
            <p className="eyebrow">
              <span className="eyebrow-index" aria-hidden="true">
                01
              </span>
              Phase 1 / Runtime
            </p>
            <h1 id="page-title">
              Emergency shell for <span>zero-signal</span> situations
            </h1>
            <p className="hero-lede">
              The Service Worker precaches the application shell. Network and
              cache status update from this device.
            </p>
            <p className="phase-note">
              <ShieldCheck aria-hidden="true" />
              Vault and sensitive-data storage are not active.
            </p>
          </div>

          <section className="runtime-card" aria-labelledby="readiness-title">
            <div className="runtime-card-header">
              <div>
                <p className="eyebrow">Device telemetry</p>
                <h2 id="readiness-title">Local runtime status</h2>
              </div>
              <span className="readiness-mark" aria-hidden="true">
                <ShieldCheck />
              </span>
            </div>
            <div className="runtime-content">
              <div className="runtime-summary">
                <p className="runtime-summary-label">External services</p>
                <span className="runtime-state runtime-state--ready">
                  <Check aria-hidden="true" />
                  None configured
                </span>
              </div>
              <ul className="readiness-list" aria-label="Runtime checks">
                <li className="readiness-row">
                  <span className="readiness-name">
                    <ArrowDownToLine aria-hidden="true" />
                    Precached application shell
                  </span>
                  <span className="readiness-value">HTML / JS / CSS / assets</span>
                </li>
                <li className="readiness-row">
                  <span className="readiness-name">
                    <HardDrive aria-hidden="true" />
                    Sensitive data
                  </span>
                  <span className="readiness-value">Storage inactive</span>
                </li>
                <li className="readiness-row">
                  <span className="readiness-name">
                    <Globe2 aria-hidden="true" />
                    Runtime requests
                  </span>
                  <span className="readiness-value">No remote endpoints</span>
                </li>
              </ul>
              <p className="runtime-foot">
                <WifiOff aria-hidden="true" />
                <span>
                  <strong>After precaching,</strong> the active Service Worker
                  serves the shell from this device.
                </span>
              </p>
            </div>
          </section>
        </section>

        <section className="process-section" aria-labelledby="offline-flow-title">
          <div className="process-heading">
            <h2 id="offline-flow-title">Offline launch sequence</h2>
            <p>Local shell / three states</p>
          </div>
          <ol className="process-list">
            <li className="process-step">
              <span className="process-icon" aria-hidden="true">
                <ArrowDownToLine />
              </span>
              <span>
                <strong>Precache</strong>
                <span>Application assets enter the local cache.</span>
              </span>
            </li>
            <li className="process-step">
              <span className="process-icon" aria-hidden="true">
                <Check />
              </span>
              <span>
                <strong>Activate</strong>
                <span>The active worker controls the page.</span>
              </span>
            </li>
            <li className="process-step">
              <span className="process-icon" aria-hidden="true">
                <WifiOff />
              </span>
              <span>
                <strong>Launch offline</strong>
                <span>The cached shell loads without a connection.</span>
              </span>
            </li>
          </ol>
        </section>

        <footer className="shell-footer">
          <p>ZeroKit · Offline emergency preparedness</p>
          <span className="footer-mark">
            <ShieldCheck aria-hidden="true" />
            Local-first foundation
          </span>
        </footer>
      </main>
    </div>
  );
}
