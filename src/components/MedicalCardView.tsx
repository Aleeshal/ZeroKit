import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Download,
  LockKeyhole,
  Pencil,
  Plus,
  QrCode,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  encryptVaultWithKey,
  validateMedicalVaultPayload,
  type EmergencyContact,
  type EncryptedVaultEnvelope,
  type MedicalVaultPayload,
} from "../crypto/vaultCrypto";
import {
  saveEncryptedVault,
  serializeEnvelopeForExport,
} from "../storage/vaultDb";
import { SYNTHETIC_DEMO_LABEL } from "../data/demoProfile";

interface MedicalCardViewProps {
  payload: MedicalVaultPayload;
  cryptoKey: CryptoKey;
  salt: Uint8Array;
  envelope: EncryptedVaultEnvelope;
  isReadOnlyDemo: boolean;
  onPayloadChange: (payload: MedicalVaultPayload) => void;
  onEnvelopeChange: (envelope: EncryptedVaultEnvelope) => void;
  onOpenResponderQr: () => void;
  onLock: () => void;
}

type EditableList = "allergies" | "medications" | "conditions";

const fieldClassName =
  "min-h-11 w-full rounded-md border border-[#3A4656] bg-[#0B0E14] px-3 text-sm text-[#F8FAFC] outline-none focus:border-[#F59E0B] focus:ring-2 focus:ring-[#F59E0B]/30";
const labelClassName = "mb-2 block text-xs font-semibold text-[#D3D9E1]";

