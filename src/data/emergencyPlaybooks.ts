export type PlaybookSeverity = "CRITICAL" | "HIGH";

export interface EmergencyPlaybookStep {
  id: string;
  title: string;
  instructions: string;
}

export interface EmergencyPlaybook {
  id: string;
  title: string;
  severity: PlaybookSeverity;
  triageSummary: string;
  steps: readonly EmergencyPlaybookStep[];
  criticalWarnings: readonly string[];
}

export const EMERGENCY_PLAYBOOKS: readonly EmergencyPlaybook[] = [
  {
    id: "severe-bleeding-trauma",
    title: "Severe Bleeding & Trauma",
    severity: "CRITICAL",
    triageSummary:
      "Make the scene safe, call local emergency services, and control severe bleeding with firm direct pressure while help is coming.",
    steps: [
      {
        id: "bleeding-scene-safety",
        title: "Check scene safety",
        instructions:
          "Look for traffic, fire, unstable structures, electricity, or other hazards. Use gloves or a clean barrier if available. Do not enter an unsafe scene.",
      },
      {
        id: "bleeding-call-emergency-services",
        title: "Call emergency services",
        instructions:
          "Ask someone to call and bring an AED and first-aid kit. If alone, call on speaker when safe and follow the dispatcher’s instructions.",
      },
      {
        id: "bleeding-direct-pressure",
        title: "Apply firm, continuous pressure",
        instructions:
          "Press clean gauze or cloth directly onto the wound. Keep pressure steady. If blood soaks through, add more material on top without removing the first layer.",
      },
      {
        id: "bleeding-tourniquet",
        title: "Use a commercial tourniquet for life-threatening limb bleeding",
        instructions:
          "If trained and one is available, follow its instructions and place it above the wound, not over a joint. Tighten until bleeding stops and note the time. Do not loosen it.",
      },
      {
        id: "bleeding-monitor",
        title: "Monitor and keep the person warm",
        instructions:
          "Watch breathing and responsiveness. Keep the person still and warm. If they become unresponsive and are not breathing normally, begin CPR and use an AED if available and you are able.",
      },
    ],
    criticalWarnings: [
      "Do not remove an embedded object; apply pressure around it and wait for responders.",
      "Do not delay emergency services to search for supplies. Do not use an improvised tourniquet or loosen a tourniquet already applied.",
      "Do not give food, drink, or medication to someone with severe bleeding unless a dispatcher or clinician directs you.",
    ],
  },
  {
    id: "anaphylaxis-airway-emergency",
    title: "Anaphylaxis & Airway Emergency",
    severity: "CRITICAL",
    triageSummary:
      "Sudden breathing trouble, throat or tongue swelling, collapse, or symptoms affecting multiple body systems may be anaphylaxis. Use prescribed epinephrine promptly and call emergency services.",
    steps: [
      {
        id: "anaphylaxis-call-emergency-services",
        title: "Call emergency services",
        instructions:
          "State that anaphylaxis is suspected and describe any breathing difficulty, swelling, or collapse. Put the call on speaker and follow dispatcher instructions.",
      },
      {
        id: "anaphylaxis-epinephrine",
        title: "Help use the prescribed epinephrine auto-injector",
        instructions:
          "Use the person’s prescribed auto-injector as soon as anaphylaxis is suspected. Follow the device instructions and their emergency action plan; use the outer thigh site specified by the device.",
      },
      {
        id: "anaphylaxis-safe-position",
        title: "Keep the person in a safe position",
        instructions:
          "Have them lie flat with legs raised if tolerated. If breathing is harder while flat, allow a position that eases breathing. Do not let them stand or walk; use the recovery position if unconscious but breathing.",
      },
      {
        id: "anaphylaxis-second-dose",
        title: "Prepare a second dose if symptoms continue",
        instructions:
          "If symptoms persist or return and another prescribed auto-injector is available, follow the person’s action plan or emergency dispatcher’s directions.",
      },
      {
        id: "anaphylaxis-monitor",
        title: "Stay and monitor breathing",
        instructions:
          "Keep checking responsiveness and breathing until help arrives. If they stop breathing normally, begin CPR and use an AED if available and you are able. Hand used devices to responders.",
      },
    ],
    criticalWarnings: [
      "Do not wait to see whether severe symptoms pass. Epinephrine is the first-line emergency treatment for anaphylaxis; antihistamines are not a substitute.",
      "Do not give food, drink, or oral medication to someone who is struggling to breathe or swallow.",
      "Symptoms can return after initial improvement. Emergency medical assessment is still needed.",
    ],
  },
  {
    id: "earthquake-structural-collapse",
    title: "Earthquake & Structural Collapse",
    severity: "CRITICAL",
    triageSummary:
      "During shaking, Drop, Cover, and Hold On. After it stops, move away from immediate hazards and do not enter damaged structures.",
    steps: [
      {
        id: "earthquake-drop-cover-hold",
        title: "Drop, Cover, and Hold On",
        instructions:
          "Get low, cover your head and neck, and shelter under sturdy furniture if available. Hold on until shaking stops. Stay away from windows and exterior walls.",
      },
      {
        id: "earthquake-open-area",
        title: "If outdoors or driving, move safely",
        instructions:
          "Outdoors, move to an open area away from buildings, trees, and power lines. In a vehicle, pull over away from bridges and wires, set the brake, and remain inside until shaking stops.",
      },
      {
        id: "earthquake-check-injuries",
        title: "Check for injuries and immediate hazards",
        instructions:
          "Once safe, check yourself and nearby people for urgent injuries. Call emergency services for life-threatening conditions. Watch for fire, gas leaks, exposed wires, and falling debris.",
      },
      {
        id: "earthquake-evacuate-damage",
        title: "Leave damaged buildings carefully",
        instructions:
          "Use stairs, not elevators. Move to a clear area and expect aftershocks. Do not re-enter a damaged building or approach downed power lines; wait for qualified responders.",
      },
      {
        id: "earthquake-communications",
        title: "Conserve power and follow local alerts",
        instructions:
          "Use text messages when possible, keep calls brief, and listen to a battery-powered or hand-crank radio for local instructions. Share your location and immediate needs with trusted contacts when service is available.",
      },
    ],
    criticalWarnings: [
      "Do not light matches or operate electrical switches if you suspect a gas leak. Leave the area and alert responders from a safe location.",
      "Do not enter collapsed or visibly damaged structures to search for people; report their last known location to emergency services.",
      "Avoid downed wires, unstable walls, and damaged roads. Conditions can worsen during aftershocks.",
    ],
  },
  {
    id: "grid-blackout-zero-signal",
    title: "Grid Blackout & Zero-Signal Comms",
    severity: "HIGH",
    triageSummary:
      "Check for immediate danger, protect people who rely on powered medical equipment, prevent carbon-monoxide poisoning, and conserve communication power.",
    steps: [
      {
        id: "blackout-check-hazards",
        title: "Check people and immediate hazards",
        instructions:
          "Use a flashlight to check for injuries, fire, flooding, or electrical hazards. Call emergency services for immediate danger when a connection is available; otherwise move toward a known staffed emergency site if it is safe.",
      },
      {
        id: "blackout-medical-power",
        title: "Protect people who need powered equipment",
        instructions:
          "Check battery reserve on essential medical devices. Follow the device maker’s emergency plan and move to a powered care site or shelter before reserves run low. Do not change prescribed treatment without a clinician.",
      },
      {
        id: "blackout-carbon-monoxide",
        title: "Prevent carbon-monoxide exposure",
        instructions:
          "Use battery lights instead of candles where possible. Operate generators, grills, and camp stoves outdoors only, well away from doors, windows, and vents. Never run them indoors or in a garage.",
      },
      {
        id: "blackout-conserve-comms",
        title: "Conserve communication power",
        instructions:
          "Lower screen brightness, enable low-power mode, and use text messages or brief calls when service returns. Keep an offline contact list and map available; use a battery-powered radio for local instructions.",
      },
      {
        id: "blackout-utilities-and-food",
        title: "Reduce secondary risks",
        instructions:
          "Keep refrigerator and freezer doors closed. Avoid elevators, flooded areas, and downed lines. Use safe drinking water and follow local boil-water or evacuation notices when they become available.",
      },
    ],
    criticalWarnings: [
      "Never use a generator, charcoal grill, or camp stove inside a home, tent, or garage. Carbon monoxide can kill without warning.",
      "Treat every downed power line as energized. Keep away and report it to the utility or emergency services.",
      "Do not drive through floodwater or approach damaged electrical equipment.",
    ],
  },
  {
    id: "lost-wallet-compromised-phone",
    title: "Lost Wallet & Compromised Phone",
    severity: "HIGH",
    triageSummary:
      "Prioritize personal safety, secure payment methods and accounts from a trusted device, and use only official recovery channels.",
    steps: [
      {
        id: "loss-move-to-safety",
        title: "Move to a safe place",
        instructions:
          "Do not confront or pursue a suspected thief. If anyone is in immediate danger, contact local emergency services when possible.",
      },
      {
        id: "loss-secure-device",
        title: "Secure the missing device",
        instructions:
          "From a trusted device, use the device maker’s official recovery tools to lock it and sign out sessions. If you cannot access those tools, contact the provider through a known official channel.",
      },
      {
        id: "loss-suspend-sim",
        title: "Contact your mobile carrier",
        instructions:
          "Ask the carrier to suspend a missing SIM or service and protect the account against unauthorized changes. Use a phone number or contact method you already trust.",
      },
      {
        id: "loss-protect-accounts",
        title: "Protect important online accounts",
        instructions:
          "From a trusted device, secure your primary email and financial accounts first: change passwords, revoke unknown sessions, and review recovery and multi-factor settings.",
      },
      {
        id: "loss-freeze-payment-cards",
        title: "Freeze cards and report missing documents",
        instructions:
          "Contact card issuers using a number from a trusted statement or official material to freeze missing cards and review recent activity. Follow the issuing authority’s process for lost identification.",
      },
      {
        id: "loss-notify-contacts",
        title: "Notify contacts and keep a record",
        instructions:
          "Tell trusted contacts to verify unusual requests supposedly from you. Record report reference numbers and follow up with the carrier, bank, and relevant authorities.",
      },
    ],
    criticalWarnings: [
      "Do not confront a suspected thief or disclose a passphrase, password, or one-time verification code to someone who contacts you.",
      "Avoid recovery links in unsolicited messages. Navigate through a provider’s official app or other contact details you already trust.",
      "A remote lock or erase command may need network access before it takes effect. Continue account and payment protections even if the device appears unreachable.",
    ],
  },
];
