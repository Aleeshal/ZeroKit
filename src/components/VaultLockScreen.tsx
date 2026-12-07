import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  FileUp,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { base64ToBytes, bytesToBase64, randomBytes } from "../crypto/encoding";
import {
  deriveVaultKey,
  decryptVaultWithKey,
  encryptVaultWithKey,
  VAULT_SALT_BYTES,
  VaultAuthenticationError,
  type EncryptedVaultEnvelope,
  type MedicalVaultPayload,
} from "../crypto/vaultCrypto";
import {
  deleteVault,
  hasVault,
  loadEncryptedVault,
  parseImportedEnvelope,
  saveEncryptedVault,
} from "../storage/vaultDb";
import { SYNTHETIC_DEMO_PROFILE } from "../data/demoProfile";

export interface VaultSession {
  payload: MedicalVaultPayload;
  key: CryptoKey;
  salt: Uint8Array;
  envelope: EncryptedVaultEnvelope;
  isReadOnlyDemo: boolean;
}

interface VaultLockScreenProps {
  onUnlock: (session: VaultSession) => void;
}

type VaultStatus = "checking" | "setup" | "locked" | "error";

function estimateStrength(passphrase: string): {
  bits: number;
  label: string;
  color: string;
  width: string;
} {
  if (passphrase.length === 0) {
    return { bits: 0, label: "Not set", color: "bg-slate-600", width: "w-0" };
  }

  let alphabetSize = 0;
  if (/[a-z]/.test(passphrase)) alphabetSize += 26;
  if (/[A-Z]/.test(passphrase)) alphabetSize += 26;
  if (/\d/.test(passphrase)) alphabetSize += 10;
  if (/[^A-Za-z0-9]/.test(passphrase)) alphabetSize += 33;

  const bits = Math.round(passphrase.length * Math.log2(alphabetSize || 1));
  if (bits < 45) {
    return { bits, label: "Weak", color: "bg-[#EF4444]", width: "w-1/4" };
  }
  if (bits < 75) {
    return { bits, label: "Fair", color: "bg-[#F59E0B]", width: "w-2/4" };
  }
  if (bits < 110) {
    return { bits, label: "Strong", color: "bg-[#F59E0B]", width: "w-3/4" };
  }
  return { bits, label: "Very strong", color: "bg-[#10B981]", width: "w-full" };
}

