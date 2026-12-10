<script lang="ts">
  // The data processing agreement in English. nl.svelte says the same, section for section.

  import CompanyDetails from "$lib/components/CompanyDetails.svelte";
  import { company } from "$lib/config/company";
</script>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">1. What this agreement is</h2>
  <p class="text-muted-foreground">
    When you collect answers or files from other people through a Tessil form, or through a transfer that others can add to, those people give you personal data. Under the GDPR you are the controller of that data, and
    {company("name")} ("we") is the processor that stores it for you.
  </p>
  <p class="text-muted-foreground">
    This agreement sets out what we do with that data. It is part of the
    <a href="/terms" class="text-primary underline underline-offset-2">terms</a> and applies from the moment you use a form or let others add to a transfer. You do not need to sign anything. If your organisation needs a signed copy, write to
    <a href="mailto:privacy@tessil.app" class="text-primary underline underline-offset-2">privacy@tessil.app</a>.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">2. What we process, and for how long</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li><strong>Purpose.</strong> Receiving, storing and handing over to you what people send through your form or add to your transfer, and telling you by email that something arrived if you switched that on</li>
    <li><strong>Whose data.</strong> The people who fill in your form or add files to your transfer</li>
    <li><strong>What data.</strong> Their answers and files, encrypted in their browser so that we cannot read them. Next to that: the size of what they sent and when, and their IP address while the request is handled, kept only as a keyed fingerprint for limiting abuse</li>
    <li><strong>How long.</strong> Responses to a form are deleted 90 days after they arrive, or sooner when you delete them. Files added to a transfer are deleted when the transfer expires or you remove them</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">3. What we commit to</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>We process the data only to provide the Service as you have set it up, and for nothing else. Your settings and the terms are your instructions</li>
    <li>Everyone who can reach the production systems is bound to confidentiality</li>
    <li>We keep the security measures in section 4 in place and do not lower them</li>
    <li>If someone asks you to see, correct or delete their data, you can find, export and delete responses yourself. Where you need something from us, we help within what the encryption allows</li>
    <li>If we discover a breach that touches your data, we tell you by email without undue delay and at the latest within 48 hours, with what we know: what happened, which data, and what we are doing about it</li>
    <li>We help you, on request, with a data protection impact assessment or a question from a supervisory authority, as far as it concerns our part</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">4. Security measures</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Answers and files are encrypted in the sender's browser, with a key only your vault holds. We store only what we cannot open</li>
    <li>All traffic uses TLS</li>
    <li>Data is stored in data centres in the European Union</li>
    <li>The application server runs at a provider certified to ISO/IEC 27001</li>
    <li>Web server logs are kept for at most 7 days, and ordinary requests are not logged</li>
    <li>No third-party analytics or tracking</li>
    <li>The code is open source, so these measures can be checked. See the <a href="/security" class="text-primary underline underline-offset-2">security overview</a></li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">5. Other companies we use</h2>
  <p class="text-muted-foreground">
    You agree to our using these sub-processors. Each is bound by its own processing agreement with us.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li><strong>Hetzner Online GmbH (Germany).</strong> Runs the application server</li>
    <li><strong>Scaleway SAS (France; data centre in Amsterdam).</strong> The database, and the email that tells you something arrived</li>
    <li><strong>Cloudflare, Inc. (United States; storage restricted to the EU).</strong> Stores the encrypted files and answers, and protects the site against attacks</li>
  </ul>
  <p class="text-muted-foreground">
    Before we add or replace one, we announce it on this page and by email at least 30 days ahead. If you object, you can cancel before the change and get back the part of your payment for the time you did not use.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">6. Data outside the EU</h2>
  <p class="text-muted-foreground">
    The data is stored in the EU. Cloudflare is an American company, so access from outside the EU cannot be ruled out in law; that transfer rests on the safeguards in Cloudflare's own data processing terms. What Cloudflare holds of your respondents is encrypted with a key it never receives. The
    <a href="/privacy" class="text-primary underline underline-offset-2">privacy policy</a>
    says more about this.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">7. Checking that we keep to this</h2>
  <p class="text-muted-foreground">
    Once a year we answer your reasonable written questions about how we meet this agreement, and we pass on the certificates our sub-processors make available. The code is public, which covers most of what an audit would look at. An inspection on site is possible where a supervisory authority requires it, at your cost and after agreeing a date.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">8. When it ends, and liability</h2>
  <p class="text-muted-foreground">
    This agreement lasts as long as we hold data for you. When you delete a form, a response or your account, or when the retention period passes, the data is deleted from our systems and cannot be restored. Export what you need first. Liability under this agreement follows the limits in the terms.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">9. Contact</h2>
  <CompanyDetails />
  <p class="text-muted-foreground">
    <a href="mailto:privacy@tessil.app" class="text-primary underline underline-offset-2">privacy@tessil.app</a>
  </p>
</section>
