// The pricing page's text. The plan names, features and table rows live in
// $lib/config/plans. See README.md in this folder.

import type { Locale } from "../locale";

const en = {
  title: "Pricing: free encrypted sending, Pro for €9 - Tessil",
  description:
    "Sending files is free and encrypted, with or without an account. Pro adds forms, transfers others can add files to, and far more room. You never pay for privacy.",
  heading: "Free to send.",
  headingRest: "Pro to receive.",
  intro: "Start without an account. Make one for more room. Go Pro when people need to send things to you.",
  period: "Pay",
  monthly: "Monthly",
  yearly: "Yearly",
  twoFree: "2 months free",
  perMonth: "a month",
  noteYearly: (year: number, full: number) => `Pro for €${year} a year instead of €${full}.`,
  noteMonthly: (year: number) => `Yearly is €${year}, two months free.`,
  billedYearly: (year: number) => `Billed €${year} a year`,
  youSave: (saved: number) => `You save €${saved}`,
  billedMonthly: "Billed monthly. Pay yearly and get 2 months free.",
  tax: "Prices include tax where it applies.",

  sendFiles: "Send files",
  createAccount: "Create a free account",
  openTransfers: "Open your transfers",
  getPro: "Get Pro",
  getProYear: "Get Pro for a year",
  wait: "One moment…",
  yours: "Your plan",
  manage: "Manage your plan",
  granted: "Given to your account. Nothing is billed.",
  more: "Need more than Pro holds?",
  talk: "Talk to us.",

  notYet: "Pro can't be bought yet. It will be soon.",
  checkoutFailed: "Couldn't start the checkout.",
  portalFailed: "Couldn't open your plan settings.",
  tryAgain: "Try again in a moment.",
  keptFormTitle: "Your form is kept in this browser.",
  keptForm: "Once you are on Pro, open Receive and choose New form: it will be waiting there.",

  scale: "The difference,",
  scaleRest: "drawn to scale.",
  detail: "Every detail,",
  detailRest: "side by side.",
  same: "The same",
  sameRest: "for everyone.",
  sameItems: [
    { title: "Locked in your browser", body: "Files, names, notes and answers are locked before they leave your device." },
    { title: "We cannot open them", body: "The key stays in the link or with you. It never reaches our servers." },
    { title: "Open source, no trackers", body: "The code is public under AGPL-3.0, and there are no ads or analytics companies." },
  ],
  questions: "Questions",
  questionsRest: "people ask.",

  table: {
    caption: "What each way of using Tessil includes",
    yes: "Yes",
    no: "No",
  },

  account: {
    q: "What is the difference between no account and a free account?",
    a: "Without an account you can send up to 500 MB and the link lasts up to 3 days. A free account only asks for your email. It doubles the size, lets links last a week, and keeps a list of what you sent so you can copy a link again or delete a transfer. It stores your email address, when you signed in, and the size and dates of what you send. Never your files, their names or the key that opens them.",
    link: "Everything an account stores",
  },
  cancel: {
    q: "Can I stop Pro at any time?",
    a: "Yes, from your account settings, in under a minute. You keep Pro until the end of the period you paid for and it does not renew. Nobody asks you why.",
  },
  refund: {
    q: "Can I get my money back?",
    a: (email: string) =>
      `Within 14 days of your first payment, yes, in full: write to ${email}. After that a period that has started is not refunded, except where the law gives you that right.`,
  },
  ends: {
    q: "What happens to my forms when Pro ends?",
    a: "They stop accepting answers, and your transfers stop accepting added files. What they already hold stays available to you until it expires. Sending works as before, with the free limits.",
  },
  payee: {
    q: "Who am I paying?",
    a: "Polar, our payment provider, is the seller on your invoice and handles tax. We never see your card details.",
  },
  senders: {
    q: "Do the people I send to need an account?",
    a: "No. Anyone with the link can download, fill in a form or add files, without signing up. Someone you share a form with needs an account, and a free one is enough.",
  },
  expiry: {
    q: "What happens to my files when a link runs out?",
    a: "They are deleted from our storage. We keep no copy, and because we never had the key we could not have read them anyway.",
  },
  fullWording: "The full wording is in the",
  terms: "terms",
};

