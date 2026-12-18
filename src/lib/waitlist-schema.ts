import { z } from "zod";
import { BEST_TIMES, BUSINESS_TYPES, LANGUAGES } from "./options";

const businessTypes = BUSINESS_TYPES.map((t) => t.value) as [string, ...string[]];
const bestTimes = BEST_TIMES.map((t) => t.value) as [string, ...string[]];
const languageCodes = LANGUAGES.map((l) => l.code) as [string, ...string[]];

/** US number → E.164 (+1XXXXXXXXXX), or null when it isn't a valid 10-digit US number. */
export function toUsE164(input: string): string | null {
  const digits = input.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(digits)) return null;
  return `+1${digits}`;
}

export const waitlistSchema = z.object({
  business_name: z.string().trim().min(1, "Add your business name.").max(120),
  business_type: z.enum(businessTypes, { message: "Choose a business type." }),
  owner_name: z.string().trim().min(1, "Add your name.").max(120),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const e164 = toUsE164(v);
      if (!e164) {
        ctx.addIssue({ code: "custom", message: "Enter a 10-digit US phone number." });
        return z.NEVER;
      }
      return e164;
    }),
  email: z
    .string()
    .trim()
    .max(200)
    .transform((v) => v.toLowerCase())
    .pipe(z.union([z.literal(""), z.email("Enter a valid email, or leave it blank.")]))
    .transform((v) => v || null),
  languages: z.array(z.enum(languageCodes)).max(languageCodes.length),
  best_time: z
    .union([z.literal(""), z.enum(bestTimes)])
    .transform((v) => v || null),
  note: z
    .string()
    .trim()
    .max(1000)
    .transform((v) => v || null),
  wants_demo: z.boolean(),
  source: z.string().trim().max(60).default("site"),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;

export type WaitlistState =
  | { status: "idle" }
  | { status: "success"; ownerName: string }
  | { status: "error"; message: string; fieldErrors?: Partial<Record<string, string>>; values?: WaitlistValues };

/** What the person typed, sent back with an error so the form can refill itself without JavaScript. */
export type WaitlistValues = {
  business_name: string;
  business_type: string;
  owner_name: string;
  phone: string;
  email: string;
  languages: string[];
  best_time: string;
  note: string;
  wants_demo: boolean;
};
