import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Download,
  LoaderCircle,
  QrCode,
  ShieldCheck,
  X,
} from "lucide-react";
import * as QRCode from "qrcode";
import {
  serializeTier1CriticalQr,
  serializeTier2EncryptedQr,
  type SerializedQrPayload,
} from "../crypto/qrSerializer";
import {
  type EncryptedVaultEnvelope,
  type MedicalVaultPayload,
} from "../crypto/vaultCrypto";
import { loadEncryptedVault } from "../storage/vaultDb";

type QrTier = "tier1" | "tier2";

interface ResponderQrModalProps {
  payload: MedicalVaultPayload;
  onClose: () => void;
}

export function ResponderQrModal({
  payload,
  onClose,
}: ResponderQrModalProps) {
  const [tier, setTier] = useState<QrTier>("tier1");
  const [envelope, setEnvelope] = useState<EncryptedVaultEnvelope | null>(null);
  const [isLoadingEnvelope, setIsLoadingEnvelope] = useState(true);
  const [envelopeError, setEnvelopeError] = useState("");
  const [renderError, setRenderError] = useState("");
  const [isQrReady, setIsQrReady] = useState(false);
  const [boostScan, setBoostScan] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const serialized = useMemo<SerializedQrPayload | null>(() => {
    if (tier === "tier1") {
      return serializeTier1CriticalQr(payload);
    }
    return envelope ? serializeTier2EncryptedQr(envelope) : null;
  }, [envelope, payload, tier]);

  useEffect(() => {
    let active = true;
    setIsLoadingEnvelope(true);
    setEnvelopeError("");

    void loadEncryptedVault()
      .then((loadedEnvelope) => {
        if (!active) return;
        if (!loadedEnvelope) {
          setEnvelopeError("No encrypted vault envelope is available.");
          return;
        }
        setEnvelope(loadedEnvelope);
      })
      .catch((error: unknown) => {
        if (active) {
          setEnvelopeError(
            error instanceof Error
              ? error.message
              : "The encrypted vault could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoadingEnvelope(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") return;
      const dialog = document.getElementById("responder-qr-dialog");
      const controls = dialog?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!controls?.length) return;

      const firstControl = controls[0];
      const lastControl = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === firstControl) {
        event.preventDefault();
        lastControl.focus();
      } else if (!event.shiftKey && document.activeElement === lastControl) {
        event.preventDefault();
        firstControl.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    setIsQrReady(false);
    setRenderError("");

    if (!canvas || !serialized || !serialized.fitsCapacity) {
      return;
    }

    let active = true;
    const context = canvas.getContext("2d");
    context?.clearRect(0, 0, canvas.width, canvas.height);

    void QRCode.toCanvas(canvas, serialized.payload, {
      errorCorrectionLevel: "M",
      margin: 4,
      width: 320,
      color: { dark: "#000000", light: "#FFFFFF" },
    })
      .then(() => {
        if (active) setIsQrReady(true);
      })
      .catch((error: unknown) => {
        if (active) {
          setRenderError(
            error instanceof Error
              ? error.message
              : "The QR code could not be rendered on this device.",
          );
        }
      });

    return () => {
      active = false;
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [serialized]);

  function downloadQr() {
    const canvas = canvasRef.current;
    if (!canvas || !isQrReady || !serialized?.fitsCapacity) return;

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `zerokit-responder-${tier}.png`;
    link.click();
  }

  const activeTier = tier === "tier1" ? "Tier 1" : "Tier 2";
  const placeholder = isLoadingEnvelope && tier === "tier2"
    ? "Loading encrypted envelope…"
    : tier === "tier2" && envelopeError
      ? "Encrypted envelope unavailable"
      : serialized && !serialized.fitsCapacity
      ? "Payload exceeds QR capacity"
      : renderError || "Generating local QR code…";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        id="responder-qr-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="responder-qr-title"
        className="flex max-h-[calc(100vh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#3A4656] bg-[#0B0E14] shadow-2xl sm:max-h-[calc(100vh-3rem)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#2A3340] px-5 py-4 sm:px-7">
          <div>
            <p className="mb-1 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#10B981]">
              <QrCode aria-hidden="true" className="h-4 w-4" />
              Local QR transponder
            </p>
            <h2
              id="responder-qr-title"
              className="m-0 text-xl font-semibold text-[#F8FAFC] sm:text-2xl"
            >
              Responder QR
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close responder QR"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-[#3A4656] text-[#F8FAFC] hover:border-[#F59E0B] hover:text-[#F59E0B]"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-7">
          <div
            role="tablist"
            aria-label="QR data tier"
            className="mb-5 grid gap-2 sm:grid-cols-2"
          >
            <button
              type="button"
              role="tab"
              id="qr-tab-tier1"
              aria-selected={tier === "tier1"}
              aria-controls="qr-tier-panel"
              onClick={() => setTier("tier1")}
              className={`min-h-12 rounded-md border px-4 text-left text-sm font-semibold ${
                tier === "tier1"
                  ? "border-[#F59E0B] bg-[#211B10] text-[#F59E0B]"
                  : "border-[#2A3340] bg-[#121721] text-[#A7B0BD] hover:border-[#6D4B14]"
              }`}
            >
              Tier 1: Critical Triage (Plaintext)
            </button>
            <button
              type="button"
              role="tab"
              id="qr-tab-tier2"
              aria-selected={tier === "tier2"}
              aria-controls="qr-tier-panel"
              onClick={() => setTier("tier2")}
              className={`min-h-12 rounded-md border px-4 text-left text-sm font-semibold ${
                tier === "tier2"
                  ? "border-[#10B981] bg-[#10251F] text-[#10B981]"
                  : "border-[#2A3340] bg-[#121721] text-[#A7B0BD] hover:border-[#176A50]"
              }`}
            >
              Tier 2: Full Encrypted Envelope
            </button>
          </div>

          <div
            id="qr-tier-panel"
            role="tabpanel"
            aria-labelledby={tier === "tier1" ? "qr-tab-tier1" : "qr-tab-tier2"}
            className="grid gap-5 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]"
          >
            <div className="space-y-4">
              {tier === "tier1" ? (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-md border border-[#6D4B14] bg-[#211B10] p-4 text-sm leading-6 text-[#FCD34D]"
                >
                  <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#F59E0B]" />
                  <span>
                    WARNING: Displays unencrypted life-saving summary for immediate
                    paramedic scanning.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-md border border-[#176A50] bg-[#10251F] p-4 text-sm leading-6 text-[#A7F3D0]">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <span>
                    ZERO PLAINTEXT EXPOSED — Requires user passphrase to decrypt.
                  </span>
                </div>
              )}

              {tier === "tier2" && envelopeError && (
                <p className="m-0 rounded-md border border-[#7F2D2D] bg-[#321719] p-3 text-sm text-[#FECACA]" role="alert">
                  {envelopeError}
                </p>
              )}

              <div className="flex items-center justify-between gap-3 rounded-md border border-[#2A3340] bg-[#121721] px-4 py-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#A7B0BD]">
                  Encoded bytes
                </span>
                {serialized ? (
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      serialized.fitsCapacity ? "text-[#10B981]" : "text-[#EF4444]"
                    }`}
                  >
                    {serialized.byteLength} / {serialized.maxCapacityBytes}
                  </span>
                ) : (
                  <span className="font-mono text-sm text-[#A7B0BD]">—</span>
                )}
              </div>

              {serialized && !serialized.fitsCapacity && (
                <p className="m-0 text-sm text-[#FCA5A5]" role="alert">
                  This encrypted envelope is {Math.abs(serialized.remainingBytes)} bytes over
                  this QR tier&apos;s safe capacity.
                </p>
              )}

              <button
                type="button"
                onClick={() => setBoostScan((enabled) => !enabled)}
                aria-pressed={boostScan}
                className="flex min-h-11 w-full items-center justify-between rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
              >
                High-contrast scan boost
                <span className="font-mono text-xs text-[#F59E0B]">
                  {boostScan ? "ON" : "OFF"}
                </span>
              </button>

              <button
                type="button"
                onClick={downloadQr}
                disabled={!isQrReady}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#F59E0B] px-5 font-semibold text-[#0B0E14] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                Download QR PNG
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex min-h-[360px] items-center justify-center rounded-md border border-[#3A4656] bg-[#181F2A] p-4 sm:min-h-[390px]">
                <div className="relative grid aspect-square w-full max-w-[352px] place-items-center bg-white p-4">
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={`${activeTier} responder QR code`}
                    className={`h-auto max-w-full ${
                      boostScan ? "contrast-125 brightness-110" : ""
                    } ${isQrReady ? "block" : "hidden"}`}
                  />
                  {!isQrReady && (
                    <div className="absolute inset-4 flex items-center justify-center px-6 text-center font-mono text-xs text-[#111827]">
                      {renderError ? (
                        <span role="alert">{renderError}</span>
                      ) : isLoadingEnvelope && tier === "tier2" ? (
                        <span className="flex items-center gap-2">
                          <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
                          {placeholder}
                        </span>
                      ) : serialized?.fitsCapacity ? (
                        <span className="flex items-center gap-2">
                          <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
                          {placeholder}
                        </span>
                      ) : (
                        <span>{placeholder}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <section aria-labelledby="qr-preview-title">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h3 id="qr-preview-title" className="m-0 text-sm font-semibold text-[#F8FAFC]">
                    Exact encoded payload
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-wide text-[#A7B0BD]">
                    UTF-8 / {serialized?.byteLength ?? 0} bytes
                  </span>
                </div>
                <pre className="m-0 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md border border-[#2A3340] bg-[#121721] p-4 font-mono text-xs leading-5 text-[#D3D9E1]">
                  {serialized?.payload ?? (tier === "tier2" ? "Encrypted envelope unavailable." : "")}
                </pre>
              </section>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
