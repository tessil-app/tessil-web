<script lang="ts">
  // De verwerkersovereenkomst in het Nederlands. Zelfde secties en betekenis als en.svelte.

  import CompanyDetails from "$lib/components/CompanyDetails.svelte";
  import { company } from "$lib/config/company";
  import { hrefFor } from "$lib/i18n/paths";
</script>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">1. Wat deze overeenkomst is</h2>
  <p class="text-muted-foreground">
    Verzamel je antwoorden of bestanden van anderen via een formulier van Tessil, of via een transfer waar anderen aan kunnen toevoegen, dan geven die mensen jou persoonsgegevens. Volgens de AVG ben jij de verwerkingsverantwoordelijke voor die gegevens, en is
    {company("name")} ("wij") de verwerker die ze voor je bewaart.
  </p>
  <p class="text-muted-foreground">
    Deze overeenkomst legt vast wat wij met die gegevens doen. Ze hoort bij de
    <a href={hrefFor("/terms", "nl")} class="text-primary underline underline-offset-2">voorwaarden</a> en geldt vanaf het moment dat je een formulier gebruikt of anderen aan een transfer laat toevoegen. Je hoeft niets te tekenen. Heeft je organisatie een getekend exemplaar nodig, schrijf dan naar
    <a href="mailto:privacy@tessil.app" class="text-primary underline underline-offset-2">privacy@tessil.app</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">2. Wat we verwerken, en hoe lang</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li><strong>Doel.</strong> Ontvangen, bewaren en aan jou overhandigen wat mensen via je formulier sturen of aan je transfer toevoegen, en je per e-mail laten weten dat er iets is binnengekomen als je dat hebt aangezet</li>
    <li><strong>Van wie.</strong> De mensen die je formulier invullen of bestanden aan je transfer toevoegen</li>
    <li><strong>Welke gegevens.</strong> Hun antwoorden en bestanden, in hun browser versleuteld zodat wij ze niet kunnen lezen. Daarnaast: de omvang van wat ze stuurden en wanneer, en hun IP-adres terwijl de aanvraag wordt afgehandeld, alleen bewaard als versleutelde vingerafdruk om misbruik te begrenzen</li>
    <li><strong>Hoe lang.</strong> Reacties op een formulier worden 90 dagen na aankomst verwijderd, of eerder als jij ze verwijdert. Bestanden die aan een transfer zijn toegevoegd worden verwijderd als de transfer verloopt of als jij ze weghaalt</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">3. Waar wij ons aan houden</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We verwerken de gegevens alleen om de Dienst te leveren zoals jij die hebt ingesteld, en nergens anders voor. Je instellingen en de voorwaarden zijn je instructies</li>
    <li>Iedereen die bij de productiesystemen kan, is tot geheimhouding verplicht</li>
    <li>We houden de beveiligingsmaatregelen uit artikel 4 in stand en verlagen ze niet</li>
    <li>Vraagt iemand je om inzage, correctie of verwijdering, dan kun je reacties zelf opzoeken, exporteren en verwijderen. Heb je daarbij iets van ons nodig, dan helpen we binnen wat de versleuteling toelaat</li>
    <li>Ontdekken we een inbreuk die jouw gegevens raakt, dan melden we dat per e-mail zonder onnodige vertraging en uiterlijk binnen 48 uur, met wat we weten: wat er gebeurde, welke gegevens, en wat we eraan doen</li>
    <li>We helpen je op verzoek bij een gegevensbeschermingseffectbeoordeling of een vraag van een toezichthouder, voor zover het ons deel betreft</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">4. Beveiligingsmaatregelen</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Antwoorden en bestanden worden in de browser van de afzender versleuteld, met een sleutel die alleen in jouw kluis staat. Wij bewaren alleen wat we niet kunnen openen</li>
    <li>Al het verkeer gaat over TLS</li>
    <li>Gegevens staan in datacenters in de Europese Unie</li>
    <li>De applicatieserver draait bij een aanbieder met een ISO/IEC 27001-certificaat</li>
    <li>Logs van de webserver worden hooguit 7 dagen bewaard, en gewone aanvragen worden niet gelogd</li>
    <li>Geen analytics of tracking van derden</li>
    <li>De code is open source, dus deze maatregelen zijn te controleren. Zie het <a href={hrefFor("/security", "nl")} class="text-primary underline underline-offset-2">beveiligingsoverzicht</a></li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">5. Andere bedrijven die we inschakelen</h2>
  <p class="text-muted-foreground">
    Je stemt ermee in dat we deze subverwerkers inschakelen. Elk is gebonden aan een eigen verwerkersovereenkomst met ons.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li><strong>Hetzner Online GmbH (Duitsland).</strong> Draait de applicatieserver</li>
    <li><strong>Scaleway SAS (Frankrijk; datacenter in Amsterdam).</strong> De database, en de e-mail die je laat weten dat er iets is binnengekomen</li>
    <li><strong>Cloudflare, Inc. (Verenigde Staten; opslag beperkt tot de EU).</strong> Bewaart de versleutelde bestanden en antwoorden, en beschermt de site tegen aanvallen</li>
  </ul>
  <p class="text-muted-foreground">
    Voordat we er een toevoegen of vervangen, melden we dat minstens 30 dagen vooraf op deze pagina en per e-mail. Heb je bezwaar, dan kun je voor de wijziging opzeggen en krijg je het deel van je betaling terug voor de tijd die je niet hebt gebruikt.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">6. Gegevens buiten de EU</h2>
  <p class="text-muted-foreground">
    De gegevens staan in de EU. Cloudflare is een Amerikaans bedrijf, dus toegang van buiten de EU is juridisch niet uit te sluiten; die doorgifte berust op de waarborgen in Cloudflares eigen verwerkersvoorwaarden. Wat Cloudflare van jouw invullers heeft, is versleuteld met een sleutel die het nooit ontvangt. Het
    <a href={hrefFor("/privacy", "nl")} class="text-primary underline underline-offset-2">privacybeleid</a>
    zegt hier meer over.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">7. Controleren of we ons hieraan houden</h2>
  <p class="text-muted-foreground">
    Eén keer per jaar beantwoorden we je redelijke schriftelijke vragen over hoe we deze overeenkomst naleven, en geven we de certificaten door die onze subverwerkers beschikbaar stellen. De code is openbaar, wat het meeste dekt waar een audit naar kijkt. Een controle ter plaatse is mogelijk als een toezichthouder dat eist, op jouw kosten en na afstemming van een datum.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">8. Wanneer het eindigt, en aansprakelijkheid</h2>
  <p class="text-muted-foreground">
    Deze overeenkomst duurt zolang wij gegevens voor je bewaren. Verwijder je een formulier, een reactie of je account, of verstrijkt de bewaartermijn, dan worden de gegevens uit onze systemen verwijderd en zijn ze niet terug te halen. Exporteer eerst wat je nodig hebt. Voor aansprakelijkheid onder deze overeenkomst gelden de grenzen uit de voorwaarden.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">9. Contact</h2>
  <CompanyDetails locale="nl" />
  <p class="text-muted-foreground">
    <a href="mailto:privacy@tessil.app" class="text-primary underline underline-offset-2">privacy@tessil.app</a>
  </p>
</section>