function describeError(error: unknown): string {
  if (error instanceof VaultAuthenticationError) {
    return "Authentication failed. Check the passphrase and try again.";
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "The vault action could not be completed.";
}

export function VaultLockScreen({ onUnlock }: VaultLockScreenProps) {
  const [vaultStatus, setVaultStatus] = useState<VaultStatus>("checking");
  const [checkVersion, setCheckVersion] = useState(0);
  const [passphrase, setPassphrase] = useState("");
  const [confirmPassphrase, setConfirmPassphrase] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const importInput = useRef<HTMLInputElement>(null);
  const strength = estimateStrength(passphrase);

  useEffect(() => {
    let active = true;
    setVaultStatus("checking");
    setError("");

    void hasVault()
      .then((exists) => {
        if (active) {
          setVaultStatus(exists ? "locked" : "setup");
        }
      })
      .catch(() => {
        if (active) {
          setVaultStatus("error");
          setError("Encrypted vault storage could not be read on this device.");
        }
      });

    return () => {
      active = false;
    };
  }, [checkVersion]);

  async function unlockEnvelope(
    envelope: EncryptedVaultEnvelope | null,
    secret: string,
  ): Promise<VaultSession> {
    if (!envelope) {
      throw new Error("No encrypted vault was found on this device.");
    }

    const salt = base64ToBytes(envelope.saltB64);
    const key = await deriveVaultKey(secret, salt);
    const payload = await decryptVaultWithKey(envelope, key);
    return { payload, key, salt, envelope, isReadOnlyDemo: false };
  }

  async function handleUnlock(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (passphrase.length === 0) {
      setError("Enter your vault passphrase to unlock.");
      return;
    }

    setIsBusy(true);
    try {
      const envelope = await loadEncryptedVault();
      const session = await unlockEnvelope(envelope, passphrase);
      setPassphrase("");
      onUnlock(session);
    } catch (actionError) {
      setError(describeError(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleLoadDemo() {
    setError("");
    const hasCustomPassphrase =
      passphrase.length > 0 || confirmPassphrase.length > 0;
    let secret: string;

    if (hasCustomPassphrase) {
      if (passphrase.length < 12) {
        setError("Use a passphrase with at least 12 characters.");
        return;
      }
      if (passphrase !== confirmPassphrase) {
        setError("The passphrase confirmation does not match.");
        return;
      }
      secret = passphrase;
    } else {
      secret = bytesToBase64(randomBytes(32));
    }

    setIsBusy(true);
    try {
      const salt = randomBytes(VAULT_SALT_BYTES);
      const key = await deriveVaultKey(secret, salt);
      const envelope = await encryptVaultWithKey(
        SYNTHETIC_DEMO_PROFILE,
        key,
        salt,
      );
      if (hasCustomPassphrase) {
        await saveEncryptedVault(envelope);
      }
      setPassphrase("");
      setConfirmPassphrase("");
      onUnlock({
        payload: SYNTHETIC_DEMO_PROFILE,
        key,
        salt,
        envelope,
        isReadOnlyDemo: !hasCustomPassphrase,
      });
    } catch (actionError) {
      setError(describeError(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    setError("");

    if (!file) return;
    if (passphrase.length === 0) {
      setError("Enter the backup passphrase before importing.");
      return;
    }

    setIsBusy(true);
    try {
      const envelope = parseImportedEnvelope(await file.text());
      const salt = base64ToBytes(envelope.saltB64);
      const key = await deriveVaultKey(passphrase, salt);
      const payload = await decryptVaultWithKey(envelope, key);

      if (
        vaultStatus === "locked" &&
        !window.confirm("Replace the encrypted vault currently on this device?")
      ) {
        return;
      }

      await saveEncryptedVault(envelope);
      setPassphrase("");
      setConfirmPassphrase("");
      onUnlock({
        payload,
        key,
        salt,
        envelope,
        isReadOnlyDemo: false,
      });
    } catch (actionError) {
      setError(describeError(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  async function handleReset() {
    if (!window.confirm("Reset Vault will permanently wipe the encrypted vault on this device. Continue?")) {
      return;
    }

    setError("");
    setIsBusy(true);
    try {
      await deleteVault();
      setPassphrase("");
      setConfirmPassphrase("");
      setVaultStatus("setup");
    } catch (actionError) {
      setError(describeError(actionError));
    } finally {
      setIsBusy(false);
    }
  }

  const isChecking = vaultStatus === "checking";
  const isSetup = vaultStatus === "setup";
  const isLocked = vaultStatus === "locked";

  return (
    <section className="mx-auto max-w-3xl" aria-labelledby="vault-title">
      <div className="mb-8 flex items-center gap-3 text-[#10B981]">
        <ShieldCheck aria-hidden="true" className="h-6 w-6" />
        <p className="m-0 font-mono text-xs font-semibold uppercase tracking-[0.18em]">
          Local encryption / AES-256-GCM
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#2A3340] bg-[#121721]">
        <div className="border-b border-[#2A3340] px-6 py-6 sm:px-8">
          <p className="mb-2 font-mono text-xs uppercase tracking-[0.16em] text-[#A7B0BD]">
            {isSetup ? "First-time setup" : isLocked ? "Vault locked" : "Secure access"}
          </p>
          <h1
            id="vault-title"
            className="mb-3 text-3xl font-semibold tracking-tight text-[#F8FAFC] sm:text-4xl"
          >
            {isSetup ? "Create your local vault" : "Unlock your medical vault"}
          </h1>
          <p className="m-0 max-w-2xl text-sm leading-6 text-[#A7B0BD]">
            Your medical record is encrypted on this device. The passphrase is
            never saved, and the vault requires unlocking again after reload.
          </p>
        </div>

        <div className="space-y-6 px-6 py-6 sm:px-8">
          {isChecking && (
            <div className="flex items-center gap-3 text-sm text-[#A7B0BD]" role="status">
              <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin text-[#F59E0B]" />
              Checking encrypted vault…
            </div>
          )}

          {vaultStatus === "error" && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setCheckVersion((version) => version + 1)}
                className="min-h-11 rounded-md border border-[#2A3340] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
              >
                Retry vault check
              </button>
              <button
                type="button"
                onClick={() => void handleReset()}
                disabled={isBusy}
                className="min-h-11 rounded-md border border-[#7F2D2D] px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#321719] disabled:opacity-60"
              >
                Reset Vault
              </button>
            </div>
          )}

          {(isSetup || isLocked) && (
            <form
              className="space-y-5"
              onSubmit={
                isLocked
                  ? handleUnlock
                  : (event) => {
                      event.preventDefault();
                      void handleLoadDemo();
                    }
              }
            >
              <div>
                <label
                  htmlFor="vault-passphrase"
                  className="mb-2 block text-sm font-medium text-[#F8FAFC]"
                >
                  Passphrase
                </label>
                <input
                  id="vault-passphrase"
                  type="password"
                  autoComplete={isSetup ? "new-password" : "current-password"}
                  value={passphrase}
                  onChange={(event) => setPassphrase(event.target.value)}
                  disabled={isBusy}
                  className="min-h-12 w-full rounded-md border border-[#3A4656] bg-[#0B0E14] px-4 text-[#F8FAFC] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/30"
                  placeholder="Enter your vault passphrase"
                />
              </div>

              {isSetup && (
                <>
                  <div>
                    <label className="mb-2 flex items-center justify-between gap-3 text-sm font-medium text-[#F8FAFC]">
                      <span>Estimated passphrase strength</span>
                      <span className="font-mono text-xs text-[#A7B0BD]">
                        {strength.label} · {strength.bits} bits
                      </span>
                    </label>
                    <div
                      className="h-2 overflow-hidden rounded-full bg-[#2A3340]"
                      role="progressbar"
                      aria-label="Estimated passphrase strength"
                      aria-valuemin={0}
                      aria-valuemax={150}
                      aria-valuenow={Math.min(strength.bits, 150)}
                      aria-valuetext={`${strength.label}, approximately ${strength.bits} bits`}
                    >
                      <div className={`h-full ${strength.width} ${strength.color}`} />
                    </div>
                    <p className="mb-0 mt-2 text-xs text-[#A7B0BD]">
                      Estimate only. A long, unique passphrase is recommended.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="vault-confirm-passphrase"
                      className="mb-2 block text-sm font-medium text-[#F8FAFC]"
                    >
                      Confirm passphrase
                    </label>
                    <input
                      id="vault-confirm-passphrase"
                      type="password"
                      autoComplete="new-password"
                      value={confirmPassphrase}
                      onChange={(event) => setConfirmPassphrase(event.target.value)}
                      disabled={isBusy}
                      className="min-h-12 w-full rounded-md border border-[#3A4656] bg-[#0B0E14] px-4 text-[#F8FAFC] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/30"
                      placeholder="Re-enter your passphrase"
                    />
                  </div>
                </>
              )}

              {isLocked && (
                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#F59E0B] px-5 font-semibold text-[#0B0E14] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
                >
                  <KeyRound aria-hidden="true" className="h-4 w-4" />
                  {isBusy ? "Unlocking vault…" : "Unlock Vault"}
                </button>
              )}
            </form>
          )}

          {isSetup && (
            <div className="space-y-4 border-t border-[#2A3340] pt-5">
              <div className="rounded-md border border-[#6D4B14] bg-[#211B10] p-4">
                <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#F59E0B]">
                  Judge demo access
                </p>
                <p className="mb-3 text-sm text-[#D3D9E1]">
                  Leave both passphrase fields empty for a temporary, read-only
                  synthetic walkthrough. Enter and confirm a private passphrase
                  to create an editable vault; demo data is provided so you
                  never need to enter personal information to try ZeroKit.
                </p>
                <button
                  type="button"
                  onClick={() => void handleLoadDemo()}
                  disabled={isBusy}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-[#F59E0B] px-5 font-semibold text-[#0B0E14] transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                >
                  <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                  {isBusy ? "Encrypting synthetic record…" : "Load Synthetic Demo Profile"}
                </button>
              </div>

              <ImportButton
                busy={isBusy}
                label="Import Encrypted Backup (.json)"
                icon={<FileUp aria-hidden="true" className="h-4 w-4" />}
                inputRef={importInput}
                onChange={(event) => void handleImport(event)}
              />
            </div>
          )}

          {isLocked && (
            <div className="flex flex-col gap-3 border-t border-[#2A3340] pt-5 sm:flex-row">
              <ImportButton
                busy={isBusy}
                label="Import Backup (.json)"
                icon={<FileUp aria-hidden="true" className="h-4 w-4" />}
                inputRef={importInput}
                onChange={(event) => void handleImport(event)}
              />
              <button
                type="button"
                onClick={() => void handleReset()}
                disabled={isBusy}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#7F2D2D] px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#321719] disabled:opacity-60"
              >
                <AlertTriangle aria-hidden="true" className="h-4 w-4" />
                Reset Vault
              </button>
            </div>
          )}

          {error && (
            <div
              className="flex items-start gap-3 rounded-md border border-[#7F2D2D] bg-[#321719] p-4 text-sm text-[#FECACA]"
              role="alert"
              aria-live="assertive"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="mb-0 flex items-start gap-2 border-t border-[#2A3340] pt-4 text-xs leading-5 text-[#A7B0BD]">
            <LockKeyhole aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
            Only encrypted data is stored locally. Unlocking places the record
            and key in memory until you lock the vault or inactivity expires.
          </p>
        </div>
      </div>
    </section>
  );
}

interface ImportButtonProps {
  busy: boolean;
  label: string;
  icon: React.ReactNode;
  inputRef: React.RefObject<HTMLInputElement | null>;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

function ImportButton({
  busy,
  label,
  icon,
  inputRef,
  onChange,
}: ImportButtonProps) {
  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        aria-label={label}
        onChange={onChange}
        disabled={busy}
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B] disabled:cursor-wait disabled:opacity-60"
      >
        {icon}
        {label}
      </button>
    </>
  );
}
