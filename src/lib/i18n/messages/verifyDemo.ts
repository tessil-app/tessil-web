// The two live checks at the top of the verify page. See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  label: "Two of the checks, running on this page",
  keyTitle: "The key stays behind",
  keyBody: "A link as Tessil makes it. Your browser just made this key; it is an example and opens nothing.",
  link: "The link you share",
  sent: "What your browser sends when it is opened",
  never: "The part after # is never sent. That is how browsers work, not a promise of ours.",
  again: "Make another key",
  hostsTitle: "What this page talked to",
  hostsBody: "Read just now from your own browser's record of this page, not from us.",
  requests: (n: number) => (n === 1 ? "1 request" : `${n} requests`),
  ours: "Tessil",
  other: "another address",
  onlyOurs: "Only our own addresses. Nothing from any other company.",
  hasOther: "Something here is not ours. A browser extension can cause that; if not, tell us.",
};

const nl: typeof en = {
  label: "Twee van de controles, nu op deze pagina",
  keyTitle: "De sleutel blijft achter",
  keyBody: "Een link zoals Tessil hem maakt. Je browser heeft deze sleutel net gemaakt; het is een voorbeeld en opent niets.",
  link: "De link die je deelt",
  sent: "Wat je browser verstuurt als hij wordt geopend",
  never: "Het deel na # wordt nooit verstuurd. Zo werken browsers, het is geen belofte van ons.",
  again: "Maak een andere sleutel",
  hostsTitle: "Waar deze pagina mee praatte",
  hostsBody: "Zojuist gelezen uit wat je eigen browser over deze pagina bijhoudt, niet van ons.",
  requests: (n: number) => (n === 1 ? "1 verzoek" : `${n} verzoeken`),
  ours: "Tessil",
  other: "een ander adres",
  onlyOurs: "Alleen onze eigen adressen. Niets van een ander bedrijf.",
  hasOther: "Hier staat iets dat niet van ons is. Dat kan een browserextensie zijn; zo niet, laat het ons weten.",
};

export const verifyDemoMessages: Record<Locale, typeof en> = { en, nl };
