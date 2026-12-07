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

type QrTier = "tier1" | "tier2";

interface ResponderQrModalProps {
  payload: MedicalVaultPayload;
  envelope: EncryptedVaultEnvelope;
  allowTier2: boolean;
  onClose: () => void;
}

export function ResponderQrModal({
  payload,
  envelope,
  allowTier2,
  onClose,
}: ResponderQrModalProps) {
  const [tier, setTier] = useState<QrTier>("tier1");
  const [renderError, setRenderError] = useState("");
  const [isQrReady, setIsQrReady] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const serialized = useMemo<SerializedQrPayload | null>(() => {
    if (tier === "tier1") {
      return serializeTier1CriticalQr(payload);
    }
    return serializeTier2EncryptedQr(envelope);
  }, [envelope, payload, tier]);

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
      errorCorrectionLevel: tier === "tier1" ? "M" : "L",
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
  }, [serialized, tier]);

  function downloadQr() {
    const canvas = canvasRef.current;
    if (!canvas || !isQrReady || !serialized?.fitsCapacity) return;

    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `zerokit-responder-${tier}.png`;
    document.body.append(link);
    try {
      link.click();
    } finally {
      link.remove();
    }
  }

  const activeTier = tier === "tier1" ? "Tier 1" : "Tier 2";
  const placeholder =
    serialized && !serialized.fitsCapacity
      ? "Payload exceeds QR capacity"
      : renderError || "Generating local QR code…";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#595639] p-3 sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        id="responder-qr-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="responder-qr-title"
        className="flex max-h-[calc(100vh-1.5rem)] w-full max-w-5xl flex-col overflow-hidden border border-[#848058] bg-[#F4E1D5] sm:max-h-[calc(100vh-3rem)]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#848058] px-5 py-4 sm:px-7">
          <div>
            <p className="mb-1 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6A2226]">
              <QrCode aria-hidden="true" className="h-4 w-4" />
              Local QR transponder
            </p>
            <h2
              id="responder-qr-title"
              className="m-0 text-xl font-semibold text-[#6A2226] sm:text-2xl"
            >
              Responder QR
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close responder QR"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-[#848058] text-[#595639] hover:border-[#6A2226] hover:text-[#6A2226]"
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
                  ? "border-[#6A2226] bg-[#6A2226] text-[#F4E1D5]"
                  : "border-[#848058] bg-[#F4E1D5] text-[#595639] hover:border-[#6A2226] hover:text-[#6A2226]"
              }`}
            >
              Tier 1: Critical Triage (Plaintext)
            </button>
            {allowTier2 && (
              <button
                type="button"
                role="tab"
                id="qr-tab-tier2"
                aria-selected={tier === "tier2"}
                aria-controls="qr-tier-panel"
                onClick={() => setTier("tier2")}
                className={`min-h-12 rounded-md border px-4 text-left text-sm font-semibold ${
                  tier === "tier2"
                    ? "border-[#6A2226] bg-[#6A2226] text-[#F4E1D5]"
                    : "border-[#848058] bg-[#F4E1D5] text-[#595639] hover:border-[#6A2226] hover:text-[#6A2226]"
                }`}
              >
                Tier 2: Full Encrypted Envelope
              </button>
            )}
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
                  className="flex items-start gap-3 rounded-md border border-[#848058] bg-[#F4E1D5] p-4 text-sm leading-6 text-[#6A2226]"
                >
                  <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#6A2226]" />
                  <span>
                    WARNING: Displays unencrypted life-saving summary for immediate
                    paramedic scanning.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-md border border-[#848058] bg-[#F4E1D5] p-4 text-sm leading-6 text-[#595639]">
                  <ShieldCheck aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#6A2226]" />
                  <span>
                    ZERO PLAINTEXT EXPOSED — Requires user passphrase to decrypt.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 rounded-md border border-[#848058] bg-[#F4E1D5] px-4 py-3">
                <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#595639]">
                  Encoded bytes
                </span>
                {serialized ? (
                  <span
                    className={`font-mono text-sm font-bold tabular-nums ${
                      serialized.fitsCapacity ? "text-[#6A2226]" : "text-[#6A2226]"
                    }`}
                  >
                    {serialized.byteLength} / {serialized.maxCapacityBytes}
                  </span>
                ) : (
                  <span className="font-mono text-sm text-[#595639]">—</span>
                )}
              </div>

              {serialized && !serialized.fitsCapacity && (
                <p className="m-0 text-sm text-[#6A2226]" role="alert">
                  This encrypted envelope is {Math.abs(serialized.remainingBytes)} bytes over
                  this QR tier&apos;s safe capacity.
                </p>
              )}

              <button
                type="button"
                onClick={downloadQr}
                disabled={!isQrReady}
                className="flex min-h-12 w-full items-center justify-center gap-2 bg-[#6A2226] px-5 font-semibold text-[#F4E1D5] transition hover:bg-[#595639] disabled:cursor-not-allowed"
              >
                <Download aria-hidden="true" className="h-4 w-4" />
                Download QR PNG
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex min-h-[360px] items-center justify-center rounded-md border border-[#848058] bg-[#F4E1D5] p-4 sm:min-h-[390px]">
                <div className="relative grid aspect-square w-full max-w-[352px] place-items-center bg-white p-4">
                  <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={`${activeTier} responder QR code`}
                    className={`h-auto max-w-full ${isQrReady ? "block" : "hidden"}`}
                  />
                  {!isQrReady && (
                    <div className="absolute inset-4 flex items-center justify-center px-6 text-center font-mono text-xs text-[#595639]">
                      {renderError ? (
                        <span role="alert">{renderError}</span>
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
                  <h3 id="qr-preview-title" className="m-0 text-sm font-semibold text-[#595639]">
                    Exact encoded payload
                  </h3>
                  <span className="font-mono text-[10px] uppercase tracking-wide text-[#595639]">
                    UTF-8 / {serialized?.byteLength ?? 0} bytes
                  </span>
                </div>
                <pre className="m-0 max-h-48 overflow-auto whitespace-pre-wrap break-all rounded-md border border-[#848058] bg-[#F4E1D5] p-4 font-mono text-xs leading-5 text-[#595639]">
                  {serialized?.payload ?? ""}
                </pre>
              </section>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
