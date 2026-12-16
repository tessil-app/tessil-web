// Text of the design page (/design). See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  seoTitle: "Design - Tessil",
  description:
    "How Tessil looks and why: the sheet of paper with eyes, the colours, the type, the pieces every screen is built from, and the rules we keep.",
  title: "How Tessil looks,",
  titleRest: "and why.",
  lead: "One sheet of paper, one blue, and words that say what happens. Everything on this page is the real thing: the same pieces the site is built from, working.",

  sheet: {
    title: "The sheet",
    body: "A transfer or a form lives on one sheet of paper with two eyes, a folded corner and an edge that never stops moving. It is the one place where the mascot is the interface. It shows what is going on through its face, not through effects.",
    pick: "Its mood",
    sample: "Site survey photos.zip",
    moods: {
      idle: { name: "At rest", line: "It blinks, and its eyes follow your pointer." },
      drag: { name: "Holding a file", line: "The eyes widen and the fold opens further." },
      sending: { name: "Sending", line: "It looks where the files are going. The edge moves faster." },
      sent: { name: "Sent", line: "Glad eyes when the link is ready." },
      shut: { name: "Password", line: "Eyes closed while a password is asked." },
      trouble: { name: "Trouble", line: "Something went wrong, and the sheet says what." },
      gone: { name: "Gone", line: "A link that has run out. The whole sheet fades." },
    },
    foldTitle: "The folded corner",
    fold: "Light falls from the crease to the tip, and the flap casts a soft shadow on the sheet. It lifts when you point at the sheet. Its blue is the blue of the lifted piece in the logo, which is what ties the two together.",
  },

  colour: {
    title: "Colour",
    body: "A warm paper, a near-black ink and one blue. Blue marks the one main action, focus and progress, and nothing else. Green, amber and red only ever say that something works, is due soon or went wrong.",
    copy: "Copy",
    copied: "Copied",
    light: "In the light",
    dark: "In the dark",
    names: {
      paper: { name: "Paper", role: "The page" },
      panel: { name: "Panel", role: "Sheets, fields, lists" },
      ink: { name: "Ink", role: "Text" },
      ink2: { name: "Ink 2", role: "Secondary text" },
      blue: { name: "Blue", role: "The one main action" },
      green: { name: "Green", role: "Works, sent" },
      amber: { name: "Amber", role: "Soon" },
      red: { name: "Red", role: "Wrong" },
    },
    darkNote: "Blue is the same value in the dark. A lighter blue reads as purple there.",
  },

  type: {
    title: "Type",
    body: "Switzer, one variable font, served from our own server. Titles are a little heavier than regular and set tight. Numbers line up in columns, so a figure that changes does not make the line jump.",
    sample: "Send files only the receiver can open.",
    rows: [
      { name: "Headline", spec: "64 px, weight 520, tight" },
      { name: "Title", spec: "26 px, weight 520" },
      { name: "Body", spec: "14 to 16 px, weight 400" },
      { name: "Label", spec: "12.5 px, weight 520" },
    ],
    numbers: "Numbers",
  },

  pieces: {
    title: "The pieces",
    body: "Every screen is put together from the same small set. A control is either filled or outlined with one hairline, and a state change swaps a colour or a word. Try them.",
    buttons: "Buttons",
    buttonsNote: "Seven kinds, one shape. A screen has one blue button at most.",
    kinds: { primary: "Get a link", strong: "Create account", secondary: "Copy link", soft: "Back", plain: "Rename", careful: "Delete transfer", final: "Delete" },
    working: "Locking",
    inputs: "Fields and choices",
    inputsNote: "The label sits above and is never replaced by a hint inside the field.",
    fieldLabel: "Name",
    fieldHint: "Only you and the receiver see it.",
    fieldValue: "Annual accounts 2026",
    switchLabel: "Email me when files are added",
    tick: "I saved the recovery words",
    lasts: "Lasts",
    lastsOptions: ["1 day", "3 days", "7 days"],
    status: "Status and notices",
    statusNote: "A square and a word. The word carries the meaning, so it works without colour.",
    statuses: { ok: "Sent", warn: "Runs out tomorrow", bad: "Stopped", fresh: "2 new", off: "Run out" },
    noticeTitle: "Connection dropped.",
    notice: "Sending continues as soon as it is back.",
    progress: "Progress",
    progressNote: "The rule under a file is its progress line. It never moves backwards.",
    files: [
      { name: "Signed agreement.pdf", size: "2.4 MB" },
      { name: "Site survey photos.zip", size: "212 MB" },
    ],
    sentWord: "Sent",
  },

  rules: {
    title: "Rules we keep",
    items: [
      { name: "Flat controls, depth in pictures", body: "Buttons and fields have no glow and no shadow. Sheets and cards that lie on the page may cast one." },
      { name: "One hairline, one blue", body: "If two things on a screen are blue, one of them is wrong." },
      { name: "Say it", body: "A state is a word as well as a colour. A problem says what went wrong and what happens next." },
      { name: "Honest numbers", body: "Rounded, lined up, and never moving backwards. Time left is worded: about 20 seconds." },
      { name: "Motion with a reason", body: "100 to 250 ms, only where something changes place or state, and all of it off when you ask for less motion." },
      { name: "The ghost appears where something happens", body: "Never as a pattern or a background, and never more than one on a screen." },
    ],
  },

  words: {
    title: "Words",
    body: "Plain verbs, sentence case, no filler. A button says what happens when you press it and keeps that name through the flow.",
    us: "We write",
    not: "Not",
    pairs: [
      { us: "Get a link", not: "Submit" },
      { us: "Connection dropped. Trying again in 3 s.", not: "Error 503" },
      { us: "Delete transfer", not: "OK" },
      { us: "About 20 seconds left", not: "00:00:19.4" },
    ],
  },

  source: "The components are in the open, like the rest of the code.",
  sourceLink: "Read them on GitHub",
};

