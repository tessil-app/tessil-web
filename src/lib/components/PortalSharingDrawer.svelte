<script lang="ts">
  // Owner's view of who else can open a portal: invite one account, hand
  // over the keys once they are ready, or take access away.

  import Button from "$lib/components/v3/Button.svelte";
  import Drawer from "$lib/components/v3/Drawer.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import { api } from "$lib/api/client";
  import { giveAccess, type PortalSharing, type SharingInvite } from "$lib/portal/sharing";
  import { unlockPrompt } from "$lib/vault/prompt.svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { portalsAppMessages } from "$lib/i18n/messages/portalsApp";

  interface Props {
    open: boolean;
    userId: string;
    portalId: string;
    /** Null while it loads. */
    sharing: PortalSharing | null;
    onClose: () => void;
    /** Something changed on the server; the page reloads `sharing`. */
    onChanged: () => Promise<void>;
    /** What the page calls the thing being shared. */
    noun?: "portal" | "form";
  }

  let { open, userId, portalId, sharing, onClose, onChanged, noun = "portal" }: Props = $props();
  // What arrives through it: files for a portal, responses for a form.
  const t = $derived(portalsAppMessages[appLocale()].sharing);
  const arrivals = $derived(t.arrivals[noun]);
  const word = $derived(t.nouns[noun]);

  let email = $state("");
  let busy = $state<string | null>(null);
  let error = $state<string | null>(null);
  let confirmRemove = $state(false);

  const guest = $derived(sharing?.guests[0] ?? null);
  const invite = $derived(sharing?.invites[0] ?? null);

  $effect(() => {
    if (!open) {
      error = null;
      confirmRemove = false;
    }
  });

  async function run(name: string, action: () => Promise<void>) {
    if (busy) return;
    busy = name;
    error = null;
    try {
      await action();
      await onChanged();
    } catch (err) {
      error = err instanceof Error ? err.message : t.failed;
    } finally {
      busy = null;
    }
  }

  function sendInvite(e: Event) {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;
    void run("invite", async () => {
      await api.invitePortalGuest(portalId, address);
      email = "";
    });
  }

  function give(target: SharingInvite) {
    void run("give", async () => {
      const result = await giveAccess(userId, portalId, target);
      if (result.ok) return;
      if (result.reason === "locked") {
        unlockPrompt.request();
        throw new Error(t.unlockFirst);
      }
      throw new Error(t.unreadable(word));
    });
  }
</script>

{#snippet keys(theirs: string | null, mine: string | null)}
  <dl class="keys">
    <div><dt>{t.theirKey}</dt><dd>{theirs ?? t.unknown}</dd></div>
    <div><dt>{t.yourKey}</dt><dd>{mine ?? t.unknown}</dd></div>
  </dl>
{/snippet}

<Drawer {open} title={t.title} {onClose}>
  <div class="sd">
    {#if error}
      <Notice kind="bad" title={error} />
    {/if}

    {#if !sharing}
      <div class="wait" role="status"><Ghost state="locking" size={40} /><p>{t.loading}</p></div>
    {:else if guest}
      <section>
        <h3>{t.sharedWith(guest.email)}</h3>
        <p>{t.sharedBody(arrivals, word)}</p>
        {@render keys(guest.fingerprint, sharing.myFingerprint)}
      </section>
      <section>
        <h3>{t.removeTitle}</h3>
        <p>{t.removeBody(word)}</p>
        {#if confirmRemove}
          <div class="row">
            <Button kind="soft" disabled={busy !== null} onclick={() => (confirmRemove = false)}>{t.cancel}</Button>
            <Button
              kind="final"
              working={busy === "remove"}
              disabled={busy !== null && busy !== "remove"}
              onclick={() =>
                run("remove", async () => {
                  await api.removePortalMember(portalId, guest.userId);
                  confirmRemove = false;
                })}
            >
              {t.confirm}
            </Button>
          </div>
        {:else}
          <div class="row"><Button kind="careful" onclick={() => (confirmRemove = true)}>{t.remove(guest.email)}</Button></div>
        {/if}
      </section>
    {:else if invite}
      {#if invite.ready}
        <section>
          <h3>{t.ready(invite.email)}</h3>
          <p>{t.readyBody(word)}</p>
          {@render keys(invite.ready.fingerprint, sharing.myFingerprint)}
          <p class="small">{t.compare}</p>
          <div class="row">
            <Button kind="primary" working={busy === "give"} disabled={busy !== null && busy !== "give"} onclick={() => give(invite)}>{t.give}</Button>
          </div>
        </section>
      {:else}
        <section>
          <h3>{t.waitingFor(invite.email)}</h3>
          <p>{t.waitingBody}</p>
        </section>
      {/if}
      <section>
        <h3>{t.changedMind}</h3>
        <div class="row">
          <Button
            kind="secondary"
            working={busy === "cancel"}
            disabled={busy !== null && busy !== "cancel"}
            onclick={() => run("cancel", () => api.deletePortalInvite(portalId, invite.id))}
          >
            {t.cancelInvite}
          </Button>
        </div>
      </section>
    {:else}
      <section>
        <h3>{t.inviteTitle}</h3>
        <p>{t.inviteBody(arrivals)}</p>
        <form onsubmit={sendInvite} novalidate>
          <Field
            id="portal-invite-email"
            type="email"
            label={t.email}
            placeholder={t.emailPlaceholder}
            autocomplete="off"
            bind:value={email}
            disabled={busy !== null}
          />
          <div class="row">
            <Button type="submit" kind="primary" working={busy === "invite"} disabled={email.trim().length === 0}>{t.invite}</Button>
          </div>
        </form>
        <p class="small">{t.howItGoes(word)}</p>
      </section>
    {/if}
  </div>
</Drawer>

<style>
  .sd {
    display: grid;
    gap: 22px;
  }
  section {
    display: grid;
    gap: 8px;
  }
  section + section {
    padding-top: 20px;
    border-top: 1px solid var(--t-hair);
  }
  h3 {
    margin: 0;
    font-size: 14.5px;
    font-weight: 560;
    letter-spacing: -0.01em;
    overflow-wrap: anywhere;
  }
  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.5;
    color: var(--t-ink-2);
  }
  .small {
    font-size: 12.5px;
  }
  form {
    display: grid;
    gap: 10px;
    margin-top: 4px;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 4px;
  }
  /* Two fingerprints to compare, set so their characters line up. */
  .keys {
    display: grid;
    margin: 4px 0;
    border-radius: 10px;
    box-shadow: inset 0 0 0 1px var(--t-hair);
  }
  .keys div {
    display: grid;
    gap: 2px;
    padding: 9px 12px;
  }
  .keys div + div {
    border-top: 1px solid var(--t-hair);
  }
  .keys dt {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .keys dd {
    margin: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12.5px;
    color: var(--t-ink);
    overflow-wrap: anywhere;
  }
  .wait {
    display: grid;
    justify-items: center;
    gap: 10px;
    padding: 40px 0;
  }
</style>
