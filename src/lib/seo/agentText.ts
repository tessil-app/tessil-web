// Plain-text versions of what the site says, for AI agents and answer
// engines: /llms.txt (an index), /llms-full.txt (everything in one file) and
// a Markdown copy of every comparison. Built from the same data as the pages,
// so they cannot drift from them.

import type { Choose } from "$lib/compare/choose";
import { CHOOSE } from "$lib/compare/choose";
import { LAST_VERIFIED, LAST_VERIFIED_ISO, comparisons, type Cell, type Comparison } from "$lib/compare/comparisons";
import { LAST_VERIFIED_NL, comparisonsNl } from "$lib/compare/comparisons.nl";
import { RECEIVING_VERIFIED_ISO } from "$lib/compare/receiving";
import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
import { euro, PLANS } from "$lib/config/plans";
import { SITE_URL } from "$lib/config/site";
import type { Locale } from "$lib/i18n/locale";
import { ROUNDUP_SLUG, ROUNDUP_SLUG_NL, roundupMarkdown, roundupText } from "$lib/compare/roundup";

const url = (path: string) => `${SITE_URL}${path}`;

/** Where a comparison's Markdown copy lives. */
export function comparisonMarkdownPath(slug: string): string {
  return `/compare/${slug}.md`;
}

function cell(v: Cell, locale: Locale): string {
  if (typeof v === "boolean") return v ? (locale === "nl" ? "Ja" : "Yes") : locale === "nl" ? "Nee" : "No";
  return v.replace(/\|/g, "/");
}

const WORDS = {
  en: {
    feature: "Feature",
    verified: (who: string, date: string) =>
      `Details about ${who} were last checked in ${date}, from its own pages. Check its site for anything that may have changed.`,
    choose: (who: string) => `Choose ${who} if`,
    chooseTessil: "Choose Tessil if",
    verdict: "The honest verdict",
    faq: "Frequently asked questions",
    page: "Web page",
    checked: "Last verified",
  },
  nl: {
    feature: "Kenmerk",
    verified: (who: string, date: string) =>
      `Gegevens over ${who} zijn voor het laatst gecontroleerd in ${date}, op de eigen pagina's. Kijk op de site voor wat er sindsdien veranderd kan zijn.`,
    choose: (who: string) => `Kies ${who} als`,
    chooseTessil: "Kies Tessil als",
    verdict: "Het eerlijke oordeel",
    faq: "Veelgestelde vragen",
    page: "Webpagina",
    checked: "Laatst gecontroleerd",
  },
};

/** One comparison as Markdown, in the language of its data. */
export function comparisonMarkdown(
  c: Comparison,
  opts: { locale: Locale; pagePath: string; enSlug: string; verified: string; depth?: number },
): string {
  const w = WORDS[opts.locale];
  // Heading levels, one deeper when nested in llms-full.txt.
  const h = (n: number) => "#".repeat(n + (opts.depth ?? 0));
  const choose: Choose | undefined = CHOOSE[opts.enSlug]?.[opts.locale];
  const iso = c.verifiedIso ?? (c.kind && c.kind !== "send" ? RECEIVING_VERIFIED_ISO : LAST_VERIFIED_ISO);
  return [
    `${h(1)} ${c.heading}`,
    "",
    `> ${c.summary}`,
    "",
    `${w.page}: ${url(opts.pagePath)}  `,
    `${w.checked}: ${iso}`,
    "",
    ...c.intro.flatMap((p) => [p, ""]),
    `| ${w.feature} | Tessil | ${c.competitor} |`,
    "| --- | --- | --- |",
    ...c.rows.map((r) => `| ${r.label} | ${cell(r.tessil, opts.locale)} | ${cell(r.competitor, opts.locale)} |`),
    "",
    w.verified(c.competitor, opts.verified),
    "",
    ...(choose
      ? [
          `${h(2)} ${w.choose(c.competitor)}`,
          "",
          ...choose.them.map((x) => `- ${x}`),
          "",
          `${h(2)} ${w.chooseTessil}`,
          "",
          ...choose.tessil.map((x) => `- ${x}`),
          "",
        ]
      : []),
    `${h(2)} ${w.verdict}`,
    "",
    ...c.verdict.flatMap((p) => [p, ""]),
    `${h(2)} ${w.faq}`,
    "",
    ...c.faq.flatMap((f) => [`${h(3)} ${f.q}`, "", f.a, ""]),
  ].join("\n");
}

