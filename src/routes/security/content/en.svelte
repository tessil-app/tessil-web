<script lang="ts">
  // The security page in English. nl.svelte says the same, section for section.

  import { ACCESS_KEYS_ANNOUNCED, FORMS_ANNOUNCED, PORTALS_ANNOUNCED } from "$lib/config/launch";
</script>

<section class="space-y-3">
  <h2 class="text-xl font-semibold text-foreground">Scope</h2>
  <p class="text-muted-foreground">
    Tessil is an end-to-end encrypted file transfer service. This
    page is the security model: what we can and cannot access, how keys
    are handled, and how to report a vulnerability.
  </p>
  <p class="text-muted-foreground">
    This page describes what we do. If you would rather check than
    read, <a
      href="/verify"
      class="text-primary underline underline-offset-2"
      >verify it yourself</a
    > walks through four checks you can run against the live site in about
    two minutes.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Encryption model</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Files, filenames, and the optional transfer title are encrypted in your browser with AES-256-GCM before upload</li>
    <li>The encryption key is generated client-side and lives in the URL fragment (the part after <code>#</code>)</li>
    <li>Browsers don't send URL fragments to servers - the key stays in your browser</li>
    <li>An optional transfer password locks the key inside the link and gates server-side access. The password stays in your browser; we receive only a value derived from it, which cannot unlock the link</li>
    <li>Transfers are deleted automatically when they expire</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Sharing links safely</h2>
  <p class="text-muted-foreground">
    The decryption key lives in the URL fragment - the part after
    <code>#</code>. Browsers never send fragments to servers; the key
    stays local.
  </p>
  <p class="text-muted-foreground">
    The full URL (fragment included) can still land in browser
    history, browser sync, and bookmarks. Anyone with access to your
    browser can read a saved link and decrypt the files unless you
    set a password.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Share links through trusted, private channels (Signal, encrypted email)</li>
    <li>Set a transfer password for sensitive files - a second factor beyond the link</li>
    <li>Use a private/incognito window if you don't want the link in browser history</li>
    <li>Pick the shortest expiry that still works for your recipient</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">What we can see</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Encrypted file blobs, encrypted filenames, and the encrypted transfer title (when set)</li>
    <li>Transfer metadata: how many files, the size of each and the type your browser reports for it (such as PDF or JPEG), expiry, timestamps and download counts</li>
    <li>Operational metadata needed for abuse handling and rate limiting</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">What we cannot see</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>File contents</li>
    <li>Original filenames</li>
    <li>The plaintext transfer title</li>
    <li>Your decryption key</li>
  </ul>
</section>

<section class="space-y-3" id="trust">
  <h2 class="text-lg font-semibold text-foreground">What you still have to trust</h2>
  <p class="text-muted-foreground">
    Encryption in the browser removes the need to trust us with your
    files. It does not remove every need for trust, and this is where it
    remains.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li><strong>The page itself.</strong> The encryption runs in code that our site sends to your browser each time you visit. Whoever serves that page, we or Cloudflare, which sits in front of the site, could serve a changed version that sends your key away. Nothing in the design makes that impossible</li>
    <li><strong>What limits it.</strong> The code is open source, the checks on the <a href="/verify" class="text-primary underline underline-offset-2">verify page</a> can be run by anyone at any moment, and the command-line tool runs code you installed once instead of code served per visit. These make tampering detectable and avoidable. They do not prove that the page one visitor received was the published one</li>
    <li><strong>The link.</strong> The link is the key. Anyone who gets it can open the files</li>
    <li><strong>No independent audit yet.</strong> Nobody outside the project has reviewed the cryptography</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Safeguards</h2>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>HTTPS/TLS in transit</li>
    <li>All cryptography runs in your browser before bytes reach the network</li>
    <li>Accounts are optional - anonymous transfers are first-class</li>
    <li>No third-party analytics or tracking SDKs</li>
    <li>The application server runs at Hetzner in Germany, whose data centres and hosting are certified to ISO/IEC 27001 and whose cloud services hold a BSI C5 Type 2 attestation</li>
  </ul>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Optional Accounts</h2>
  <p class="text-muted-foreground">
    Sign in to manage your transfers from one place. Sign-in is
    optional. Accounts use magic-link email or a device-bound
    passkey - no password to remember, lose, or breach.
    <strong>Accounts don't weaken the encryption model:</strong>
    file payloads stay end-to-end encrypted signed in or not, and
    the encryption key still lives only in the URL fragment.
  </p>
  <p class="text-muted-foreground">When you have an account we store:</p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>Your email address (for sign-in)</li>
    <li>Your plan</li>
    <li>A hashed session token for as long as you stay signed in</li>
    <li>The browser user-agent at sign-in time, for context in your sign-in email</li>
    <li>Authentication events (sign-in requests, successes, sign-outs) - kept for 30 days then automatically deleted</li>
  </ul>
  <p class="text-muted-foreground">
    <strong>We don't store IP addresses.</strong> For sign-in events
    we record the country and the network operator (ASN) derived
    from your IP at the moment of the request, plus a rotating
    cryptographic identifier that lets us correlate suspicious
    activity within a 24-hour window without retaining the
    underlying address. The identifier is keyed against a secret
    we rotate on a 30-day schedule, after which prior events
    become permanently uncorrelatable.
  </p>
  <p class="text-muted-foreground">
    This applies to every auth-related event. Country and ASN
    resolution uses MaxMind GeoLite2 loaded locally on our servers;
    no per-request data leaves the box for this lookup.
  </p>
  <p class="text-muted-foreground">
    The magic-link token and your session cookie are never written
    to the database in plaintext - both are SHA-256 hashed first.
    Sign-in links expire after 15 minutes and work once.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Sign-in codes and anti-phishing</h2>
  <p class="text-muted-foreground">
    Open a sign-in link on a different device than the one you
    started on, and Tessil shows you a 6-digit code instead of
    signing you in there. Type the code back on the device where
    you started.
  </p>
  <p class="text-muted-foreground">
    <strong>Tessil will never ask you to share that code.</strong>
    We will never email, call, or message you to request a
    sign-in code. If anyone - claiming to be Tessil support, a
    friend, a delivery service - asks for the code, it's a phishing
    attempt. Don't share it.
  </p>
  <p class="text-muted-foreground">
    The code shows only on the device that opened the link. Never
    in the email itself, never in any other communication from us.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Passkeys</h2>
  <p class="text-muted-foreground">
    If your device supports it, add a passkey to skip the email
    round-trip on sign-in. A passkey is a cryptographic key pair
    generated and stored by your device's authenticator - Touch
    ID, Face ID, Windows Hello, a hardware security key, or a
    synced credential from your platform's password manager.
  </p>
  <p class="text-muted-foreground">
    <strong>Passkeys are bound to this site's domain.</strong> Your
    browser only releases a Tessil passkey to Tessil - it
    can't be used on a look-alike site, even one that copies our
    design pixel-for-pixel. The browser enforces this (the
    WebAuthn standard), not us. It's why passkeys resist phishing
    in a way that passwords and one-time codes cannot.
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>The private key never leaves your device (or your platform's secure sync, if you opt in)</li>
    <li>We store only a public key, a credential identifier, and basic device info</li>
    <li>Add, rename, and remove passkeys from your account settings at any time</li>
    <li>Passkeys don't replace email sign-in - both stay available, so a lost device doesn't lock you out</li>
    <li>A passkey can also open your vault, if you choose that. See the vault section below</li>
  </ul>
  <p class="text-muted-foreground">
    Passkeys don't change the encryption model. File payloads stay
    end-to-end encrypted, the encryption key still lives only in
    the URL fragment, and signing in with a passkey only
    authenticates you to Tessil - it doesn't give us access to
    your transfers' contents.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">The vault (optional)</h2>
  <p class="text-muted-foreground">
    An account works without a vault: you can sign in and send, and
    your list of transfers shows what you sent by size and date. A vault adds
    the two things we cannot keep for you in readable form: the names
    of what you sent, and the links to it.
  </p>
  <p class="text-muted-foreground">
    When you set one up, your browser generates a random vault key
    (<em>K<sub>vault</sub></em>). It never reaches our servers. We
    store only copies of it that are locked, each under something
    only you have:
  </p>
  <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
    <li>a 12-word recovery phrase, always, as your offline backup</li>
    <li>a vault password, if you choose one, stretched with Argon2id in your browser</li>
    <li>a passkey, if your device supports it, using a secret only that passkey can produce</li>
  </ul>
  <p class="text-muted-foreground">
    Any one of them opens the vault. We never see the phrase, the
    password or the passkey's secret, so none of them can be
    recovered from us. If you lose all of them, what the vault
    protects is gone.
  </p>
  <p class="text-muted-foreground">
    When you send while signed in with the vault open, your browser
    locks that transfer's key under the vault key and stores the
    locked copy with us. That is how your list of transfers can show names
    and rebuild a link later. The vault also holds a key pair for
    your account: we store the public half, and the private half
    only in locked form.
  </p>
  <p class="text-muted-foreground">
    The vault stays open on a device for a day by default, or 7 or 30 days if you
    choose so for that device, then asks
    again. You can lock it from the account menu at any time, which
    drops the key from memory immediately.
  </p>
  <p class="text-muted-foreground">
    <strong>What this protects:</strong> anyone who can open your
    vault can see the names and links of your past transfers. The
    files themselves are always encrypted under a separate key per
    transfer, carried in the share link.
  </p>
</section>

{#if PORTALS_ANNOUNCED}
  <section class="space-y-3" id="two-way">
    <h2 class="text-lg font-semibold text-foreground">Transfers that others can add to</h2>
    <p class="text-muted-foreground">
      On the paid plan a sender can let people with a transfer's link
      add files to it. Nothing about the encryption changes: there is
      still one key, and it is still only in the link.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li>An added file is encrypted in the adder's browser with the transfer's own key, the one in the link. So everyone who has the link can open it, and we cannot</li>
      <li>To show that someone adding a file holds the link and not just the transfer's address, their browser derives a token from the key and sends that. It cannot be turned back into the key, and we store only a scrambled form of it</li>
      <li>Someone with the link can add files. They cannot change or remove what is there; only the owner can remove a file</li>
      <li>People adding files need no account. We do not ask who they are</li>
      <li>Added files are deleted with the transfer, and earlier if the owner removes them</li>
    </ul>
    <p class="text-muted-foreground">
      <strong>What this does not protect against.</strong> A link that
      lets people add files is a shared key. Anyone who has it can put
      a file in front of everyone else who has it, and we cannot scan
      what is added. Treat a file from such a transfer as you would one
      from a shared folder, and give the link only to people you would
      share a folder with.
    </p>
    <p class="text-muted-foreground">
      <strong>What we can see about such a transfer:</strong> that it
      takes added files, how many were added, how large they are and
      when they arrived, and whether the owner asked for an email
      about them. Not who added them, not their names, not what is in
      them.
    </p>
  </section>
{/if}

{#if FORMS_ANNOUNCED}
  <section class="space-y-3" id="forms">
    <h2 class="text-lg font-semibold text-foreground">Forms</h2>
    <p class="text-muted-foreground">
      A form is a link through which other people answer your
      questions and send you files. It uses the same idea as a
      transfer, turned around: the visitor's browser encrypts, and
      only your browser can decrypt.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li>Each form has its own key pair, made in your browser. The private key is kept in your vault and never reaches us in readable form</li>
      <li>Your questions, their options and your texts are encrypted in your browser and stored only in locked form, together with the form's public key. The key that unlocks them for a visitor is in the link's fragment, which never reaches us, so we can neither read them nor swap the public key for one of our own</li>
      <li>A visitor cannot read their own response back afterwards, and neither can other visitors</li>
      <li>The visitor's browser writes the answers into one small file and encrypts it with a fresh key, locked so only the form's private key can open it. Files given as answers are encrypted the same way</li>
      <li>The answers file is padded to a multiple of 1 KiB, so its size says little about how much was written</li>
      <li>People answering need no account. We do not ask who they are</li>
      <li>The summary, the search and the export are made in your browser, after your vault has opened the answers</li>
      <li>Responses are deleted automatically after the period your plan sets, and earlier if you delete them</li>
    </ul>
    <p class="text-muted-foreground">
      <strong>What a form cannot promise.</strong> Because we cannot
      read a form, our server cannot check a response against it.
      Required questions and the wording of each question are
      handled by the visitor's browser, and each answer arrives with
      the question as that browser showed it. Someone who tampers
      with their own browser can send different wording or skip a
      required question. The form's page marks an answer whose
      wording differs from the form's.
    </p>
    <p class="text-muted-foreground">
      <strong>Sharing a form.</strong> You can give one other
      account access. Your browser hands that account the form's
      keys, locked to their public key and signed with yours, so
      their browser accepts them only if they came from you. The
      step we cannot prove for you is that a public key really
      belongs to the person you mean. That is what the two short
      codes on the sharing screen are for: if both of you see the
      same codes, nobody replaced a key on the way. If you skip the
      comparison, you are trusting our server for that one step.
    </p>
    <p class="text-muted-foreground">
      <strong>What we can see about a form:</strong> that it exists
      and who owns it, whether it is switched on, its closing date
      if it has one, when responses arrive, how many files they
      hold and how large they are, the email address you invite,
      and when you last opened it. Not its name, not the questions
      or their options, not the answers, the file names or the
      files.
    </p>
  </section>
{/if}

{#if ACCESS_KEYS_ANNOUNCED}
  <section class="space-y-3" id="access-keys">
    <h2 class="text-lg font-semibold text-foreground">The command-line tool and access keys</h2>
    <p class="text-muted-foreground">
      The <code>tessil</code> tool does on your own computer what this site does in your
      browser, with the same encryption code. It can also run as an MCP server, so an AI
      assistant on your machine can use it. It signs in with an access key, not with
      your account.
    </p>
    <ul class="list-disc list-inside text-muted-foreground space-y-1 ml-4">
      <li>An access key is made on your computer: a token, a key pair and a secret of its own. We store a hash of the token and the public key. The tool keeps the rest in your system's keychain</li>
      <li>You approve a key in your browser by a short code, after comparing the key's fingerprint on both screens, and you choose what it may do. It works for 90 days and can be revoked at once. Signing out everywhere revokes every key</li>
      <li>A key never has your vault, your password or your browser session. It cannot reach account settings, billing, passkeys or other keys, whatever it was allowed</li>
      <li>A key sees only the transfers it sent itself</li>
      <li>A key opens a portal only if you hand it that portal. Your browser locks the portal's keys to the access key's public key and signs them with yours; the tool refuses any that are not signed by the account key you confirmed. A key handed one portal cannot open another, because it was never given the means</li>
    </ul>
    <p class="text-muted-foreground">
      <strong>With an AI assistant.</strong> What an assistant sees is kept by whoever
      runs the model, and a link contains the key to the files. So the tool's MCP server
      never gives the assistant a link, a key or a password: a new link goes to your
      clipboard. No tool returns the contents of a file. What a sender wrote in a
      delivery (notes, answers, file names) is passed on marked as theirs, cleaned and
      shortened.
    </p>
    <p class="text-muted-foreground">
      <strong>What this does not cover.</strong> An assistant that can also run commands
      on your computer can do what you can do there, including reading your clipboard.
      Those limits are the assistant's, set where you approve what it runs. The MCP
      server runs only on your machine; we offer no hosted one, because it would have to
      hold your keys.
    </p>
    <p class="text-muted-foreground">
      <strong>What we can see about a key:</strong> its name, its public key, what you
      allowed it, which portals you handed it, when it was last used, and which transfers
      it sent. Not the files, their names, or anything a key decrypts.
    </p>
    <p class="text-muted-foreground">
      The tool is open source, and its copy of the encryption code is checked against
      data frozen from this site.
      <a href="https://github.com/tessil-app/tessil-cli" class="text-primary underline underline-offset-2">Read the code</a>.
    </p>
  </section>
{/if}

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Responsible disclosure</h2>
  <p class="text-muted-foreground">
    Found a security vulnerability? Report it privately so we can
    fix it before public disclosure.
  </p>
  <p class="text-muted-foreground">
    <a
      href="mailto:security@tessil.app"
      class="text-primary underline underline-offset-2"
    >security@tessil.app</a>
  </p>
  <p class="text-sm text-muted-foreground">
    Include reproduction steps, affected URLs, and impact.
    Acknowledgement within 72 hours.
  </p>
</section>

<section class="space-y-3">
  <h2 class="text-lg font-semibold text-foreground">Attributions</h2>
  <p class="text-sm text-muted-foreground">
    Country and ASN lookups use GeoLite2 data created by MaxMind,
    available from
    <a
      href="https://www.maxmind.com"
      rel="noopener noreferrer"
      class="text-primary underline underline-offset-2"
    >maxmind.com</a>. The databases are loaded locally on our servers -               no per-request data is sent to MaxMind.
  </p>
</section>
