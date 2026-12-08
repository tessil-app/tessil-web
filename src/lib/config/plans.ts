// What each way of using Tessil includes, for the pricing page and the
// homepage. The limits mirror the API's defaults (tessil-api/src/config/tiers.ts
// and its PLAN_* settings); change both together. The price is charged by
// Polar, so it must match the product there.

import type { Locale } from "$lib/i18n/locale";
import { ACCESS_KEYS_ANNOUNCED } from "./launch";

/** The three columns: no account, a free account, the paid plan. */
export type PlanId = "none" | "free" | "pro";
export type Cycle = "monthly" | "annual";

export const PLAN_IDS: PlanId[] = ["none", "free", "pro"];

/** Euros. */
export const PRO_PRICE: Record<Cycle, number> = { monthly: 4.99, annual: 49.9 };

/** "4.99", "4,99" in Dutch, "9" for a round amount. No currency sign. */
export function euro(amount: number, locale: Locale = "en"): string {
  const text = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
  return locale === "nl" ? text.replace(".", ",") : text;
}

/** The column an account's tier belongs to. "max" was a second paid plan until 2026-12. */
export function planOf(tier: string | null | undefined): PlanId {
  if (!tier) return "none";
  return tier === "pro" || tier === "max" ? "pro" : "free";
}

export function isPaid(tier: string | null | undefined): boolean {
  return planOf(tier) === "pro";
}

export interface Plan {
  id: PlanId;
  name: string;
  /** One line under the price. */
  pitch: string;
  /** Under the price figure. */
  priceNote: string;
  price: Record<Cycle, number> | null;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    id: "none",
    name: "No account",
    pitch: "Drop files, get a link, done.",
    priceNote: "Nothing to sign up for",
    price: null,
    features: ["500 MB in one transfer", "Links last up to 3 days", "5 transfers a day", "A password on the link"],
  },
  {
    id: "free",
    name: "Free account",
    pitch: "More room, and transfers you can keep adding to.",
    priceNote: "Only your email, no card",
    price: null,
    features: [
      "1 GB in one transfer",
      "Links last up to 7 days",
      "20 transfers a day, 2 GB a month",
      "Add to, change and delete what you sent",
      "Let people with the link add files",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    pitch: "Everything above, far more room, and people can send to you.",
    priceNote: "",
    price: PRO_PRICE,
    features: [
      "10 GB in one transfer, files up to 5 GB",
      "Links last up to 90 days",
      "Forms: ask questions and collect files",
      "100 GB of storage",
    ],
  },
];

/** A limit drawn as three bars, each its share of the Pro value. */
export interface Meter {
  title: string;
  note: string;
  rows: Record<PlanId, { value: string; share: number }>;
}

export const METERS: Meter[] = [
  {
    title: "In one transfer",
    note: "How much you can send at once",
    rows: {
      none: { value: "500 MB", share: 0.5 / 10 },
      free: { value: "1 GB", share: 1 / 10 },
      pro: { value: "10 GB", share: 1 },
    },
  },
  {
    title: "A link lasts",
    note: "The longest you can pick",
    rows: {
      none: { value: "3 days", share: 3 / 90 },
      free: { value: "7 days", share: 7 / 90 },
      pro: { value: "90 days", share: 1 },
    },
  },
  {
    title: "In a month",
    note: "Everything you send, added up",
    rows: {
      none: { value: "500 MB", share: 0.5 / 500 },
      free: { value: "2 GB", share: 2 / 500 },
      pro: { value: "500 GB", share: 1 },
    },
  },
];

/** A cell in the comparison: a limit in words, or simply included or not. */
export type PlanValue = string | boolean;

export interface ComparisonRow {
  label: string;
  /** A short clarification under the label. */
  note?: string;
  values: Record<PlanId, PlanValue>;
}

export interface ComparisonGroup {
  title: string;
  rows: ComparisonRow[];
}

const all = (value: PlanValue): Record<PlanId, PlanValue> => ({ none: value, free: value, pro: value });
const account = { none: false, free: true, pro: true } as const;
const pro = { none: false, free: false, pro: true } as const;
const onPro = (value: string): Record<PlanId, PlanValue> => ({ none: false, free: false, pro: value });