const nl: typeof en = {
  seoTitle: "Ontwerp - Tessil",
  description:
    "Hoe Tessil eruitziet en waarom: het vel papier met ogen, de kleuren, het lettertype, de onderdelen waaruit elk scherm is opgebouwd, en de regels waar we ons aan houden.",
  title: "Hoe Tessil eruitziet,",
  titleRest: "en waarom.",
  lead: "Eén vel papier, één blauw, en woorden die zeggen wat er gebeurt. Alles op deze pagina is echt: dezelfde onderdelen waaruit de site is opgebouwd, werkend.",

  sheet: {
    title: "Het vel",
    body: "Een transfer of een formulier staat op één vel papier met twee ogen, een omgevouwen hoek en een rand die nooit stilstaat. Het is de enige plek waar de mascotte zelf de interface is. Het laat aan zijn gezicht zien wat er gebeurt, niet met effecten.",
    pick: "Zijn stemming",
    sample: "Foto's bouwplaats.zip",
    moods: {
      idle: { name: "In rust", line: "Het knippert, en zijn ogen volgen je aanwijzer." },
      drag: { name: "Bestand erboven", line: "De ogen worden groter en de vouw gaat verder open." },
      sending: { name: "Versturen", line: "Het kijkt waar de bestanden heen gaan. De rand beweegt sneller." },
      sent: { name: "Verstuurd", line: "Blije ogen zodra de link klaar is." },
      shut: { name: "Wachtwoord", line: "Ogen dicht terwijl om een wachtwoord wordt gevraagd." },
      trouble: { name: "Probleem", line: "Er ging iets mis, en het vel zegt wat." },
      gone: { name: "Verlopen", line: "Een link die is verlopen. Het hele vel vervaagt." },
    },
    foldTitle: "De omgevouwen hoek",
    fold: "Het licht valt van de vouw naar de punt, en de flap werpt een zachte schaduw op het vel. Hij komt omhoog als je het vel aanwijst. Het blauw is het blauw van het opgetilde stukje in het logo, en dat verbindt de twee.",
  },

  colour: {
    title: "Kleur",
    body: "Warm papier, bijna zwarte inkt en één blauw. Blauw markeert de ene hoofdactie, focus en voortgang, en verder niets. Groen, oranje en rood zeggen alleen dat iets werkt, bijna afloopt of misging.",
    copy: "Kopiëren",
    copied: "Gekopieerd",
    light: "In het licht",
    dark: "In het donker",
    names: {
      paper: { name: "Papier", role: "De pagina" },
      panel: { name: "Paneel", role: "Vellen, velden, lijsten" },
      ink: { name: "Inkt", role: "Tekst" },
      ink2: { name: "Inkt 2", role: "Bijtekst" },
      blue: { name: "Blauw", role: "De ene hoofdactie" },
      green: { name: "Groen", role: "Werkt, verstuurd" },
      amber: { name: "Oranje", role: "Bijna" },
      red: { name: "Rood", role: "Mis" },
    },
    darkNote: "Blauw heeft in het donker dezelfde waarde. Een lichter blauw oogt daar paars.",
  },

  type: {
    title: "Letter",
    body: "Switzer, één variabel lettertype, vanaf onze eigen server. Titels zijn iets zwaarder dan normaal en strak gezet. Cijfers staan in kolommen, zodat een getal dat verandert de regel niet laat verspringen.",
    sample: "Verstuur bestanden die alleen de ontvanger kan openen.",
    rows: [
      { name: "Kop", spec: "64 px, gewicht 520, strak" },
      { name: "Titel", spec: "26 px, gewicht 520" },
      { name: "Tekst", spec: "14 tot 16 px, gewicht 400" },
      { name: "Label", spec: "12,5 px, gewicht 520" },
    ],
    numbers: "Cijfers",
  },

  pieces: {
    title: "De onderdelen",
    body: "Elk scherm is opgebouwd uit dezelfde kleine set. Een bedieningselement is gevuld of heeft één haarlijn, en een andere toestand wisselt een kleur of een woord. Probeer ze.",
    buttons: "Knoppen",
    buttonsNote: "Zeven soorten, één vorm. Een scherm heeft hooguit één blauwe knop.",
    kinds: { primary: "Maak een link", strong: "Account aanmaken", secondary: "Link kopiëren", soft: "Terug", plain: "Hernoemen", careful: "Transfer verwijderen", final: "Verwijderen" },
    working: "Versleutelen",
    inputs: "Velden en keuzes",
    inputsNote: "Het label staat erboven en wordt nooit vervangen door een hint in het veld.",
    fieldLabel: "Naam",
    fieldHint: "Alleen jij en de ontvanger zien hem.",
    fieldValue: "Jaarrekening 2026",
    switchLabel: "Mail me als er bestanden bijkomen",
    tick: "Ik heb de herstelwoorden bewaard",
    lasts: "Blijft staan",
    lastsOptions: ["1 dag", "3 dagen", "7 dagen"],
    status: "Status en meldingen",
    statusNote: "Een vierkantje en een woord. Het woord draagt de betekenis, dus het werkt ook zonder kleur.",
    statuses: { ok: "Verstuurd", warn: "Verloopt morgen", bad: "Gestopt", fresh: "2 nieuw", off: "Verlopen" },
    noticeTitle: "Verbinding weggevallen.",
    notice: "Het versturen gaat verder zodra hij terug is.",
    progress: "Voortgang",
    progressNote: "De lijn onder een bestand is zijn voortgang. Die gaat nooit achteruit.",
    files: [
      { name: "Getekende overeenkomst.pdf", size: "2,4 MB" },
      { name: "Foto's bouwplaats.zip", size: "212 MB" },
    ],
    sentWord: "Verstuurd",
  },

  rules: {
    title: "Regels waar we ons aan houden",
    items: [
      { name: "Vlakke bediening, diepte in beelden", body: "Knoppen en velden hebben geen gloed en geen schaduw. Vellen en kaarten die op de pagina liggen mogen er een werpen." },
      { name: "Eén haarlijn, één blauw", body: "Als er twee dingen op een scherm blauw zijn, is er één fout." },
      { name: "Zeg het", body: "Een toestand is een woord en een kleur. Een probleem zegt wat er misging en wat er nu gebeurt." },
      { name: "Eerlijke cijfers", body: "Afgerond, uitgelijnd, en nooit achteruit. Resterende tijd staat in woorden: ongeveer 20 seconden." },
      { name: "Beweging met een reden", body: "100 tot 250 ms, alleen waar iets van plek of toestand verandert, en alles uit als je om minder beweging vraagt." },
      { name: "Het spook verschijnt waar iets gebeurt", body: "Nooit als patroon of achtergrond, en nooit meer dan één op een scherm." },
    ],
  },

  words: {
    title: "Woorden",
    body: "Gewone werkwoorden, alleen een hoofdletter aan het begin, geen opvulling. Een knop zegt wat er gebeurt als je erop drukt en houdt die naam de hele weg.",
    us: "Wij schrijven",
    not: "Niet",
    pairs: [
      { us: "Maak een link", not: "Verzenden" },
      { us: "Verbinding weggevallen. Nieuwe poging over 3 s.", not: "Fout 503" },
      { us: "Transfer verwijderen", not: "OK" },
      { us: "Nog ongeveer 20 seconden", not: "00:00:19,4" },
    ],
  },

  source: "De onderdelen zijn openbaar, net als de rest van de code.",
  sourceLink: "Lees ze op GitHub",
};

export const designMessages: Record<Locale, typeof en> = { en, nl };
