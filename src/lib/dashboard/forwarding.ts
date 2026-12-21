// Call-forwarding how-to for the owner setup page (task M3.3). Codes were
// checked against each carrier's support page in December 2026. They can
// change and some plans differ, so every guide says to check the carrier page
// if a code does not work.
//
// IMPORTANT: conditional forwarding forwards calls to the owner's phone only
// when the owner does not answer (or the line is busy). The owner keeps their
// number; missed calls ring at BoloLine.

export type ForwardingCode = {
  label: string;
  /** Template with {number10} (10 digits) or {number11} (1 + 10 digits). */
  activate: string;
  cancel?: string;
  note?: string;
};

export type CarrierGuide = {
  id: string;
  name: string;
  summary: string;
  steps: string[];
  codes: ForwardingCode[];
  source: { label: string; url: string };
};

/** "+12815550100" -> "2815550100". Returns digits only (max 11). */
export function dialDigits(e164: string | null | undefined): string {
  const digits = (e164 ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1);
  return digits;
}

/** Fill {number10} / {number11} in a code template. Missing number shows a placeholder. */
export function fillNumber(template: string, e164: string | null | undefined): string {
  const ten = dialDigits(e164);
  const hasNumber = ten.length === 10;
  return template
    .replace(/\{number10\}/g, hasNumber ? ten : "[BoloLine number]")
    .replace(/\{number11\}/g, hasNumber ? `1${ten}` : "[BoloLine number]");
}

export function carrierGuides(bololineE164: string | null | undefined): CarrierGuide[] {
  const n10 = dialDigits(bololineE164) || "[BoloLine number]";
  const n11 = dialDigits(bololineE164) ? `1${dialDigits(bololineE164)}` : "[BoloLine number]";

  return [
    {
      id: "tmobile",
      name: "T-Mobile",
      summary: "Dial a short code from the phone that takes your calls. Forward when you do not answer.",
      steps: [
        "Open the Phone app and dial the code for calls you do not answer. Press call.",
        "Wait for the confirmation message, then hang up.",
        "Optional: the code below also sets a 10-second ring delay (5 to 30 seconds is allowed).",
      ],
      codes: [
        { label: "Forward when you do not answer", activate: `**61*${n11}#`, cancel: "##61#" },
        { label: "Same, with a 10-second ring delay", activate: `**61*${n11}**10#`, cancel: "##61#" },
        { label: "Forward when the line is busy", activate: `**67*${n11}#`, cancel: "##67#" },
        { label: "Reset busy, no-answer and unreachable forwarding", activate: "##004#", note: "This resets to the default, which may not be off. Check your phone settings." },
      ],
      source: { label: "T-Mobile self-service short codes", url: "https://www.t-mobile.com/support/plans-features/self-service-short-codes" },
    },
    {
      id: "verizon",
      name: "Verizon",
      summary: "One code covers calls that are busy or not answered. Your phone rings first (3 to 6 rings), then the call goes to BoloLine.",
      steps: [
        "Open the Phone app and dial the code with the BoloLine number. Press call.",
        "Wait for the confirmation message, then hang up.",
        "To turn it off, dial *73 and press call.",
      ],
      codes: [{ label: "Forward busy or unanswered calls", activate: `*71${n10}`, cancel: "*73" }],
      source: { label: "Verizon: turn call forwarding on", url: "https://www.verizon.com/support/knowledge-base-181139" },
    },
    {
      id: "att",
      name: "AT&T",
      summary: "AT&T does not publish dial codes for wireless conditional forwarding. Turn it on in your phone's settings (Android) or ask AT&T (iPhone).",
      steps: [
        "Android: open the Phone app, then Settings, then Calling accounts, choose your SIM, then Call forwarding.",
        "Choose “When unanswered” (and “When busy”), enter the BoloLine number, and turn it on.",
        "Turn it off or check the saved number on the same screen. A forwarding icon shows in the status bar.",
        "iPhone: the built-in Call Forwarding screen forwards every call. Contact AT&T to set up conditional forwarding.",
        "AT&T home phone: use the codes in the Landline and VoIP card below, or ask AT&T.",
      ],
      codes: [],
      source: { label: "AT&T: call forwarding", url: "https://www.att.com/support/article/wireless/KM1011513/" },
    },
    {
      id: "landline",
      name: "Landline and VoIP",
      summary: "Codes depend on your provider. Look for “call forwarding when busy or no answer” in your provider's app or website, or ask support.",
      steps: [
        "Open your provider's app or website and find calling features or call forwarding.",
        "Choose forwarding for calls that are busy or not answered, and enter the BoloLine number.",
        "If your provider uses star codes, try the common ones below. Turn forwarding off the same way.",
        "If a code does not work, stop and ask your provider. Wrong codes can forward every call.",
      ],
      codes: [
        { label: "Forward when you do not answer (common)", activate: `*92${n10}#`, cancel: "*93#", note: "Used by AT&T home phone and some VoIP providers." },
        { label: "Forward when the line is busy (common)", activate: `*90${n10}#`, cancel: "*91#", note: "Used by many home phone and VoIP providers." },
      ],
      source: { label: "AT&T home phone star codes", url: "https://www.att.com/support/article/home-phone/KM1000459" },
    },
  ];
}