// Every limit. Same source as the lists above: the API's tiers.
/** The table for a set of launched products. */
export function comparisonGroups(shown: { accessKeys: boolean }): ComparisonGroup[] {
  return [
    {
      title: "Sending",
      rows: [
        { label: "Size of one transfer", values: { none: "500 MB", free: "1 GB", pro: "10 GB" } },
        { label: "Size of one file", values: { none: "500 MB", free: "1 GB", pro: "5 GB" } },
        {
          label: "How long a link can last",
          note: "You pick per transfer, from one hour up to this.",
          values: { none: "3 days", free: "7 days", pro: "90 days" },
        },
        {
          label: "Sent per month",
          note: "On Pro a fair-use ceiling; storage is the limit that counts.",
          values: { none: "500 MB", free: "2 GB", pro: "500 GB" },
        },
        { label: "Transfers per day", values: { none: "5", free: "20", pro: "100" } },
        { label: "Password on a transfer", values: all(true) },
        { label: "A list of what you sent", values: account },
        { label: "Add files to a transfer later", note: "Under the same link.", values: account },
        { label: "Two-way transfers", note: "People with the link can add files too.", values: account },
        { label: "Email when files are added", values: account },
      ],
    },
    {
      title: "Receiving",
      rows: [
        { label: "Forms", note: "A link you keep, with questions and file uploads.", values: onPro("10") },
        { label: "Questions in one form", values: onPro("50") },
        {
          label: "Kinds of question",
          note: "Short and long text, one choice, several choices, yes or no, date, file.",
          values: pro,
        },
        {
          label: "Storage",
          note: "Everything you hold at one time: your transfers and the files in responses.",
          values: onPro("100 GB"),
        },
        { label: "How long responses are kept", values: onPro("90 days") },
        { label: "What one person can send at once", values: onPro("10 GB") },
        { label: "Summary per question and export to CSV", values: pro },
        { label: "A password and a closing date on a form", values: pro },
        { label: "Email when someone answers", values: pro },
        { label: "Share a form with one person", values: pro },
      ],
    },
    // Shown once the command-line tool is released.
    ...(shown.accessKeys
      ? [
          {
            title: "From a terminal or an AI assistant",
            rows: [
              {
                label: "Access keys",
                note: "One per computer or assistant that uses the tessil tool.",
                values: { none: false, free: "1", pro: "10" },
              },
              { label: "Send, fetch and list transfers", values: account },
              { label: "Use it from an assistant (MCP)", note: "It never receives a link or a key.", values: account },
            ],
          } satisfies ComparisonGroup,
        ]
      : []),
  ];
}

export const COMPARISON: ComparisonGroup[] = comparisonGroups({ accessKeys: ACCESS_KEYS_ANNOUNCED });

// The same in Dutch, by the English wording. Numbers stay as they are.
// plans.test.ts checks that every string has its Dutch.
const NL: Record<string, string> = {
  "No account": "Geen account",
  "Free account": "Gratis account",
  Pro: "Pro",
  "Drop files, get a link, done.": "Sleep bestanden, krijg een link, klaar.",
  "Nothing to sign up for": "Aanmelden hoeft niet",
  "More room, and transfers you can keep adding to.": "Meer ruimte, en transfers die je kunt blijven aanvullen.",
  "Only your email, no card": "Alleen je e-mailadres, geen kaart",
  "Everything above, far more room, and people can send to you.":
    "Alles hierboven, veel meer ruimte, en mensen kunnen naar jou sturen.",
  "500 MB in one transfer": "500 MB in één transfer",
  "Links last up to 3 days": "Links blijven tot 3 dagen geldig",
  "5 transfers a day": "5 transfers per dag",
  "A password on the link": "Een wachtwoord op de link",
  "1 GB in one transfer": "1 GB in één transfer",
  "Links last up to 7 days": "Links blijven tot 7 dagen geldig",
  "20 transfers a day, 2 GB a month": "20 transfers per dag, 2 GB per maand",
  "Add to, change and delete what you sent": "Vul aan, wijzig en verwijder wat je verstuurde",
  "Let people with the link add files": "Laat mensen met de link bestanden toevoegen",
  "Add files to a transfer later": "Later bestanden aan een transfer toevoegen",
  "Under the same link.": "Onder dezelfde link.",
  "10 GB in one transfer, files up to 5 GB": "10 GB in één transfer, bestanden tot 5 GB",
  "Links last up to 90 days": "Links blijven tot 90 dagen geldig",
  "Forms: ask questions and collect files": "Formulieren: stel vragen en verzamel bestanden",
  "100 GB of storage": "100 GB opslag",

  "In one transfer": "In één transfer",
  "How much you can send at once": "Hoeveel je in één keer kunt versturen",
  "A link lasts": "Een link blijft geldig",
  "The longest you can pick": "Het langste dat je kunt kiezen",
  "In a month": "In een maand",
  "Everything you send, added up": "Alles wat je verstuurt, opgeteld",

  Sending: "Versturen",
  "Size of one transfer": "Grootte van één transfer",
  "Size of one file": "Grootte van één bestand",
  "How long a link can last": "Hoe lang een link geldig kan blijven",
  "You pick per transfer, from one hour up to this.": "Je kiest per transfer, van een uur tot dit maximum.",
  "Sent per month": "Verstuurd per maand",
  "On Pro a fair-use ceiling; storage is the limit that counts.":
    "Bij Pro een redelijk-gebruikgrens; opslag is de grens die telt.",
  "Transfers per day": "Transfers per dag",
  "Password on a transfer": "Wachtwoord op een transfer",
  "A list of what you sent": "Een lijst met wat je verstuurde",
  "Two-way transfers": "Transfers in twee richtingen",
  "People with the link can add files too.": "Mensen met de link kunnen ook bestanden toevoegen.",
  "Email when files are added": "E-mail als er bestanden zijn toegevoegd",
  Receiving: "Ontvangen",
  Forms: "Formulieren",
  "A link you keep, with questions and file uploads.": "Een link die je houdt, met vragen en bestanden uploaden.",
  "Questions in one form": "Vragen in één formulier",
  "Kinds of question": "Soorten vragen",
  "Short and long text, one choice, several choices, yes or no, date, file.":
    "Korte en lange tekst, één keuze, meerdere keuzes, ja of nee, datum, bestand.",
  Storage: "Opslag",
  "Everything you hold at one time: your transfers and the files in responses.":
    "Alles wat je tegelijk bewaart: je transfers en de bestanden in reacties.",
  "How long responses are kept": "Hoe lang reacties bewaard blijven",
  "What one person can send at once": "Wat één persoon in één keer kan sturen",
  "Summary per question and export to CSV": "Samenvatting per vraag en export naar CSV",
  "A password and a closing date on a form": "Een wachtwoord en een sluitingsdatum op een formulier",
  "Email when someone answers": "E-mail als iemand antwoordt",
  "Share a form with one person": "Deel een formulier met één persoon",
  "From a terminal or an AI assistant": "Vanuit een terminal of een AI-assistent",
  "Access keys": "Toegangssleutels",
  "One per computer or assistant that uses the tessil tool.": "Eén per computer of assistent die de tessil-tool gebruikt.",
  "Send, fetch and list transfers": "Transfers versturen, ophalen en opsommen",
  "Use it from an assistant (MCP)": "Gebruik vanuit een assistent (MCP)",
  "It never receives a link or a key.": "Die krijgt nooit een link of een sleutel.",
};

