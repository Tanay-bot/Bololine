// Starter content for a new business, per business type (task M3.4).
// The admin uses these defaults when creating a business; the team edits the
// answers and catalog with the owner afterwards. The default FAQs only state
// things that are always true of BoloLine's own request flow (requests are
// confirmed by the business, no payment over the phone), so the agent never
// speaks an invented fact.

import type { BusinessType } from "./prompt";

export type BusinessTemplate = {
  type: BusinessType;
  label: string;
  /** Which server tool the agent uses for requests of this type. */
  tool: "request_order" | "request_booking" | "take_message";
  /** Short description of the greeting style, shown to the admin. */
  greetingStyle: string;
  catalogTitle: string;
  catalogCategories: string[];
  defaultFaqs: { q: string; a: string }[];
  defaultNotes: string;
};

export const BUSINESS_TEMPLATES: Record<BusinessType, BusinessTemplate> = {
  restaurant: {
    type: "restaurant",
    label: "Restaurant",
    tool: "request_order",
    greetingStyle: "Warm and quick: thanks for calling, the restaurant's name, AI assistant, offer the main other language.",
    catalogTitle: "Menu",
    catalogCategories: ["Starters", "Mains", "Breads", "Sides", "Drinks"],
    defaultFaqs: [
      {
        q: "How do I place an order?",
        a: "Call this number and the assistant will take your pickup order. We confirm every order by text.",
      },
      {
        q: "Can I pay over the phone?",
        a: "No. No payment is taken over the phone. Pay when you pick up your order.",
      },
    ],
    defaultNotes: "Phone orders are for pickup only. We do not take delivery orders by phone. No payment is taken over the phone.",
  },
  salon: {
    type: "salon",
    label: "Salon",
    tool: "request_booking",
    greetingStyle: "Friendly and calm: thanks for calling, the salon's name, AI assistant, offer the main other language.",
    catalogTitle: "Services",
    catalogCategories: ["Hair", "Nails", "Skin", "Packages"],
    defaultFaqs: [
      {
        q: "How do I book an appointment?",
        a: "Call this number and the assistant will take your booking request. The salon confirms every appointment by text.",
      },
      {
        q: "Is my appointment confirmed right away?",
        a: "No. The assistant takes a booking request and the salon confirms it by text.",
      },
    ],
    defaultNotes: "Requests are booking requests only. The salon confirms every appointment by text.",
  },
  auto_shop: {
    type: "auto_shop",
    label: "Auto shop",
    tool: "request_booking",
    greetingStyle: "Direct and helpful: thanks for calling, the shop's name, AI assistant, offer the main other language.",
    catalogTitle: "Services",
    catalogCategories: ["Maintenance", "Brakes", "Tires", "Diagnostics"],
    defaultFaqs: [
      {
        q: "How do I schedule a service?",
        a: "Call this number and the assistant will take a booking request. The shop confirms the time by text.",
      },
      {
        q: "Can you give me a price over the phone?",
        a: "The assistant can share listed service prices. Final prices are confirmed by the shop after it sees the vehicle.",
      },
    ],
    defaultNotes: "Requests are booking requests only. The shop confirms every appointment by text.",
  },
  tutoring: {
    type: "tutoring",
    label: "Tutoring center",
    tool: "request_booking",
    greetingStyle: "Encouraging and clear: thanks for calling, the center's name, AI assistant, offer the main other language.",
    catalogTitle: "Programs",
    catalogCategories: ["Math", "English", "Test prep", "Languages"],
    defaultFaqs: [
      {
        q: "How do I sign up for a class?",
        a: "Call this number and the assistant will take a booking request. The center confirms the class time by text.",
      },
      {
        q: "Is my spot confirmed right away?",
        a: "No. The assistant takes a request and the center confirms it by text.",
      },
    ],
    defaultNotes: "Requests are booking requests only. The center confirms every class by text.",
  },
  other: {
    type: "other",
    label: "Other local service",
    tool: "take_message",
    greetingStyle: "Simple and warm: thanks for calling, the business's name, AI assistant, offer the main other language.",
    catalogTitle: "Services",
    catalogCategories: ["Services"],
    defaultFaqs: [
      {
        q: "How do I leave a message?",
        a: "Call this number and the assistant will take a message for the owner. The owner calls back.",
      },
    ],
    defaultNotes: "The assistant takes messages for the owner and the owner calls back.",
  },
};

export function templateFor(type: string): BusinessTemplate {
  return BUSINESS_TEMPLATES[type as BusinessType] ?? BUSINESS_TEMPLATES.other;
}
