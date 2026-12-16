// The redesigned homepage's text. See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  headline: "Send files",
  headlineRest: "only the receiver can open.",
  lead: "They are locked in your browser before they leave. We cannot read them, and the link runs out when you say.",
  facts: ["No account needed", "Hosted in the EU", "Open source"],
  whereFiles: "where the files are",
  whereKey: "the key, never sent to us",

  gridTitle: "Send, receive, ask.",
  gridTitleRest: "All of it locked.",
  pro: "Pro",
  onScreen: "On your screen",
  onServers: "On our servers",
  tiles: {
    locked: { title: "Locked before it leaves", body: "Names and contents are scrambled in your browser. We only ever hold the scrambled version." },
    gone: {
      title: "Gone when you say",
      body: "Pick how long the link lasts. After that the files are deleted from our servers.",
      runsOut: "Runs out in",
      lasts: "Lasts",
      days: ["1 day", "3 days", "7 days"],
    },
    password: { title: "A password on top", body: "Asked before anything opens. Send it another way than the link." },
    large: {
      title: "Large files, without watching them",
      body: "Gigabytes at a time. If the connection drops, the upload waits and picks up where it was.",
      file: "Wedding film.mov",
      of: (done: string, total: string) => `${done} of ${total}`,
    },
    twoWay: { title: "Files both ways", body: "Let people with the link add files to your transfer. Everyone who has it sees them." },
    forms: {
      title: "Forms only you can read",
      body: "Ask clients for answers and files through one link. Sealed in their browser, opened only by you.",
      ask: "You ask",
      answer: "They answer",
      fresh: "2 new",
      questions: ["Company name", "Is the bookkeeping complete?"],
      fileQuestion: "Bank statements",
      fileWord: "file",
      rows: [
        { name: "De Vries Bouw B.V.", meta: "3 files · just now" },
        { name: "Bakkerij Jansen", meta: "1 file · 12 min ago" },
        { name: "Studio Noord", meta: "4 files · yesterday" },
      ],
    },
    eu: {
      title: "Stored in the EU. Nobody watching.",
      body: "Files and accounts are kept in the European Union. No scripts from other companies, no ads, no tracking.",
    },
    check: {
      title: "Check it yourself",
      body: "The code is open source, and one page shows how to verify each claim.",
      claims: ["The key is never sent to us", "Names are scrambled too", "The code is public"],
      link: "How to check",
    },
    plan: { title: "Forms are part of Pro", body: "Sending stays free.", from: "from", perMonth: "a month", cta: "See the plans" },
  },
  // The examples in the tiles: one mix of private and business files.
  demo: {
    files: [
      { name: "Signed agreement.pdf", size: "2.4 MB" },
      { name: "Passport scan.jpg", size: "3.1 MB" },
      { name: "Holiday photos.zip", size: "212 MB" },
    ],
    both: {
      title: "Annual accounts 2026",
      open: "Others can add files",
      mine: [
        { name: "What we still need.pdf", size: "120 KB" },
        { name: "Draft figures.xlsx", size: "62 KB" },
      ],
      added: { name: "Bank statements Q4.pdf", meta: "Added just now by someone with the link" },
    },
  },
  closing: { title: "Nothing to install.", titleRest: "Nothing to sign up for.", button: "Send a file" },
  dropped: "Connection dropped. Trying again.",
  sent: "Sent",
};

const nl: typeof en = {
  headline: "Verstuur bestanden",
  headlineRest: "die alleen de ontvanger kan openen.",
  lead: "Ze worden in je browser versleuteld voordat ze vertrekken. Wij kunnen ze niet lezen, en de link verloopt wanneer jij dat wilt.",
  facts: ["Geen account nodig", "Gehost in de EU", "Open source"],
  whereFiles: "waar de bestanden staan",
  whereKey: "de sleutel, gaat nooit naar ons",

  gridTitle: "Versturen, ontvangen, vragen.",
  gridTitleRest: "Alles versleuteld.",
  pro: "Pro",
  onScreen: "Op jouw scherm",
  onServers: "Op onze servers",
  tiles: {
    locked: { title: "Versleuteld voordat het vertrekt", body: "Namen en inhoud worden in je browser onleesbaar gemaakt. Wij bewaren alleen die onleesbare versie." },
    gone: {
      title: "Weg wanneer jij dat wilt",
      body: "Kies hoe lang de link blijft werken. Daarna worden de bestanden van onze servers verwijderd.",
      runsOut: "Verloopt over",
      lasts: "Blijft staan",
      days: ["1 dag", "3 dagen", "7 dagen"],
    },
    password: { title: "Een wachtwoord erbovenop", body: "Wordt gevraagd voordat er iets opengaat. Stuur het langs een andere weg dan de link." },
    large: {
      title: "Grote bestanden, zonder erbij te blijven",
      body: "Gigabytes tegelijk. Valt de verbinding weg, dan wacht de upload en gaat hij verder waar hij was.",
      file: "Trouwfilm.mov",
      of: (done: string, total: string) => `${done.replace(".", ",")} van ${total.replace(".", ",")}`,
    },
    twoWay: { title: "Bestanden heen en terug", body: "Laat mensen met de link bestanden toevoegen aan je transfer. Iedereen die hem heeft ziet ze." },
    forms: {
      title: "Formulieren die alleen jij kunt lezen",
      body: "Vraag klanten via één link om antwoorden en bestanden. Verzegeld in hun browser, alleen door jou te openen.",
      ask: "Jij vraagt",
      answer: "Zij antwoorden",
      fresh: "2 nieuw",
      questions: ["Bedrijfsnaam", "Is de boekhouding compleet?"],
      fileQuestion: "Bankafschriften",
      fileWord: "bestand",
      rows: [
        { name: "De Vries Bouw B.V.", meta: "3 bestanden · nu" },
        { name: "Bakkerij Jansen", meta: "1 bestand · 12 min" },
        { name: "Studio Noord", meta: "4 bestanden · gisteren" },
      ],
    },
    eu: {
      title: "Opgeslagen in de EU. Niemand kijkt mee.",
      body: "Bestanden en accounts staan in de Europese Unie. Geen scripts van andere bedrijven, geen advertenties, geen tracking.",
    },
    check: {
      title: "Controleer het zelf",
      body: "De code is open source, en één pagina laat zien hoe je elke bewering nagaat.",
      claims: ["De sleutel gaat nooit naar ons", "Ook namen zijn onleesbaar", "De code is openbaar"],
      link: "Zo controleer je het",
    },
    plan: { title: "Formulieren horen bij Pro", body: "Versturen blijft gratis.", from: "vanaf", perMonth: "per maand", cta: "Bekijk de abonnementen" },
  },
  demo: {
    files: [
      { name: "Getekende overeenkomst.pdf", size: "2,4 MB" },
      { name: "Scan paspoort.jpg", size: "3,1 MB" },
      { name: "Vakantiefoto's.zip", size: "212 MB" },
    ],
    both: {
      title: "Jaarrekening 2026",
      open: "Anderen kunnen toevoegen",
      mine: [
        { name: "Wat we nog nodig hebben.pdf", size: "120 kB" },
        { name: "Conceptcijfers.xlsx", size: "62 kB" },
      ],
      added: { name: "Bankafschriften Q4.pdf", meta: "Zojuist toegevoegd door iemand met de link" },
    },
  },
  closing: { title: "Niets te installeren.", titleRest: "Geen account nodig.", button: "Verstuur een bestand" },
  dropped: "Verbinding weggevallen. Nieuwe poging.",
  sent: "Verstuurd",
};

export const homeV3Messages: Record<Locale, typeof en> = { en, nl };
