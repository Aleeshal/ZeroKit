import { EMERGENCY_PLAYBOOKS } from "../data/emergencyPlaybooks";

const STORAGE_KEY = "zerokit.playbooks.v1";
const knownStepIds = new Set(
  EMERGENCY_PLAYBOOKS.flatMap((playbook) =>
    playbook.steps.map((step) => step.id),
  ),
);

function getLocalStorage(): Storage {
  if (typeof window === "undefined") {
    throw new Error("Checklist storage is only available in a browser.");
  }

  try {
    return window.localStorage;
  } catch (error) {
    throw new Error("Local checklist storage is unavailable.", { cause: error });
  }
}

function validateStepId(stepId: string): void {
  if (!knownStepIds.has(stepId)) {
    throw new TypeError("Unknown emergency playbook step.");
  }
}

function validateChecklistState(
  value: unknown,
): asserts value is Record<string, boolean> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new TypeError("Saved checklist data has an invalid format.");
  }

  for (const [stepId, completed] of Object.entries(value)) {
    if (!knownStepIds.has(stepId) || typeof completed !== "boolean") {
      throw new TypeError("Saved checklist data contains invalid step state.");
    }
  }
}

function saveChecklistState(state: Record<string, boolean>): void {
  validateChecklistState(state);
  try {
    getLocalStorage().setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    throw new Error("Checklist progress could not be saved on this device.", {
      cause: error,
    });
  }
}

export function loadChecklistState(): Record<string, boolean> {
  let serialized: string | null;
  try {
    serialized = getLocalStorage().getItem(STORAGE_KEY);
  } catch (error) {
    throw new Error("Checklist progress could not be read on this device.", {
      cause: error,
    });
  }

  if (serialized === null) {
    return {};
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch (error) {
    throw new TypeError("Saved checklist data is not valid JSON.", {
      cause: error,
    });
  }

  validateChecklistState(parsed);
  return parsed;
}

export function toggleChecklistStep(
  stepId: string,
): Record<string, boolean> {
  validateStepId(stepId);
  const state = loadChecklistState();
  const nextState = { ...state, [stepId]: state[stepId] !== true };
  saveChecklistState(nextState);
  return nextState;
}

export function resetPlaybookChecklist(
  stepIds: readonly string[],
): Record<string, boolean> {
  for (const stepId of stepIds) {
    validateStepId(stepId);
  }

  const state = loadChecklistState();
  const nextState = { ...state };
  for (const stepId of stepIds) {
    nextState[stepId] = false;
  }

  saveChecklistState(nextState);
  return nextState;
}