/** Every comparison the build shows, in both languages, with its addresses. */
export function allComparisonDocs() {
  const en = comparisons.map((c) => ({
    slug: c.slug,
    locale: "en" as const,
    comparison: c,
    pagePath: `/compare/${c.slug}`,
    enSlug: c.slug,
    verified: c.verified ?? LAST_VERIFIED,
  }));
  const nl = comparisonsNl.map((c) => ({
    slug: c.slug,
    locale: "nl" as const,
    comparison: c,
    pagePath: `/nl/vergelijken/${c.slug}`,
    enSlug: c.enSlug,
    verified: c.verified ?? LAST_VERIFIED_NL,
  }));
  return [...en, ...nl];
}

function planLines(): string[] {
  return PLANS.map((p) => {
    const price = p.price ? `€${euro(p.price.monthly)} a month or €${euro(p.price.annual)} a year` : "free";
    return `- **${p.name}** (${price}): ${p.features.join("; ")}.`;
  });
}

const ABOUT = [
  "Tessil is end-to-end encrypted file transfer, built and hosted in the EU. Files are encrypted in the sender's browser before upload; the key for a transfer lives in the link's fragment (the part after #), which browsers never send to a server. Tessil stores only ciphertext it cannot read.",
  "",
  "Key facts:",
  "",
  "- Sending is free, with or without an account. Without an account a link lasts up to 3 days; with a free account up to 7.",
  "- Receiving does not need the paid plan: with a free account the sender can let people with the link add files to a transfer. Forms, which ask questions, are part of Pro.",
  "- Encryption: AES-256-GCM in 1 MiB chunks, in the browser. An optional password wraps the key in the link.",
  "- The server never sees file contents, file names, transfer titles, form names, questions or answers.",
  "- Hosting: Hetzner in Germany (application), Scaleway in the Netherlands (database), encrypted files on Cloudflare R2 restricted to the EU jurisdiction, email via Scaleway (France). Cloudflare is a US company and also runs the CDN; it only ever holds ciphertext and never the key.",
  "- No analytics, no ads, no third-party scripts on pages that carry a key. One functional cookie when signed in.",
  "- Open source under AGPL-3.0: https://github.com/tessil-app",
  "- Built in the Netherlands. The site is in English and Dutch.",
  ...(PORTALS_ANNOUNCED
    ? [
        "- Two-way transfers (any account): the sender can let people with the link add files to a transfer. Added files use the transfer's own key, so everyone with the link can open them.",
      ]
    : []),
  ...(FORMS_ANNOUNCED
    ? [
        "- Forms (Pro): questions people answer through a link; questions and answers are encrypted end to end, including file answers. Summary and CSV export are made in the owner's browser.",
      ]
    : []),
  "- A command-line tool and MCP server (`npx tessil`) send and fetch files without a browser; it never gives an AI assistant the link.",
  "",
  "What Tessil does not do: general file storage, editing or previewing files, organisations or seats. Limits: up to 1 GB per transfer on Free, 5 GB per file on Pro; uploads must finish within 4 hours.",
];

const RAW = "https://raw.githubusercontent.com/tessil-app";

