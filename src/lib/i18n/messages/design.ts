// Text of the design page (/design). See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  seoTitle: "Design - Tessil",
  description:
    "How Tessil looks and why: a sheet of paper with eyes, one blue, one typeface and words that say what happens.",
  kicker: "Design language, version 3",
  title: "Paper, ink",
  titleRest: "and one blue.",
  lead: "Tessil is a sheet of paper that looks back at you. This is what it is made of.",
  poke: "Click the eyes",
  copied: "Copied",

  blue: { name: "Blue", line: "For the one thing a screen is for. If two things are blue, one of them is wrong.", copy: "Copy #1b4dff" },
  colour: {
    name: "Colour",
    line: "In the amounts we use it.",
    names: { paper: "Paper", panel: "Panel", ink: "Ink", blue: "Blue", green: "Works", amber: "Soon", red: "Wrong" },
  },
  type: {
    name: "Type",
    line: "Switzer, one variable font, served from our own server. Move across it.",
    sample: "Only the receiver can open it.",
  },
  faces: {
    name: "Faces",
    line: "The sheet says what is going on with its face, not with effects.",
    moods: { idle: "At rest", drag: "Holding a file", sending: "Sending", sent: "Sent", shut: "Password", trouble: "Trouble", gone: "Gone" },
  },
  edge: { name: "The edge", line: "Cut by hand, and it never stops moving." },
  one: { name: "One main action", line: "Everything else on the screen steps back.", button: "Get a link" },
  words: {
    name: "Words",
    line: "A button says what happens when you press it.",
    pairs: [
      { not: "Submit", us: "Get a link" },
      { not: "Error 503", us: "Connection dropped. Trying again in 3 s." },
      { not: "00:00:19.4", us: "About 20 seconds left" },
    ],
  },
  mark: {
    name: "The mark",
    line: "Four tiles cut by hand. One has lifted out of the grid, and its blue comes back as the folded corner of every sheet.",
  },
  source: "All of it is in the open, like the rest of the code.",
  sourceLink: "Read the components on GitHub",
};

const nl: typeof en = {
  seoTitle: "Ontwerp - Tessil",
  description:
    "Hoe Tessil eruitziet en waarom: een vel papier met ogen, één blauw, één lettertype en woorden die zeggen wat er gebeurt.",
  kicker: "Ontwerptaal, versie 3",
  title: "Papier, inkt",
  titleRest: "en één blauw.",
  lead: "Tessil is een vel papier dat terugkijkt. Hier is het van gemaakt.",
  poke: "Klik op de ogen",
  copied: "Gekopieerd",

  blue: { name: "Blauw", line: "Voor het ene waar een scherm voor is. Als er twee dingen blauw zijn, is er één fout.", copy: "Kopieer #1b4dff" },
  colour: {
    name: "Kleur",
    line: "In de hoeveelheden waarin we het gebruiken.",
    names: { paper: "Papier", panel: "Paneel", ink: "Inkt", blue: "Blauw", green: "Werkt", amber: "Bijna", red: "Mis" },
  },
  type: {
    name: "Letter",
    line: "Switzer, één variabel lettertype, vanaf onze eigen server. Beweeg eroverheen.",
    sample: "Alleen de ontvanger kan het openen.",
  },
  faces: {
    name: "Gezichten",
    line: "Het vel laat aan zijn gezicht zien wat er gebeurt, niet met effecten.",
    moods: { idle: "In rust", drag: "Bestand erboven", sending: "Versturen", sent: "Verstuurd", shut: "Wachtwoord", trouble: "Probleem", gone: "Verlopen" },
  },
  edge: { name: "De rand", line: "Met de hand gesneden, en hij staat nooit stil." },
  one: { name: "Eén hoofdactie", line: "Al het andere op het scherm doet een stap terug.", button: "Maak een link" },
  words: {
    name: "Woorden",
    line: "Een knop zegt wat er gebeurt als je erop drukt.",
    pairs: [
      { not: "Verzenden", us: "Maak een link" },
      { not: "Fout 503", us: "Verbinding weggevallen. Nieuwe poging over 3 s." },
      { not: "00:00:19,4", us: "Nog ongeveer 20 seconden" },
    ],
  },
  mark: {
    name: "Het merk",
    line: "Vier met de hand gesneden tegels. Eén is uit het raster omhooggekomen, en zijn blauw komt terug als de omgevouwen hoek van elk vel.",
  },
  source: "Alles is openbaar, net als de rest van de code.",
  sourceLink: "Lees de onderdelen op GitHub",
};

export const designMessages: Record<Locale, typeof en> = { en, nl };