const word = (locale: Locale) => (text: string) => (locale === "nl" ? (NL[text] ?? text) : text);

/** A value such as "30 days" in Dutch; sizes and counts need nothing. */
export function valueNl(value: PlanValue): PlanValue {
  if (typeof value !== "string") return value;
  return value.replace(/^(\d+) days?$/, (_, n) => `${n} ${n === "1" ? "dag" : "dagen"}`);
}

const valuesFor = (locale: Locale, values: Record<PlanId, PlanValue>): Record<PlanId, PlanValue> =>
  locale === "nl" ? { none: valueNl(values.none), free: valueNl(values.free), pro: valueNl(values.pro) } : values;

/** The plans with their words in a language. */
export function plansFor(locale: Locale): Plan[] {
  const w = word(locale);
  return PLANS.map((p) => ({ ...p, name: w(p.name), pitch: w(p.pitch), priceNote: w(p.priceNote), features: p.features.map(w) }));
}

/** The name of the column an account's tier belongs to. */
export function planName(tier: string | null | undefined, locale: Locale): string {
  const id = planOf(tier);
  return word(locale)(PLANS.find((p) => p.id === id)!.name);
}

export function metersFor(locale: Locale): Meter[] {
  const w = word(locale);
  const v = (value: string) => (locale === "nl" ? (valueNl(value) as string) : value);
  return METERS.map((m) => ({
    title: w(m.title),
    note: w(m.note),
    rows: {
      none: { ...m.rows.none, value: v(m.rows.none.value) },
      free: { ...m.rows.free, value: v(m.rows.free.value) },
      pro: { ...m.rows.pro, value: v(m.rows.pro.value) },
    },
  }));
}

/** The comparison with its words in a language. */
export function comparisonFor(locale: Locale): ComparisonGroup[] {
  const w = word(locale);
  return COMPARISON.map((group) => ({
    title: w(group.title),
    rows: group.rows.map((row) => ({
      label: w(row.label),
      note: row.note === undefined ? undefined : w(row.note),
      values: valuesFor(locale, row.values),
    })),
  }));
}

/** English words with no Dutch yet. For the test. */
export function untranslated(): string[] {
  const texts = [
    ...PLANS.flatMap((p) => [p.name, p.pitch, p.priceNote, ...p.features]),
    ...METERS.flatMap((m) => [m.title, m.note]),
    ...comparisonGroups({ accessKeys: true }).flatMap((g) => [
      g.title,
      ...g.rows.flatMap((r) => [r.label, ...(r.note ? [r.note] : [])]),
    ]),
  ];
  return texts.filter((text) => text !== "" && !(text in NL));
}