function textToList(value: string): string[] {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function MedicalCardView({
  payload,
  cryptoKey,
  salt,
  envelope,
  isReadOnlyDemo,
  onPayloadChange,
  onEnvelopeChange,
  onOpenResponderQr,
  onLock,
}: MedicalCardViewProps) {
  const [draft, setDraft] = useState(payload);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setDraft(payload);
  }, [payload]);

  function updateDraft<K extends keyof MedicalVaultPayload>(
    key: K,
    value: MedicalVaultPayload[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateContact(
    index: number,
    key: keyof EmergencyContact,
    value: string,
  ) {
    const contacts = draft.iceContacts.map((contact, contactIndex) =>
      contactIndex === index ? { ...contact, [key]: value } : contact,
    );
    updateDraft("iceContacts", contacts);
  }

  function updateList(key: EditableList, value: string) {
    updateDraft(key, textToList(value));
  }

  function startEditing() {
    if (isReadOnlyDemo) {
      return;
    }

    setDraft({
      ...payload,
      allergies: [...payload.allergies],
      medications: [...payload.medications],
      conditions: [...payload.conditions],
      iceContacts: payload.iceContacts.map((contact) => ({ ...contact })),
    });
    setError("");
    setNotice("");
    setIsEditing(true);
  }

  async function saveChanges(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (isReadOnlyDemo) {
      setError("The temporary synthetic demo is read-only.");
      return;
    }

    const updatedPayload: MedicalVaultPayload = {
      ...draft,
      fullName: draft.fullName.trim(),
      allergies: draft.allergies.map((item) => item.trim()).filter(Boolean),
      medications: draft.medications.map((item) => item.trim()).filter(Boolean),
      conditions: draft.conditions.map((item) => item.trim()).filter(Boolean),
      emergencyNotes: draft.emergencyNotes.trim(),
      iceContacts: draft.iceContacts.map((contact) => ({
        name: contact.name.trim(),
        relationship: contact.relationship.trim(),
        phone: contact.phone.trim(),
      })),
      updatedAt: new Date().toISOString(),
    };

    if (!updatedPayload.fullName) {
      setError("Enter the patient's full name before saving.");
      return;
    }
    if (
      updatedPayload.iceContacts.some(
        (contact) =>
          !contact.name ||
          !contact.relationship ||
          !contact.phone ||
          !/\d/.test(contact.phone),
      )
    ) {
      setError("Complete each ICE contact and enter a phone number containing digits.");
      return;
    }

    setIsSaving(true);
    try {
      validateMedicalVaultPayload(updatedPayload);
      const envelope = await encryptVaultWithKey(updatedPayload, cryptoKey, salt);
      await saveEncryptedVault(envelope);
      onPayloadChange(updatedPayload);
      onEnvelopeChange(envelope);
      setDraft(updatedPayload);
      setIsEditing(false);
      setNotice("Encrypted vault saved on this device.");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "The encrypted vault could not be saved.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function exportBackup() {
    setError("");
    setNotice("");
    try {
      if (isReadOnlyDemo) {
        throw new Error("The temporary synthetic demo cannot be exported.");
      }

      const file = new Blob([serializeEnvelopeForExport(envelope)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = "zerokit-encrypted-vault.json";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice("Encrypted backup downloaded.");
    } catch (exportError) {
      setError(
        exportError instanceof Error
          ? exportError.message
          : "The encrypted backup could not be exported.",
      );
    }
  }

  const isSynthetic = payload.emergencyNotes.includes(SYNTHETIC_DEMO_LABEL);

  return (
    <section className="space-y-6" aria-labelledby="medical-card-title">
      <div className="flex flex-col justify-between gap-4 border-b border-[#2A3340] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#10B981]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4" />
            Encrypted locally / AES-256-GCM
          </p>
          <h1
            id="medical-card-title"
            className="mb-0 text-3xl font-semibold tracking-tight text-[#F8FAFC] sm:text-4xl"
          >
            Emergency medical record
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {isEditing ? (
            <>
              <button
                type="submit"
                form="medical-card-editor"
                disabled={isSaving}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md bg-[#10B981] px-4 text-sm font-semibold text-[#0B0E14] hover:brightness-110 disabled:opacity-60"
              >
                <Save aria-hidden="true" className="h-4 w-4" />
                {isSaving ? "Encrypting…" : "Save & Re-Encrypt"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(payload);
                  setIsEditing(false);
                  setError("");
                }}
                disabled={isSaving}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
              >
                <X aria-hidden="true" className="h-4 w-4" />
                Cancel
              </button>
              <button
                type="button"
                onClick={onLock}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#7F2D2D] px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#321719]"
              >
                <LockKeyhole aria-hidden="true" className="h-4 w-4" />
                Lock Vault
              </button>
            </>
          ) : (
            <>
              {!isReadOnlyDemo && (
                <>
                  <button
                    type="button"
                    onClick={startEditing}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
                  >
                    <Pencil aria-hidden="true" className="h-4 w-4" />
                    Edit Record
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportBackup()}
                    className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#10B981]"
                  >
                    <Download aria-hidden="true" className="h-4 w-4" />
                    Export Encrypted .json
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onOpenResponderQr}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
              >
                <QrCode aria-hidden="true" className="h-4 w-4" />
                Responder QR
              </button>
              <button
                type="button"
                onClick={onLock}
                className="flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#7F2D2D] px-4 text-sm font-semibold text-[#FCA5A5] hover:bg-[#321719]"
              >
                <LockKeyhole aria-hidden="true" className="h-4 w-4" />
                Lock Vault
              </button>
            </>
          )}
        </div>
      </div>

      {isSynthetic && (
        <div className="flex items-start gap-3 rounded-md border border-[#6D4B14] bg-[#211B10] px-4 py-3 font-mono text-xs font-semibold tracking-wide text-[#F59E0B]">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0" />
          <div>
            <p className="m-0">{SYNTHETIC_DEMO_LABEL}</p>
            {isReadOnlyDemo && (
              <p className="mb-0 mt-1 font-sans font-normal leading-5 text-[#FDE68A]">
                Temporary, read-only session. Nothing is saved to this device;
                create a vault with your own passphrase to store personal data.
              </p>
            )}
          </div>
        </div>
      )}

      {error && (
        <div
          className="flex items-start gap-3 rounded-md border border-[#7F2D2D] bg-[#321719] p-4 text-sm text-[#FECACA]"
          role="alert"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div
          className="flex items-center gap-3 rounded-md border border-[#176A50] bg-[#10251F] p-4 text-sm text-[#D2E8DD]"
          role="status"
        >
          <Check aria-hidden="true" className="h-5 w-5 shrink-0 text-[#10B981]" />
          {notice}
        </div>
      )}

      {isEditing ? (
        <form
          id="medical-card-editor"
          className="space-y-5"
          onSubmit={(event) => void saveChanges(event)}
        >
          <section className="rounded-lg border border-[#2A3340] bg-[#121721] p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-semibold text-[#F8FAFC]">Patient details</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="sm:col-span-2">
                <span className={labelClassName}>Full name</span>
                <input
                  className={fieldClassName}
                  value={draft.fullName}
                  onChange={(event) => updateDraft("fullName", event.target.value)}
                  autoComplete="off"
                />
              </label>
              <label>
                <span className={labelClassName}>Date of birth</span>
                <input
                  type="date"
                  className={fieldClassName}
                  value={draft.dob}
                  onChange={(event) => updateDraft("dob", event.target.value)}
                />
              </label>
              <label>
                <span className={labelClassName}>Blood type</span>
                <input
                  className={fieldClassName}
                  value={draft.bloodType}
                  onChange={(event) => updateDraft("bloodType", event.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-[#2A3340] bg-[#121721] p-5 sm:p-6">
            <h2 className="mb-5 text-lg font-semibold text-[#F8FAFC]">Clinical details</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label>
                <span className={labelClassName}>Allergies · one per line</span>
                <textarea
                  className={`${fieldClassName} min-h-28 py-3`}
                  value={draft.allergies.join("\n")}
                  onChange={(event) => updateList("allergies", event.target.value)}
                  spellCheck={false}
                />
              </label>
              <label>
                <span className={labelClassName}>Medications · one per line</span>
                <textarea
                  className={`${fieldClassName} min-h-28 py-3`}
                  value={draft.medications.join("\n")}
                  onChange={(event) => updateList("medications", event.target.value)}
                />
              </label>
              <label>
                <span className={labelClassName}>Conditions · one per line</span>
                <textarea
                  className={`${fieldClassName} min-h-28 py-3`}
                  value={draft.conditions.join("\n")}
                  onChange={(event) => updateList("conditions", event.target.value)}
                />
              </label>
              <label>
                <span className={labelClassName}>Emergency notes</span>
                <textarea
                  className={`${fieldClassName} min-h-28 py-3`}
                  value={draft.emergencyNotes}
                  onChange={(event) => updateDraft("emergencyNotes", event.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="rounded-lg border border-[#2A3340] bg-[#121721] p-5 sm:p-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-lg font-semibold text-[#F8FAFC]">ICE contacts</h2>
              <button
                type="button"
                onClick={() =>
                  updateDraft("iceContacts", [
                    ...draft.iceContacts,
                    { name: "", relationship: "", phone: "" },
                  ])
                }
                className="flex min-h-11 items-center gap-2 rounded-md border border-[#3A4656] px-3 text-sm font-semibold text-[#F8FAFC] hover:border-[#F59E0B]"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
                Add contact
              </button>
            </div>
            <div className="space-y-4">
              {draft.iceContacts.map((contact, index) => (
                <div
                  key={`contact-${index}`}
                  className="grid gap-3 rounded-md border border-[#2A3340] p-4 sm:grid-cols-[1fr_1fr_1fr_auto]"
                >
                  <label>
                    <span className={labelClassName}>Name</span>
                    <input
                      className={fieldClassName}
                      value={contact.name}
                      onChange={(event) => updateContact(index, "name", event.target.value)}
                    />
                  </label>
                  <label>
                    <span className={labelClassName}>Relationship</span>
                    <input
                      className={fieldClassName}
                      value={contact.relationship}
                      onChange={(event) =>
                        updateContact(index, "relationship", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    <span className={labelClassName}>Phone</span>
                    <input
                      type="tel"
                      className={fieldClassName}
                      value={contact.phone}
                      onChange={(event) => updateContact(index, "phone", event.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft(
                        "iceContacts",
                        draft.iceContacts.filter((_, contactIndex) => contactIndex !== index),
                      )
                    }
                    aria-label={`Remove ${contact.name || "ICE"} contact`}
                    className="mt-5 flex min-h-11 items-center justify-center rounded-md border border-[#7F2D2D] px-3 text-[#FCA5A5] hover:bg-[#321719]"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <p className="m-0 flex items-start gap-2 text-xs leading-5 text-[#A7B0BD]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
            Saving encrypts the edited record with a fresh AES-GCM IV. Only the encrypted
            envelope is written to IndexedDB.
          </p>
        </form>
      ) : (
        <>
          <section className="grid gap-4 rounded-lg border border-[#3A4656] bg-[#121721] p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-7">
            <div className="min-w-0">
              <p className="mb-2 font-mono text-xs uppercase tracking-[0.16em] text-[#A7B0BD]">
                Full name
              </p>
              <h2 className="mb-2 break-words text-2xl font-semibold text-[#F8FAFC] sm:text-3xl">
                {payload.fullName || "Name not provided"}
              </h2>
              <p className="mb-0 font-mono text-sm tabular-nums text-[#A7B0BD]">
                DATE OF BIRTH · {payload.dob || "Not recorded"}
              </p>
            </div>
            <div className="min-w-36 rounded-md border border-[#6D4B14] bg-[#211B10] px-5 py-4 text-center">
              <p className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#F59E0B]">
                Blood type
              </p>
              <p className="m-0 font-mono text-5xl font-bold tabular-nums leading-none text-[#F8FAFC]">
                {payload.bloodType || "—"}
              </p>
            </div>
          </section>

          <section aria-labelledby="allergies-title">
            <div className="mb-3 flex items-center gap-2 text-[#EF4444]">
              <AlertTriangle aria-hidden="true" className="h-5 w-5" />
              <h2 id="allergies-title" className="m-0 text-base font-bold uppercase tracking-wide">
                Critical allergies
              </h2>
            </div>
            {payload.allergies.length > 0 ? (
              <ul className="grid gap-3 p-0 sm:grid-cols-2">
                {payload.allergies.map((allergy, index) => (
                  <li
                    key={`${allergy}-${index}`}
                    className="flex min-h-14 items-center gap-3 rounded-md border border-[#7F2D2D] bg-[#321719] px-4 py-3 font-semibold text-[#FECACA]"
                  >
                    <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0 text-[#EF4444]" />
                    {allergy}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-md border border-[#2A3340] bg-[#121721] px-4 py-3 text-sm text-[#A7B0BD]">
                No allergies recorded.
              </p>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <RecordList title="Medications" items={payload.medications} />
            <RecordList title="Conditions" items={payload.conditions} />
            <section className="rounded-lg border border-[#2A3340] bg-[#121721] p-5">
              <h2 className="mb-3 text-base font-semibold text-[#F8FAFC]">Emergency notes</h2>
              <p className="m-0 whitespace-pre-wrap text-sm leading-6 text-[#D3D9E1]">
                {payload.emergencyNotes || "No emergency notes recorded."}
              </p>
            </section>
            <section className="rounded-lg border border-[#2A3340] bg-[#121721] p-5">
              <h2 className="mb-3 text-base font-semibold text-[#F8FAFC]">
                ICE emergency contacts
              </h2>
              {payload.iceContacts.length > 0 ? (
                <ul className="space-y-3 p-0">
                  {payload.iceContacts.map((contact, index) => (
                    <li
                      key={`${contact.name}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-3 border-t border-[#2A3340] pt-3 first:border-0 first:pt-0"
                    >
                      <span>
                        <strong className="block text-sm text-[#F8FAFC]">{contact.name}</strong>
                        <span className="text-xs text-[#A7B0BD]">{contact.relationship}</span>
                      </span>
                      <a
                        href={telHref(contact.phone)}
                        className="flex min-h-11 items-center rounded-md border border-[#3A4656] px-3 font-mono text-sm tabular-nums text-[#10B981] hover:border-[#10B981]"
                      >
                        {contact.phone}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 text-sm text-[#A7B0BD]">No ICE contacts recorded.</p>
              )}
            </section>
          </div>

          <p className="m-0 flex items-center gap-2 font-mono text-[11px] uppercase tracking-wide text-[#A7B0BD]">
            <Check aria-hidden="true" className="h-4 w-4 text-[#10B981]" />
            Updated {new Date(payload.updatedAt).toLocaleString()}
          </p>
        </>
      )}
    </section>
  );
}

function RecordList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-lg border border-[#2A3340] bg-[#121721] p-5">
      <h2 className="mb-3 text-base font-semibold text-[#F8FAFC]">{title}</h2>
      {items.length > 0 ? (
        <ul className="space-y-2 p-0">
          {items.map((item, index) => (
            <li
              key={`${title}-${index}`}
              className="border-t border-[#2A3340] pt-2 text-sm leading-6 text-[#D3D9E1] first:border-0 first:pt-0"
            >
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-sm text-[#A7B0BD]">None recorded.</p>
      )}
    </section>
  );
}
