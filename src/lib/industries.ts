import type { LanguageCode } from "./options";

export type CallLine = {
  who: "agent" | "caller";
  /** English text (a translation when the call isn't in English). */
  text: string;
  /** The words as spoken, for the first line in another language. Needs a native-speaker check. */
  original?: { lang: LanguageCode; text: string };
};

export type Industry = {
  slug: "restaurants" | "salons" | "auto-shops" | "tutoring";
  name: string;
  title: string;
  intro: string;
  pains: string[];
  questions: string[];
  takes: { label: string; detail: string }[];
  sample: {
    business: string;
    language: string;
    lines: CallLine[];
    afterCall: string;
  };
};

export const INDUSTRIES: Industry[] = [
  {
    slug: "restaurants",
    name: "Restaurants",
    title: "The dinner rush can’t wait. Neither can your callers.",
    intro:
      "When the kitchen is slammed and nobody can grab the phone, BoloLine answers, tells callers your hours and menu, and takes pickup order requests for you to confirm.",
    pains: [
      "Phones ring hardest when you’re busiest",
      "Callers ask the same questions all day",
      "A missed call is often a lost order",
    ],
    questions: [
      "Are you open right now? How late tonight?",
      "Do you have vegetarian or halal options?",
      "How much is the chicken biryani?",
      "Do you cater for parties of 40?",
      "Where do I park?",
      "Can I order two butter chicken plates for pickup at 7?",
    ],
    takes: [
      { label: "Pickup order requests", detail: "Items, pickup time and name. You confirm from your dashboard. No payment on the phone." },
      { label: "Catering and party questions", detail: "Taken as a message with the date, head count and callback number." },
      { label: "Messages", detail: "Anything else, with the caller’s name, number, language and reason." },
    ],
    sample: {
      business: "Spice Garden (our demo restaurant)",
      language: "Hindi",
      lines: [
        {
          who: "agent",
          text: "Thanks for calling Spice Garden in Sugar Land! This is a BoloLine demo, and I’m the restaurant’s AI assistant. Hindi ke liye, Hindi mein boliye.",
        },
        {
          who: "caller",
          text: "Hello, how late are you open tonight?",
          original: { lang: "hi", text: "नमस्ते, आज रात आप कितने बजे तक खुले हैं?" },
        },
        { who: "agent", text: "We’re open until 10 tonight. Would you like to place a pickup order?" },
        { who: "caller", text: "Yes, two butter chicken and four garlic naan, at 7:30." },
        {
          who: "agent",
          text: "Two butter chicken and four garlic naan for pickup at 7:30. May I have your name? The restaurant will confirm by text shortly.",
        },
      ],
      afterCall:
        "The owner gets a text: “New pickup order request from Priya, (281) 555-0142: 2 butter chicken, 4 garlic naan, 7:30 PM.” Priya gets a text in Hindi saying her request was received, and another in Hindi once the owner confirms it.",
    },
  },
  {
    slug: "salons",
    name: "Salons",
    title: "Your hands are busy. BoloLine takes the booking.",
    intro:
      "Mid-haircut, mid-pedicure, mid-color: you can’t answer. BoloLine tells callers your prices and takes booking requests you confirm from your phone.",
    pains: [
      "You can’t stop a service to answer",
      "Callers who reach voicemail book somewhere else",
      "Price questions eat your day",
    ],
    questions: [
      "How much is a gel manicure?",
      "Do you take walk-ins on Sunday?",
      "Can I book eyebrow threading for Saturday morning?",
      "Do you do bridal makeup?",
      "How long does a keratin treatment take?",
    ],
    takes: [
      { label: "Booking requests", detail: "Service, preferred day and time, name and number. You confirm or decline with one tap." },
      { label: "Price and service questions", detail: "Answered from the price list you gave us, never guessed." },
      { label: "Messages", detail: "Anything else, marked urgent if the caller asks for a person." },
    ],
    sample: {
      business: "an example nail and hair salon",
      language: "Spanish",
      lines: [
        {
          who: "agent",
          text: "Thanks for calling! I’m the salon’s AI assistant. Para español, hable en español.",
        },
        {
          who: "caller",
          text: "Hi, how much is a gel manicure?",
          original: { lang: "es", text: "Hola, ¿cuánto cuesta un manicure de gel?" },
        },
        { who: "agent", text: "A gel manicure is $35. Would you like to request an appointment?" },
        { who: "caller", text: "Yes, Saturday morning if possible." },
        {
          who: "agent",
          text: "I’ve noted a gel manicure, Saturday morning. Can I get your name? The salon will text you to confirm the exact time.",
        },
      ],
      afterCall: "The owner gets the booking request in English, confirms 10:30 AM, and the caller gets that confirmation by text in Spanish.",
    },
  },
  {
    slug: "auto-shops",
    name: "Auto shops",
    title: "Under a car? BoloLine has the phone.",
    intro:
      "Your techs shouldn’t have to wipe their hands to answer the phone. BoloLine answers hours and service questions and takes appointment requests and messages.",
    pains: [
      "Nobody can answer from under a car",
      "Callers want a quick answer or they call the next shop",
      "Status calls interrupt real work",
    ],
    questions: [
      "Do you do state inspections? How much?",
      "How much is an oil change for a 2018 Camry?",
      "Are you open Saturday?",
      "Can I bring my car in tomorrow for brakes?",
      "Is my car ready yet?",
    ],
    takes: [
      { label: "Appointment requests", detail: "Service, vehicle, preferred day and time, name and number." },
      { label: "Status questions", detail: "Taken as a message for you to call back. BoloLine never guesses a repair status." },
      { label: "Messages", detail: "Anything else, with an English summary for you." },
    ],
    sample: {
      business: "an example auto repair shop",
      language: "Vietnamese",
      lines: [
        { who: "agent", text: "Thanks for calling! I’m the shop’s AI assistant. How can I help?" },
        {
          who: "caller",
          text: "Hello, do you do oil changes on Saturday?",
          original: { lang: "vi", text: "Xin chào, thứ Bảy tiệm có thay nhớt không?" },
        },
        { who: "agent", text: "Yes, we’re open Saturday 8 to 2, and a standard oil change starts at $45. Want me to request a time?" },
        { who: "caller", text: "9 AM, for a Honda Civic." },
        { who: "agent", text: "Got it: oil change, Honda Civic, Saturday 9 AM. The shop will text you to confirm." },
      ],
      afterCall: "The owner sees the request in the dashboard and gets a text. The caller gets a Vietnamese confirmation once the owner confirms.",
    },
  },
  {
    slug: "tutoring",
    name: "Tutoring centers",
    title: "Parents call while you’re teaching. BoloLine answers.",
    intro:
      "During class you can’t pick up. BoloLine answers parents’ questions about programs, schedules and fees in their language, and takes trial-class requests.",
    pains: [
      "Calls come in during sessions",
      "Parents often prefer their home language",
      "A slow callback can lose a new family",
    ],
    questions: [
      "Do you have SAT prep classes?",
      "What grades do you teach for math?",
      "How much is it per month?",
      "Can my son try a free class this week?",
      "What time does the Saturday class end?",
    ],
    takes: [
      { label: "Trial-class and enrollment requests", detail: "Student grade, subject, preferred time, parent’s name and number." },
      { label: "Program and fee questions", detail: "Answered from your saved programs and prices only." },
      { label: "Messages", detail: "Anything else, in the parent’s language, summarized in English for you." },
    ],
    sample: {
      business: "an example tutoring center",
      language: "Mandarin",
      lines: [
        { who: "agent", text: "Thanks for calling! I’m the center’s AI assistant. How can I help?" },
        {
          who: "caller",
          text: "Hello, do you have math classes for 6th grade?",
          original: { lang: "zh", text: "你好，你们有六年级的数学课吗？" },
        },
        { who: "agent", text: "Yes, 6th grade math meets Tuesdays and Thursdays at 5 PM. Would you like to request a trial class?" },
        { who: "caller", text: "Yes, this Thursday please." },
        { who: "agent", text: "I’ve requested a trial class for Thursday at 5. May I have your name? The center will text you to confirm." },
      ],
      afterCall: "The owner gets an English summary by text. The parent gets the confirmation in Mandarin.",
    },
  },
];

export function getIndustry(slug: Industry["slug"]): Industry {
  const industry = INDUSTRIES.find((i) => i.slug === slug);
  if (!industry) throw new Error(`Unknown industry ${slug}`);
  return industry;
}
