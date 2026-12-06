import { useEffect, useState } from "react";
import { AlertTriangle, Check, RotateCcw, ShieldAlert } from "lucide-react";
import { EMERGENCY_PLAYBOOKS } from "../data/emergencyPlaybooks";
import {
  loadChecklistState,
  resetPlaybookChecklist,
  toggleChecklistStep,
} from "../storage/checklistStore";

function describeStorageError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Checklist progress could not be saved on this device.";
}

export function PlaybookChecklist() {
  const [activePlaybookId, setActivePlaybookId] = useState(
    EMERGENCY_PLAYBOOKS[0].id,
  );
  const [completedSteps, setCompletedSteps] = useState<
    Record<string, boolean>
  >({});
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    let active = true;
    try {
      const state = loadChecklistState();
      if (active) {
        setCompletedSteps(state);
      }
    } catch (error) {
      if (active) {
        setStorageError(describeStorageError(error));
      }
    }

    return () => {
      active = false;
    };
  }, []);

  const playbook =
    EMERGENCY_PLAYBOOKS.find((item) => item.id === activePlaybookId) ??
    EMERGENCY_PLAYBOOKS[0];
  const completedCount = playbook.steps.filter(
    (step) => completedSteps[step.id] === true,
  ).length;
  const progressPercent = Math.round(
    (completedCount / playbook.steps.length) * 100,
  );

  function handleToggle(stepId: string) {
    try {
      setCompletedSteps(toggleChecklistStep(stepId));
      setStorageError("");
    } catch (error) {
      setStorageError(describeStorageError(error));
    }
  }

  function handleReset() {
    if (!window.confirm(`Reset the ${playbook.title} checklist?`)) {
      return;
    }

    try {
      setCompletedSteps(
        resetPlaybookChecklist(playbook.steps.map((step) => step.id)),
      );
      setStorageError("");
    } catch (error) {
      setStorageError(describeStorageError(error));
    }
  }

  function handleRetryStorage() {
    try {
      setCompletedSteps(loadChecklistState());
      setStorageError("");
    } catch (error) {
      setStorageError(describeStorageError(error));
    }
  }

  return (
    <section className="space-y-6" aria-labelledby="playbooks-title">
      <header className="border-b border-[#2A3340] pb-5">
        <p className="mb-2 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#F59E0B]">
          Zero-signal field protocols
        </p>
        <h1
          id="playbooks-title"
          className="mb-3 text-3xl font-semibold tracking-tight text-[#F8FAFC] sm:text-4xl"
        >
          Emergency Playbooks
        </h1>
        <p className="m-0 max-w-3xl text-sm leading-6 text-[#A7B0BD]">
          Offline checklists for urgent situations. Keep yourself safe, contact
          local emergency services when possible, and follow instructions from
          qualified responders.
        </p>
      </header>

      <nav
        aria-label="Emergency scenarios"
        className="grid gap-2 sm:grid-cols-2"
      >
        {EMERGENCY_PLAYBOOKS.map((item) => {
          const selected = item.id === playbook.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePlaybookId(item.id)}
              aria-pressed={selected}
              className={`flex min-h-14 items-center justify-between gap-3 rounded-md border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                selected
                  ? "border-[#F59E0B] bg-[#211B10] text-[#F8FAFC]"
                  : "border-[#2A3340] bg-[#121721] text-[#A7B0BD] hover:border-[#536172] hover:text-[#F8FAFC]"
              }`}
            >
              <span>{item.title}</span>
              <span
                className={`shrink-0 font-mono text-[10px] uppercase tracking-wider ${
                  item.severity === "CRITICAL"
                    ? "text-[#FCA5A5]"
                    : "text-[#F59E0B]"
                }`}
              >
                {item.severity}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="rounded-lg border border-[#2A3340] bg-[#121721]">
        <div className="border-b border-[#2A3340] p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="max-w-3xl">
              <div className="mb-3 flex items-center gap-2 text-[#F59E0B]">
                <ShieldAlert aria-hidden="true" className="h-5 w-5" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Immediate triage
                </span>
              </div>
              <h2 className="mb-2 text-xl font-semibold text-[#F8FAFC] sm:text-2xl">
                {playbook.title}
              </h2>
              <p className="m-0 text-sm leading-6 text-[#D3D9E1]">
                {playbook.triageSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-md border border-[#3A4656] px-4 text-sm font-semibold text-[#F8FAFC] transition-colors hover:border-[#EF4444] hover:text-[#FCA5A5]"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Reset checklist
            </button>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-3 font-mono text-xs uppercase tracking-wider">
              <span className="text-[#A7B0BD]">Scenario completion</span>
              <span className="tabular-nums text-[#F8FAFC]">
                {completedCount.toString().padStart(2, "0")} /{" "}
                {playbook.steps.length.toString().padStart(2, "0")}{" "}
                <span className="text-[#7D8795]">· {progressPercent}%</span>
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-[#2A3340]"
              role="progressbar"
              aria-label={`${playbook.title} completion`}
              aria-valuemin={0}
              aria-valuemax={playbook.steps.length}
              aria-valuenow={completedCount}
              aria-valuetext={`${completedCount} of ${playbook.steps.length} steps complete`}
            >
              <div
                className="h-full rounded-full bg-[#10B981] transition-[width]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        <ol className="m-0 list-none divide-y divide-[#2A3340] p-0">
          {playbook.steps.map((step, index) => {
            const checked = completedSteps[step.id] === true;
            return (
              <li key={step.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => handleToggle(step.id)}
                  className="flex min-h-20 w-full items-start gap-4 px-5 py-5 text-left transition-colors hover:bg-[#181F2A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#F59E0B] sm:px-6"
                >
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded border font-mono text-xs ${
                      checked
                        ? "border-[#10B981] bg-[#10251F] text-[#10B981]"
                        : "border-[#536172] text-[#A7B0BD]"
                    }`}
                  >
                    {checked ? <Check className="h-4 w-4" /> : (index + 1).toString().padStart(2, "0")}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block text-sm font-semibold ${
                        checked ? "text-[#A7B0BD]" : "text-[#F8FAFC]"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-[#A7B0BD]">
                      {step.instructions}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="space-y-3 border-t border-[#2A3340] p-5 sm:p-6">
          <h3 className="m-0 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#FCA5A5]">
            <AlertTriangle aria-hidden="true" className="h-4 w-4" />
            Critical warnings
          </h3>
          <ul className="m-0 space-y-2 pl-5 text-sm leading-6 text-[#FECACA]">
            {playbook.criticalWarnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      </div>

      {storageError && (
        <div
          className="flex flex-col gap-3 rounded-md border border-[#7F2D2D] bg-[#321719] p-4 text-sm text-[#FECACA] sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <p className="m-0">{storageError}</p>
          <button
            type="button"
            onClick={handleRetryStorage}
            className="min-h-11 shrink-0 rounded-md border border-[#A63A3A] px-4 font-semibold text-[#FECACA] hover:bg-[#4A2022]"
          >
            Retry storage
          </button>
        </div>
      )}

      <p className="m-0 border-t border-[#2A3340] pt-4 text-xs leading-5 text-[#7D8795]">
        Checklist progress is stored on this device as step-completion flags
        only. It contains no medical record data or passphrases.
      </p>
    </section>
  );
}
