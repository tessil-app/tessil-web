<script lang="ts">
  // The terms page in English. nl.svelte says the same, section for section.

  import CompanyDetails from "$lib/components/CompanyDetails.svelte";
  import { company } from "$lib/config/company";
  import { FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
</script>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">1. Acceptance of Terms</h2>
  <p class="text-muted-foreground">
    By using Tessil ("the Service"), you agree to these terms. If you
    don't agree, don't use the Service.
  </p>
  <p class="text-muted-foreground">
    Tessil is a service of {company("name")}, a business in the
    Netherlands registered with the Chamber of Commerce (KvK) under
    number {company("kvk")}. These terms are an agreement between you
    and {company("name")}. Its full details are at the end, under Contact.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">2. Description of Service</h2>
  <p class="text-muted-foreground">
    Tessil is an end-to-end encrypted file transfer service with
    temporary share links.
  </p>
  {#if PORTALS_ANNOUNCED}
    <p class="text-muted-foreground">
      Sending files is free. It works without an account; signing in adds
      a list of what you sent and longer-lived transfers.
    </p>
    <p class="text-muted-foreground">
      The paid plan adds forms, through which other people send you
      answers and files, and more room. What the plan includes and costs is on the
      <a href="/pricing" class="text-primary underline underline-offset-2">pricing page</a>.
    </p>
  {:else}
    <p class="text-muted-foreground">
      Tessil is free to use. It works without an account; signing in adds
      a list of what you sent and longer-lived transfers. There is no paid plan at
      this time.
    </p>
  {/if}
</section>

{#if PORTALS_ANNOUNCED}
  <section class="space-y-3">
    <h2 class="text-xl font-semibold text-foreground">Transfers that others can add to</h2>
    <p class="text-muted-foreground">
      If you let people with a transfer's link add files to it, you
      decide who gets that link. Everyone who has the link can open
      everything in the transfer, including what others add. You are
      responsible for what you ask people to add and for telling them
      who else can see it.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li>Added files are deleted when the transfer is. You can remove one sooner, and you can stop the transfer taking files at any time</li>
      <li>Someone who adds a file cannot take it back themselves. Only the transfer's owner can remove it</li>
      <li>Do not use such a transfer to collect or spread content these terms prohibit. We may remove a transfer that is reported for abuse</li>
      <li>If your plan ends, your transfers stop accepting added files. What they already hold stays until it expires</li>
    </ul>
    <p class="text-muted-foreground">
      If you add files to someone's transfer, you are sharing them
      with everyone who has its link, not with us. Questions about
      what happens to them go to the person who gave you the link.
    </p>
  </section>

  {#if FORMS_ANNOUNCED}
    <section class="space-y-3">
      <h2 class="text-xl font-semibold text-foreground">Forms</h2>
      <p class="text-muted-foreground">
        If you own a form, you decide what you ask, who gets its link,
        and what you do with the answers. You are responsible for
        having a lawful reason to collect them, for asking no more
        than you need, and for telling the people who answer how you
        will use what they give you. We store it for you in a form we
        cannot read.
      </p>
      <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
        <li>Responses are deleted automatically after the period your plan sets. Export what you need to keep; we cannot restore it afterwards</li>
        <li>If you lose every way into your vault, we cannot open your forms for you</li>
        <li>We cannot check a response against your form. Do not rely on a response alone as proof of what someone was asked</li>
        <li>Do not use a form to collect content these terms prohibit, or to pose as someone else. We may switch off a form that is reported for abuse</li>
        <li>If your plan ends, your forms stop accepting responses. What they already hold stays until it expires</li>
      </ul>
      <p class="text-muted-foreground">
        If you fill in someone's form, you are answering that person,
        not us. Questions about what happens to your answers go to the
        person who gave you the link.
      </p>
    </section>
  {/if}

  <section class="space-y-3" id="billing">
    <h2 class="text-xl font-semibold text-foreground">Paid plans and billing</h2>
    <p class="text-muted-foreground">
      Paid plans are sold through Polar, which acts as the merchant
      of record. That means Polar is the seller on your invoice,
      takes the payment, and handles tax. We never receive your
      card details; Polar tells us only that a subscription exists
      and when it renews or ends.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li><strong>Renewal.</strong> A plan is paid in advance, per month or per year, and renews automatically until you cancel</li>
      <li><strong>Cancelling.</strong> You can cancel at any time from your account settings. The plan then runs until the end of the period you have paid for and does not renew</li>
      <li><strong>After a plan ends.</strong> Your account returns to the free plan. Your forms stop accepting responses and your transfers stop accepting added files; what they already hold stays available to you until it expires. Sending keeps working as before</li>
      <li><strong>Refunds.</strong> If you change your mind within 14 days of your first payment, write to <a href="mailto:hello@tessil.app" class="text-primary underline underline-offset-2">hello@tessil.app</a> and you get it back in full. After that, a period that has started is not refunded, except where the law gives you that right</li>
      <li><strong>Failed payments.</strong> If a renewal cannot be collected, Polar tries again. If it still fails, the plan ends</li>
      <li><strong>Price changes.</strong> We tell you by email at least 30 days before a new price applies to your renewal, so you can cancel first</li>
    </ul>
    <p class="text-muted-foreground">
      Encryption, password protection, passkeys and automatic expiry
      are never part of what a plan sells. They stay free.
    </p>
  </section>
{/if}

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">3. Acceptable Use</h2>
  <p class="text-muted-foreground">You agree NOT to use the Service to:</p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Upload, share, or distribute illegal content</li>
    <li>Share copyrighted material without authorization</li>
    <li>Distribute malware, viruses, or harmful code</li>
    <li>Share content that exploits or harms minors</li>
    <li>Harass, abuse, or threaten others</li>
    <li>Violate any applicable laws or regulations</li>
    <li>Attempt to circumvent rate limits or abuse the Service</li>
    <li>Use automated systems to upload content at scale</li>
    <li>Resell or commercially exploit the Service without permission</li>
  </ul>
  <p class="text-muted-foreground">
    We reserve the right to terminate access to users who violate these terms.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">4. User Responsibilities</h2>
  <p class="text-muted-foreground">You are solely responsible for:</p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>The content you upload and share</li>
    <li>Keeping your share links secure</li>
    <li>Ensuring you have the right to share the content</li>
    <li>Complying with all applicable laws in your jurisdiction</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">5. Service Limitations</h2>
  <p class="text-muted-foreground">
    Per-file size, monthly volume, and expiry length are limited to keep
    the service fast and prevent abuse. Signed-in accounts get somewhat
    higher limits than anonymous use. Fair-usage limits apply to everyone.
  </p>
  <p class="text-muted-foreground">
    We may modify these limits when needed to keep the service available.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">6. Privacy & Encryption</h2>
  <p class="text-muted-foreground">
    Tessil uses end-to-end encryption. Files are encrypted in your
    browser before upload. We don't have the encryption keys:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We cannot view, access, or recover your files</li>
    <li>If you lose the share link, the files cannot be recovered</li>
    <li>We cannot comply with requests to provide file contents (as we don't have access)</li>
  </ul>
  <p class="text-muted-foreground">
    For more information, please see our <a href="/privacy" class="text-primary underline underline-offset-2">Privacy Policy</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">7. Illegal Content & Abuse Reporting</h2>
  <p class="text-muted-foreground">
    Tessil has zero tolerance for illegal content, including but not limited to child sexual
    abuse material (CSAM), terrorism-related content, or any content that violates applicable laws.
  </p>
  <p class="text-muted-foreground">
    End-to-end encryption stops us from viewing file contents. We can
    still act on reports:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Anyone can report abuse via our <a href="/abuse" class="text-primary underline underline-offset-2">abuse reporting page</a></li>
    <li>Upon receiving a valid report, we will immediately delete the reported transfer and all associated data</li>
    <li>We will preserve any available metadata (such as IP addresses and timestamps) for law enforcement when legally required</li>
    <li>We cooperate fully with law enforcement investigations in accordance with applicable law</li>
  </ul>
  <p class="text-muted-foreground">
    For urgent matters involving child safety, please contact your local law enforcement
    immediately in addition to reporting to us at
    <a href="mailto:abuse@tessil.app" class="text-primary underline underline-offset-2">abuse@tessil.app</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">8. Law Enforcement & Legal Compliance</h2>
  <p class="text-muted-foreground">
    We comply with the EU Digital Services Act and applicable Dutch law. Specifically:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We will act expeditiously upon receiving notice of illegal content</li>
    <li>We will cooperate with law enforcement authorities when presented with valid legal orders</li>
    <li>We may preserve and disclose available metadata (IP addresses, timestamps, file sizes) in response to lawful requests</li>
    <li>We will delete transfers identified as containing illegal content</li>
  </ul>
  <p class="text-muted-foreground">
    Due to our zero-knowledge architecture, we do not have access to encryption keys or file contents.
    Available metadata is limited to what is described in our <a href="/privacy" class="text-primary underline underline-offset-2">Privacy Policy</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">9. What we promise and what we do not</h2>
  <p class="text-muted-foreground">
    We run the Service with care and fix faults as fast as we can. We do not promise that it
    is always available or free of errors, and the free part of the Service comes without
    any guarantee of availability.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We cannot recover files, answers or keys that you lose. That follows from the encryption</li>
    <li>Keep your own copy of anything you cannot afford to lose. Tessil is for transfer, not for storage</li>
    <li>Limits and features can change. For a paid plan, section 12 says how</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">10. Liability</h2>
  <p class="text-muted-foreground">
    Nothing in these terms limits liability for damage caused by our intent or gross
    negligence, or takes away rights that the law gives you as a consumer. Beyond that:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We are liable only for direct damage that results from our failing to do what these terms promise</li>
    <li>We are not liable for indirect damage, such as lost profit, lost data or missed business</li>
    <li>Our total liability for one event is limited to what you paid us in the twelve months before it, with a minimum of €100</li>
    <li>We are not liable for what users upload, share or collect through the Service</li>
  </ul>
  <p class="text-muted-foreground">
    Tell us about damage within a reasonable time after you discover it, so that we can
    limit it.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">11. If your use leads to a claim</h2>
  <p class="text-muted-foreground">
    If someone makes a claim against us because of what you uploaded, shared or collected
    through the Service, or because you broke these terms, you cover the damage and the
    reasonable costs that follow from it.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">12. Changes to the Service</h2>
  <p class="text-muted-foreground">
    We may change, pause or stop the Service or parts of it. If a change takes away
    something a paid plan includes, we tell you by email at least 30 days ahead. If we stop
    the Service, or you cancel because of such a change, you get back the part of your
    payment that covers the time you did not use.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">13. Governing law and disputes</h2>
  <p class="text-muted-foreground">
    Dutch law applies to these terms. If you are a consumer living in another EU country,
    you keep the protection of the mandatory law of your own country. Disputes go to the
    court of the district where {company("name")} is established; as a consumer you may
    also choose the court of the place where you live.
  </p>
  <p class="text-muted-foreground">
    Have a complaint? Write to
    <a href="mailto:legal@tessil.app" class="text-primary underline underline-offset-2">legal@tessil.app</a>
    first. You get an answer within 14 days.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">14. Changes to these terms</h2>
  <p class="text-muted-foreground">
    We may update these terms. When a change matters to what you may do or what you pay,
    people with an account get an email at least 30 days before it applies, and you can
    cancel before then if you do not agree. Small changes, such as clearer wording or a new
    feature, apply once they are published here.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">15. Personal data you collect</h2>
  <p class="text-muted-foreground">
    If you collect personal data through a form, or through a transfer that others add to,
    you are responsible for that data and we process it on your behalf. The
    <a href="/dpa" class="text-primary underline underline-offset-2">data processing agreement</a>
    then applies and is part of these terms.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">16. Contact</h2>
  <CompanyDetails />
  <p class="text-muted-foreground">
    Questions about these Terms:
  </p>
  <p class="text-muted-foreground">
    <a href="mailto:legal@tessil.app" class="text-primary underline underline-offset-2">legal@tessil.app</a>
  </p>
</section>
