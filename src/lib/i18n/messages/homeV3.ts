// The redesigned homepage's text. See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  headline: "Send files",
  headlineRest: "only the receiver can open.",
  lead: "They are locked in your browser before they leave. We cannot read them, and the link runs out when you say.",
  facts: ["No account needed", "Deleted when it runs out"],
  newsTag: "New",
  news: (eur: string) => `Pro is now €${eur} a month, forms included`,
  whereFiles: "where the files are",
  whereKey: "the key, stays in the link",

  gridTitle: "Send, receive, ask.",
  gridTitleRest: "All of it locked.",
  pro: "Pro",
  onScreen: "On your screen",
  onServers: "On our servers",
  tiles: {
    locked: { title: "Locked before it leaves", body: "Names and contents are scrambled in your browser. We only ever hold the scrambled version." },
    gone: { title: "Gone when you say", body: "Then the files are deleted." },
    password: { title: "A password on top", body: "Asked before anything opens." },
    survives: { title: "Survives a dropped connection", body: "The upload waits and picks up where it was." },
    twoWay: { title: "Files both ways", body: "Let people with the link add files to your transfer. Everyone who has it sees them." },
    forms: { title: "Forms", body: "Ask questions, get locked answers." },
    open: { title: "Open source", body: "Anyone can read the code." },
    key: { title: "The key stays in the link", body: "It is the part after the #, and browsers never send that part to us." },
    plan: { title: "Receiving is part of a paid plan", body: "Sending stays free.", from: "from", perMonth: "a month", cta: "See the plans" },
  },
  dropped: "Connection dropped. Trying again.",
  sent: "Sent",
  yes: "Yes",
  no: "No",
};

const nl: typeof en = {
  headline: "Verstuur bestanden",
  headlineRest: "die alleen de ontvanger kan openen.",
  lead: "Ze worden in je browser versleuteld voordat ze vertrekken. Wij kunnen ze niet lezen, en de link verloopt wanneer jij dat wilt.",
  facts: ["Geen account nodig", "Verwijderd zodra de link verloopt"],
  newsTag: "Nieuw",
  news: (eur) => `Pro kost nu €${eur} per maand, formulieren inbegrepen`,
  whereFiles: "waar de bestanden staan",
  whereKey: "de sleutel, blijft in de link",

  gridTitle: "Versturen, ontvangen, vragen.",
  gridTitleRest: "Alles versleuteld.",
  pro: "Pro",
  onScreen: "Op jouw scherm",
  onServers: "Op onze servers",
  tiles: {
    locked: { title: "Versleuteld voordat het vertrekt", body: "Namen en inhoud worden in je browser onleesbaar gemaakt. Wij bewaren alleen die onleesbare versie." },
    gone: { title: "Weg wanneer jij dat wilt", body: "Daarna worden de bestanden verwijderd." },
    password: { title: "Een wachtwoord erbovenop", body: "Wordt gevraagd voordat er iets opengaat." },
    survives: { title: "Overleeft een weggevallen verbinding", body: "De upload wacht en gaat verder waar hij was." },
    twoWay: { title: "Bestanden heen en terug", body: "Laat mensen met de link bestanden toevoegen aan je transfer. Iedereen die hem heeft ziet ze." },
    forms: { title: "Formulieren", body: "Stel vragen, krijg versleutelde antwoorden." },
    open: { title: "Open source", body: "Iedereen kan de code lezen." },
    key: { title: "De sleutel blijft in de link", body: "Het is het deel na de #, en dat deel sturen browsers nooit naar ons." },
    plan: { title: "Ontvangen hoort bij een betaald abonnement", body: "Versturen blijft gratis.", from: "vanaf", perMonth: "per maand", cta: "Bekijk de abonnementen" },
  },
  dropped: "Verbinding weggevallen. Nieuwe poging.",
  sent: "Verstuurd",
  yes: "Ja",
  no: "Nee",
};

export const homeV3Messages: Record<Locale, typeof en> = { en, nl };
