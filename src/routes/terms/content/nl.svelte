<script lang="ts">
  // De gebruiksvoorwaarden in het Nederlands. Zelfde secties en betekenis als en.svelte.

  import CompanyDetails from "$lib/components/CompanyDetails.svelte";
  import { company } from "$lib/config/company";
  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
  import { hrefFor } from "$lib/i18n/paths";
</script>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">1. Aanvaarding van de voorwaarden</h2>
  <p class="text-muted-foreground">
    Door Tessil ("de Dienst") te gebruiken, ga je akkoord met deze voorwaarden. Ga je niet akkoord,
    gebruik de Dienst dan niet.
  </p>
  <p class="text-muted-foreground">
    Tessil is een dienst van {company("name")}, een onderneming in Nederland, ingeschreven bij de
    Kamer van Koophandel onder nummer {company("kvk")}. Deze voorwaarden zijn een overeenkomst
    tussen jou en {company("name")}. De volledige gegevens staan onderaan, bij Contact.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">2. Beschrijving van de Dienst</h2>
  <p class="text-muted-foreground">
    Tessil is een dienst om bestanden end-to-end versleuteld te versturen met tijdelijke deellinks.
  </p>
  {#if PORTALS_ANNOUNCED}
    <p class="text-muted-foreground">
      Bestanden versturen is gratis. Het werkt zonder account; inloggen voegt een lijst toe met wat
      je verstuurde, en transfers die langer geldig blijven.
    </p>
    <p class="text-muted-foreground">
      Het betaalde abonnement voegt formulieren toe, waarmee anderen jou antwoorden en bestanden
      sturen, en meer ruimte. Wat het abonnement bevat en kost, staat op de
      <a href={hrefFor("/pricing", "nl")} class="text-primary underline underline-offset-2">prijspagina</a>.
    </p>
  {:else}
    <p class="text-muted-foreground">
      Tessil is gratis te gebruiken. Het werkt zonder account; inloggen voegt een lijst toe met wat
      je verstuurde, en transfers die langer geldig blijven. Er is op dit moment geen betaald
      abonnement.
    </p>
  {/if}
</section>

{#if PORTALS_ANNOUNCED}
  <section class="space-y-3">
    <h2 class="text-xl font-semibold text-foreground">Transfers waar anderen aan kunnen toevoegen</h2>
    <p class="text-muted-foreground">
      Laat je mensen met de link van een transfer er bestanden aan toevoegen, dan bepaal jij wie die
      link krijgt. Iedereen met de link kan alles in de transfer openen, ook wat anderen toevoegen.
      Jij bent verantwoordelijk voor wat je mensen vraagt toe te voegen en voor het vertellen wie het
      verder kan zien.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li>Toegevoegde bestanden worden verwijderd wanneer de transfer wordt verwijderd. Je kunt er een eerder weghalen, en je kunt het toevoegen op elk moment stopzetten</li>
      <li>Wie een bestand toevoegt, kan het niet zelf terugnemen. Alleen de eigenaar van de transfer kan het weghalen</li>
      <li>Gebruik zo'n transfer niet om inhoud te verzamelen of te verspreiden die deze voorwaarden verbieden. We kunnen een transfer verwijderen die voor misbruik is gemeld</li>
      <li>Eindigt je abonnement, dan nemen je transfers geen toegevoegde bestanden meer aan. Wat er al in staat, blijft tot het verloopt</li>
    </ul>
    <p class="text-muted-foreground">
      Voeg je bestanden toe aan iemands transfer, dan deel je ze met iedereen die de link heeft, niet
      met ons. Vragen over wat ermee gebeurt, stel je aan wie je de link gaf.
    </p>
  </section>

  {#if FORMS_ANNOUNCED}
    <section class="space-y-3">
      <h2 class="text-xl font-semibold text-foreground">Formulieren</h2>
      <p class="text-muted-foreground">
        Heb je een formulier, dan bepaal jij wat je vraagt, wie de link krijgt, en wat je met de
        antwoorden doet. Jij bent verantwoordelijk voor een rechtmatige grond om ze te verzamelen,
        voor het niet meer vragen dan je nodig hebt, en voor het informeren van wie antwoordt over hoe
        je gebruikt wat ze je geven. Wij bewaren het voor je in een vorm die wij niet kunnen lezen.
      </p>
      <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
        <li>Reacties worden automatisch verwijderd na de periode die je abonnement bepaalt. Exporteer wat je wilt bewaren; daarna kunnen wij het niet terughalen</li>
        <li>Raak je elke manier kwijt om je kluis te openen, dan kunnen wij je formulieren niet voor je openen</li>
        <li>Wij kunnen een reactie niet aan je formulier toetsen. Vertrouw niet op een reactie alleen als bewijs van wat iemand werd gevraagd</li>
        <li>Gebruik een formulier niet om inhoud te verzamelen die deze voorwaarden verbieden, of om je voor iemand anders uit te geven. We kunnen een formulier uitzetten dat voor misbruik is gemeld</li>
        <li>Eindigt je abonnement, dan nemen je formulieren geen reacties meer aan. Wat er al in staat, blijft tot het verloopt</li>
      </ul>
      <p class="text-muted-foreground">
        Vul je iemands formulier in, dan antwoord je die persoon, niet ons. Vragen over wat er met je
        antwoorden gebeurt, stel je aan wie je de link gaf.
      </p>
    </section>
  {/if}

  <section class="space-y-3" id="billing">
    <h2 class="text-xl font-semibold text-foreground">Betaalde abonnementen en betalen</h2>
    <p class="text-muted-foreground">
      Betaalde abonnementen worden verkocht via Polar, dat optreedt als merchant of record. Dat
      betekent dat Polar de verkoper op je factuur is, de betaling ontvangt en de belasting regelt.
      Wij ontvangen je kaartgegevens nooit; Polar laat ons alleen weten dat er een abonnement is en
      wanneer het verlengt of eindigt.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li><strong>Verlenging.</strong> Een abonnement wordt vooraf betaald, per maand of per jaar, en verlengt automatisch tot je opzegt</li>
      <li><strong>Opzeggen.</strong> Je kunt op elk moment opzeggen in je accountinstellingen. Het abonnement loopt dan tot het eind van de periode die je hebt betaald en wordt niet verlengd</li>
      <li><strong>Na afloop van een abonnement.</strong> Je account gaat terug naar het gratis abonnement. Je formulieren nemen geen reacties meer aan en je transfers geen toegevoegde bestanden; wat er al in staat, blijft voor je beschikbaar tot het verloopt. Versturen blijft werken zoals altijd</li>
      <li><strong>Terugbetaling.</strong> Bedenk je je binnen 14 dagen na je eerste betaling, mail dan naar <a href="mailto:hello@tessil.app" class="text-primary underline underline-offset-2">hello@tessil.app</a> en je krijgt het volledig terug. Daarna wordt een begonnen periode niet terugbetaald, behalve waar de wet je dat recht geeft</li>
      <li><strong>Mislukte betalingen.</strong> Kan een verlenging niet worden geïnd, dan probeert Polar het opnieuw. Mislukt het dan nog, dan eindigt het abonnement</li>
      <li><strong>Prijswijzigingen.</strong> We laten het je minstens 30 dagen voordat een nieuwe prijs voor je verlenging geldt per e-mail weten, zodat je eerst kunt opzeggen</li>
    </ul>
    <p class="text-muted-foreground">
      Versleuteling, wachtwoordbeveiliging, passkeys en automatisch verlopen zijn nooit onderdeel van
      wat een abonnement verkoopt. Die blijven gratis.
    </p>
  </section>
{/if}

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">3. Toegestaan gebruik</h2>
  <p class="text-muted-foreground">Je gaat ermee akkoord de Dienst NIET te gebruiken om:</p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Illegale inhoud te uploaden, te delen of te verspreiden</li>
    <li>Auteursrechtelijk beschermd materiaal zonder toestemming te delen</li>
    <li>Malware, virussen of schadelijke code te verspreiden</li>
    <li>Inhoud te delen die minderjarigen uitbuit of schaadt</li>
    <li>Anderen lastig te vallen, te misbruiken of te bedreigen</li>
    <li>Toepasselijke wetten of regels te overtreden</li>
    <li>Gebruiksgrenzen te omzeilen of de Dienst te misbruiken</li>
    <li>Geautomatiseerde systemen te gebruiken om op grote schaal inhoud te uploaden</li>
    <li>De Dienst zonder toestemming door te verkopen of commercieel te exploiteren</li>
  </ul>
  <p class="text-muted-foreground">
    We behouden ons het recht voor de toegang te beëindigen van gebruikers die deze voorwaarden
    overtreden.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">4. Verantwoordelijkheden van de gebruiker</h2>
  <p class="text-muted-foreground">Je bent als enige verantwoordelijk voor:</p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>De inhoud die je uploadt en deelt</li>
    <li>Het veilig houden van je deellinks</li>
    <li>Ervoor zorgen dat je het recht hebt de inhoud te delen</li>
    <li>Het naleven van alle wetten die in jouw rechtsgebied gelden</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">5. Beperkingen van de Dienst</h2>
  <p class="text-muted-foreground">
    De grootte per bestand, het volume per maand en de geldigheidsduur zijn begrensd om de dienst
    snel te houden en misbruik te voorkomen. Accounts waarmee is ingelogd krijgen wat ruimere grenzen
    dan anoniem gebruik. Voor iedereen gelden grenzen voor redelijk gebruik.
  </p>
  <p class="text-muted-foreground">
    We kunnen deze grenzen aanpassen als dat nodig is om de dienst beschikbaar te houden.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">6. Privacy en versleuteling</h2>
  <p class="text-muted-foreground">
    Tessil gebruikt end-to-end versleuteling. Bestanden worden in je browser versleuteld voordat ze
    worden geüpload. Wij hebben de sleutels niet:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Wij kunnen je bestanden niet bekijken, openen of terughalen</li>
    <li>Raak je de deellink kwijt, dan zijn de bestanden niet terug te halen</li>
    <li>Wij kunnen niet ingaan op verzoeken om de inhoud van bestanden te leveren (omdat wij er geen toegang toe hebben)</li>
  </ul>
  <p class="text-muted-foreground">
    Meer informatie staat in ons <a href={hrefFor("/privacy", "nl")} class="text-primary underline underline-offset-2">privacybeleid</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">7. Illegale inhoud en misbruik melden</h2>
  <p class="text-muted-foreground">
    Tessil tolereert geen illegale inhoud, waaronder maar niet beperkt tot beeldmateriaal van seksueel
    misbruik van kinderen (CSAM), terroristische inhoud, of andere inhoud die in strijd is met de wet.
  </p>
  <p class="text-muted-foreground">
    End-to-end versleuteling verhindert dat wij de inhoud van bestanden zien. We kunnen wel optreden
    op meldingen:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Iedereen kan misbruik melden via onze <a href={hrefFor("/abuse", "nl")} class="text-primary underline underline-offset-2">pagina voor het melden van misbruik</a></li>
    <li>Na een geldige melding verwijderen we de gemelde transfer en alle bijbehorende gegevens meteen</li>
    <li>We bewaren beschikbare metagegevens (zoals IP-adressen en tijdstippen) voor opsporingsinstanties als de wet dat vereist</li>
    <li>We werken volledig mee aan onderzoeken van opsporingsinstanties, in overeenstemming met de wet</li>
  </ul>
  <p class="text-muted-foreground">
    Gaat het om iets dringends rond de veiligheid van kinderen, neem dan meteen contact op met de
    politie, en meld het daarnaast aan ons via
    <a href="mailto:abuse@tessil.app" class="text-primary underline underline-offset-2">abuse@tessil.app</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">8. Opsporing en naleving van de wet</h2>
  <p class="text-muted-foreground">
    We houden ons aan de Europese Digital Services Act en het toepasselijke Nederlandse recht. In het
    bijzonder:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We treden snel op na een melding van illegale inhoud</li>
    <li>We werken mee met opsporingsinstanties als die een geldig rechtsbevel tonen</li>
    <li>We kunnen beschikbare metagegevens (IP-adressen, tijdstippen, bestandsgroottes) bewaren en verstrekken op een rechtmatig verzoek</li>
    <li>We verwijderen transfers waarvan is vastgesteld dat ze illegale inhoud bevatten</li>
  </ul>
  <p class="text-muted-foreground">
    Door onze zero-knowledge-opzet hebben wij geen toegang tot sleutels of de inhoud van bestanden.
    Beschikbare metagegevens zijn beperkt tot wat in ons
    <a href={hrefFor("/privacy", "nl")} class="text-primary underline underline-offset-2">privacybeleid</a> staat.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">9. Wat we beloven en wat niet</h2>
  <p class="text-muted-foreground">
    We beheren de Dienst zorgvuldig en verhelpen storingen zo snel als we kunnen. We beloven niet
    dat de Dienst altijd beschikbaar of vrij van fouten is, en voor het gratis deel geldt geen
    enkele garantie op beschikbaarheid.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Bestanden, antwoorden of sleutels die je kwijtraakt kunnen wij niet terughalen. Dat volgt uit de versleuteling</li>
    <li>Bewaar zelf een kopie van alles wat je niet kunt missen. Tessil is om te versturen, niet om op te slaan</li>
    <li>Grenzen en functies kunnen veranderen. Voor een betaald abonnement staat in artikel 12 hoe</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">10. Aansprakelijkheid</h2>
  <p class="text-muted-foreground">
    Niets in deze voorwaarden beperkt de aansprakelijkheid voor schade door onze opzet of grove
    schuld, of neemt rechten weg die de wet je als consument geeft. Daarbuiten geldt:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We zijn alleen aansprakelijk voor directe schade doordat wij niet doen wat deze voorwaarden beloven</li>
    <li>We zijn niet aansprakelijk voor indirecte schade, zoals gederfde winst, verloren gegevens of gemiste opdrachten</li>
    <li>Onze totale aansprakelijkheid per gebeurtenis is beperkt tot wat je ons in de twaalf maanden daarvoor hebt betaald, met een minimum van € 100</li>
    <li>We zijn niet aansprakelijk voor wat gebruikers via de Dienst uploaden, delen of verzamelen</li>
  </ul>
  <p class="text-muted-foreground">
    Meld schade binnen een redelijke tijd nadat je haar ontdekt, zodat we haar kunnen beperken.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">11. Als jouw gebruik tot een claim leidt</h2>
  <p class="text-muted-foreground">
    Stelt iemand ons aansprakelijk om wat jij via de Dienst hebt geüpload, gedeeld of verzameld,
    of omdat je deze voorwaarden hebt overtreden, dan vergoed jij de schade en de redelijke kosten
    die daaruit volgen.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">12. Wijzigingen aan de Dienst</h2>
  <p class="text-muted-foreground">
    We mogen de Dienst of delen ervan wijzigen, onderbreken of stoppen. Haalt een wijziging iets
    weg dat bij een betaald abonnement hoort, dan laten we dat minstens 30 dagen vooraf per e-mail
    weten. Stoppen wij met de Dienst, of zeg jij op vanwege zo'n wijziging, dan krijg je het deel
    van je betaling terug voor de tijd die je niet hebt gebruikt.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">13. Toepasselijk recht en geschillen</h2>
  <p class="text-muted-foreground">
    Op deze voorwaarden is Nederlands recht van toepassing. Woon je als consument in een ander
    EU-land, dan houd je de bescherming van het dwingende recht van je eigen land. Geschillen gaan
    naar de rechter in het arrondissement waar {company("name")} is gevestigd; als consument mag je
    ook de rechter van je eigen woonplaats kiezen.
  </p>
  <p class="text-muted-foreground">
    Heb je een klacht? Schrijf eerst naar
    <a href="mailto:legal@tessil.app" class="text-primary underline underline-offset-2">legal@tessil.app</a>.
    Je krijgt binnen 14 dagen antwoord.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">14. Wijzigingen in de voorwaarden</h2>
  <p class="text-muted-foreground">
    We kunnen deze voorwaarden aanpassen. Raakt een wijziging wat je mag doen of wat je betaalt,
    dan krijgen mensen met een account minstens 30 dagen voordat ze ingaat een e-mail, en kun je
    daarvoor opzeggen als je het er niet mee eens bent. Kleine wijzigingen, zoals een duidelijker
    formulering of een nieuwe functie, gelden zodra ze hier staan.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">15. Persoonsgegevens die jij verzamelt</h2>
  <p class="text-muted-foreground">
    Verzamel je persoonsgegevens via een formulier, of via een transfer waar anderen aan
    toevoegen, dan ben jij verantwoordelijk voor die gegevens en verwerken wij ze in jouw opdracht.
    De
    <a href={hrefFor("/dpa", "nl")} class="text-primary underline underline-offset-2">verwerkersovereenkomst</a>
    is dan van toepassing en maakt deel uit van deze voorwaarden.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">16. Contact</h2>
  <CompanyDetails locale="nl" />
  <p class="text-muted-foreground">
    Vragen over deze voorwaarden:
  </p>
  <p class="text-muted-foreground">
    <a href="mailto:legal@tessil.app" class="text-primary underline underline-offset-2">legal@tessil.app</a>
  </p>
</section>
