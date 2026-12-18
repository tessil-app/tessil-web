// The picture at the top of the security page. See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  label: "One transfer, seen from both sides",
  title: "The same transfer, twice",
  body: "Switch sides. What stays readable on ours is all we have: sizes, types, dates and counts.",
  view: "Whose view",
  yours: "Your view",
  ours: "Our view",
  transfer: "Annual accounts 2026",
  files: ["Signed agreement.pdf", "Passport scan.jpg", "Draft figures.xlsx"],
  runsOut: "Runs out in 7 days",
  downloads: "3 downloads",
  cannot: "We cannot see",
  cannotItems: ["What is in the files", "What the files are called", "The transfer's title", "The key that opens them"],
  can: "We can see",
  canItems: ["How many files, and how large", "The type your browser reports", "When it was sent and when it runs out", "How often it was downloaded"],
};

const nl: typeof en = {
  label: "Eén transfer, van beide kanten bekeken",
  title: "Dezelfde transfer, twee keer",
  body: "Wissel van kant. Wat bij ons leesbaar blijft is alles wat we hebben: groottes, soorten, data en aantallen.",
  view: "Wiens blik",
  yours: "Jouw blik",
  ours: "Onze blik",
  transfer: "Jaarrekening 2026",
  files: ["Getekende overeenkomst.pdf", "Scan paspoort.jpg", "Conceptcijfers.xlsx"],
  runsOut: "Verloopt over 7 dagen",
  downloads: "3 downloads",
  cannot: "Wij kunnen niet zien",
  cannotItems: ["Wat er in de bestanden staat", "Hoe de bestanden heten", "De titel van de transfer", "De sleutel die ze opent"],
  can: "Wij kunnen zien",
  canItems: ["Hoeveel bestanden, en hoe groot", "De soort die je browser meldt", "Wanneer het is verstuurd en wanneer het verloopt", "Hoe vaak het is gedownload"],
};

export const securityDemoMessages: Record<Locale, typeof en> = { en, nl };