/** The files to read to check the claims, as plain text so a program can fetch them. */
const SOURCE = [
  "## Source",
  "",
  "The code is public under AGPL-3.0. These are the files that do the encryption, as plain text:",
  "",
  `- [encrypt.ts](${RAW}/tessil-web/main/src/lib/crypto/encrypt.ts) and [decrypt.ts](${RAW}/tessil-web/main/src/lib/crypto/decrypt.ts): keys, file names and titles`,
  `- [streaming.ts](${RAW}/tessil-web/main/src/lib/crypto/streaming.ts): the chunked file format (TSL1), described at the top of the file: 1 MiB chunks, a counter nonce per chunk, and each chunk's position and whether it is the last bound into its tag, so reordering and truncation fail`,
  `- [transferPassword.ts](${RAW}/tessil-web/main/src/lib/crypto/transferPassword.ts): the optional password (Argon2id, then one key for the server's check and one that wraps the file key)`,
  `- [seal.ts](${RAW}/tessil-web/main/src/lib/crypto/seal.ts): sealing a form's answers and their files to the form's public key (HPKE)`,
  `- [vectors.json](${RAW}/tessil-web/main/src/lib/crypto/vectors.json) and [vectors.test.ts](${RAW}/tessil-web/main/src/lib/crypto/vectors.test.ts): fixed inputs with the output they must give, so the format cannot change unnoticed`,
  `- [The command-line tool's README](${RAW}/tessil-cli/main/README.md), section "Same code as the website": its encryption code is a copy of the files above, checked against the same vectors`,
  "",
  "Not provable from the source: that the live site serves this code. The page is sent on every visit, and nothing yet proves it matches the repository. The command-line tool is installed once and avoids that. No outside party has audited the cryptography.",
];

const PAGES: { title: string; path: string; about: string }[] = [
  { title: "Send a file", path: "/", about: "the homepage, which is also the sending tool" },
  { title: "Security", path: "/security", about: "how the encryption works and what the server can see" },
  { title: "Verify it yourself", path: "/verify", about: "how to check the claims in the browser and the source" },
  { title: "What we store", path: "/what-we-store", about: "every piece of data an account or transfer leaves on the server" },
  { title: "Pricing", path: "/pricing", about: "plans, limits and cancelling" },
  ...(FORMS_ANNOUNCED ? [{ title: "Forms", path: "/forms", about: "end-to-end encrypted forms" }] : []),
  { title: "Command-line tool", path: "/cli", about: "the CLI and MCP server" },
  { title: "Privacy policy", path: "/privacy", about: "" },
  { title: "Terms", path: "/terms", about: "" },
  ...(FORMS_ANNOUNCED ? [{ title: "Data processing agreement", path: "/dpa", about: "for people who collect personal data through forms" }] : []),
];

export function llmsTxt(): string {
  const docs = allComparisonDocs();
  return [
    "# Tessil",
    "",
    "> End-to-end encrypted file transfer, hosted in the EU. Send files, let people add files to a transfer, and collect answers with forms, all encrypted in the browser so the service cannot read them. Open source (AGPL-3.0), free to send.",
    "",
    ...ABOUT,
    "",
    "## Pages",
    "",
    ...PAGES.map((p) => `- [${p.title}](${url(p.path)})${p.about ? `: ${p.about}` : ""}`),
    "",
    "## Plans",
    "",
    ...planLines(),
    "",
    ...SOURCE,
    "",
    "## Comparisons",
    "",
    "Each comparison has a Markdown copy with the same content as the page.",
    "",
    `- [${roundupText.en.heading}](${url(comparisonMarkdownPath(ROUNDUP_SLUG))}): ${roundupText.en.indexCard}`,
    ...docs
      .filter((d) => d.locale === "en")
      .map((d) => `- [${d.comparison.heading}](${url(comparisonMarkdownPath(d.slug))}): ${d.comparison.summary}`),
    "",
    "## In Dutch",
    "",
    `- [Tessil in het Nederlands](${url("/nl")})`,
    `- [${roundupText.nl.heading}](${url(comparisonMarkdownPath(ROUNDUP_SLUG_NL))}): ${roundupText.nl.indexCard}`,
    ...docs
      .filter((d) => d.locale === "nl")
      .map((d) => `- [${d.comparison.heading}](${url(comparisonMarkdownPath(d.slug))}): ${d.comparison.summary}`),
    "",
    "## Optional",
    "",
    `- [Everything above, with every comparison in full](${url("/llms-full.txt")})`,
    "",
  ].join("\n");
}

export function llmsFullTxt(): string {
  return [
    "# Tessil",
    "",
    ...ABOUT,
    "",
    "## Plans",
    "",
    ...planLines(),
    "",
    ...SOURCE,
    "",
    "---",
    "",
    roundupMarkdown("en", SITE_URL, 1),
    "",
    ...allComparisonDocs().flatMap((d) => [
      "---",
      "",
      comparisonMarkdown(d.comparison, { ...d, depth: 1 }),
      "",
    ]),
  ].join("\n");
}