const nl: typeof en = {
  title: "Prijzen: gratis versleuteld versturen, Pro voor €9 - Tessil",
  description:
    "Bestanden versturen is gratis en versleuteld, met of zonder account. Pro voegt formulieren toe, transfers waar anderen bestanden aan kunnen toevoegen, en veel meer ruimte. Voor privacy betaal je nooit.",
  heading: "Gratis versturen.",
  headingRest: "Pro om te ontvangen.",
  intro: "Begin zonder account. Maak er een voor meer ruimte. Kies Pro als mensen jou dingen moeten sturen.",
  period: "Betaal",
  monthly: "Maandelijks",
  yearly: "Jaarlijks",
  twoFree: "2 maanden gratis",
  perMonth: "per maand",
  noteYearly: (year: number, full: number) => `Pro voor €${year} per jaar in plaats van €${full}.`,
  noteMonthly: (year: number) => `Jaarlijks is €${year}, twee maanden gratis.`,
  billedYearly: (year: number) => `€${year} per jaar gefactureerd`,
  youSave: (saved: number) => `Je bespaart €${saved}`,
  billedMonthly: "Per maand gefactureerd. Betaal per jaar en krijg 2 maanden gratis.",
  tax: "Prijzen zijn inclusief btw waar die geldt.",

  sendFiles: "Verstuur bestanden",
  createAccount: "Maak een gratis account",
  openTransfers: "Open je transfers",
  getPro: "Kies Pro",
  getProYear: "Kies Pro voor een jaar",
  wait: "Een moment…",
  yours: "Jouw abonnement",
  manage: "Beheer je abonnement",
  granted: "Aan je account gegeven. Er wordt niets in rekening gebracht.",
  more: "Meer nodig dan Pro biedt?",
  talk: "Neem contact op.",

  notYet: "Pro is nog niet te koop. Dat komt binnenkort.",
  checkoutFailed: "De betaling kon niet starten.",
  portalFailed: "Je abonnementsinstellingen konden niet worden geopend.",
  tryAgain: "Probeer het zo nog eens.",
  keptFormTitle: "Je formulier wordt in deze browser bewaard.",
  keptForm: "Zodra je Pro hebt, open je Ontvangen en kies je Nieuw formulier: het staat daar klaar.",

  scale: "Het verschil,",
  scaleRest: "op schaal getekend.",
  detail: "Elk detail,",
  detailRest: "naast elkaar.",
  same: "Hetzelfde",
  sameRest: "voor iedereen.",
  sameItems: [
    { title: "Op slot in je browser", body: "Bestanden, namen, notities en antwoorden gaan op slot voordat ze je apparaat verlaten." },
    { title: "Wij kunnen ze niet openen", body: "De sleutel blijft in de link of bij jou. Hij bereikt onze servers nooit." },
    { title: "Open source, geen trackers", body: "De code is openbaar onder AGPL-3.0, en er zijn geen advertenties of analysebedrijven." },
  ],
  questions: "Vragen",
  questionsRest: "die mensen stellen.",

  table: {
    caption: "Wat elke manier om Tessil te gebruiken bevat",
    yes: "Ja",
    no: "Nee",
  },

  account: {
    q: "Wat is het verschil tussen geen account en een gratis account?",
    a: "Zonder account kun je tot 500 MB versturen en blijft de link tot 3 dagen geldig. Een gratis account vraagt alleen je e-mailadres. Het verdubbelt de grootte, laat links een week geldig blijven, en houdt een lijst bij van wat je verstuurde, zodat je een link opnieuw kunt kopiëren of een transfer kunt verwijderen. Het bewaart je e-mailadres, wanneer je inlogde, en de grootte en data van wat je verstuurt. Nooit je bestanden, hun namen of de sleutel die ze opent.",
    link: "Alles wat een account bewaart",
  },
  cancel: {
    q: "Kan ik Pro op elk moment stoppen?",
    a: "Ja, vanuit je accountinstellingen, in minder dan een minuut. Je houdt Pro tot het eind van de periode die je betaalde en het wordt niet verlengd. Niemand vraagt waarom.",
  },
  refund: {
    q: "Kan ik mijn geld terugkrijgen?",
    a: (email: string) =>
      `Binnen 14 dagen na je eerste betaling, ja, volledig: mail naar ${email}. Daarna wordt een begonnen periode niet terugbetaald, behalve waar de wet je dat recht geeft.`,
  },
  ends: {
    q: "Wat gebeurt er met mijn formulieren als Pro afloopt?",
    a: "Ze nemen geen antwoorden meer aan, en je transfers nemen geen toegevoegde bestanden meer aan. Wat er al in staat blijft voor jou beschikbaar tot het verloopt. Versturen werkt zoals altijd, met de gratis grenzen.",
  },
  payee: {
    q: "Aan wie betaal ik?",
    a: "Polar, onze betaalprovider, is de verkoper op je factuur en regelt de btw. Wij zien je kaartgegevens nooit.",
  },
  senders: {
    q: "Hebben de mensen naar wie ik stuur een account nodig?",
    a: "Nee. Iedereen met de link kan downloaden, een formulier invullen of bestanden toevoegen, zonder zich aan te melden. Iemand met wie je een formulier deelt heeft een account nodig, en een gratis account is genoeg.",
  },
  expiry: {
    q: "Wat gebeurt er met mijn bestanden als een link verloopt?",
    a: "Ze worden uit onze opslag verwijderd. We bewaren geen kopie, en omdat we de sleutel nooit hadden, hadden we ze toch niet kunnen lezen.",
  },
  fullWording: "De volledige tekst staat in de",
  terms: "voorwaarden",
};

export const pricingMessages: Record<Locale, typeof en> = { en, nl };
