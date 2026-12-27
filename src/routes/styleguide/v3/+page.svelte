<script lang="ts">
  // The v3 components in one place, each with the rule for when to use it.
  // Rules in full: docs/design/design-language-v3.md.

  import Seo from "$lib/components/Seo.svelte";
  import BulkBar from "$lib/components/v3/BulkBar.svelte";
  import Button from "$lib/components/v3/Button.svelte";
  import Dialog from "$lib/components/v3/Dialog.svelte";
  import Drawer from "$lib/components/v3/Drawer.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import type { GhostState } from "$lib/components/v3/ghost";
  import List from "$lib/components/v3/List.svelte";
  import ListRow from "$lib/components/v3/ListRow.svelte";
  import DateField from "$lib/components/v3/DateField.svelte";
  import Loading from "$lib/components/v3/Loading.svelte";
  import ListSort from "$lib/components/v3/ListSort.svelte";
  import MoreMenu from "$lib/components/v3/MoreMenu.svelte";
  import Menu from "$lib/components/v3/Menu.svelte";
  import Notice from "$lib/components/v3/Notice.svelte";
  import PasswordField from "$lib/components/v3/PasswordField.svelte";
  import ProBadge from "$lib/components/v3/ProBadge.svelte";
  import ProgressLine from "$lib/components/v3/ProgressLine.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Setting from "$lib/components/v3/Setting.svelte";
  import SettingGroup from "$lib/components/v3/SettingGroup.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import Switch from "$lib/components/v3/Switch.svelte";
  import Tick from "$lib/components/v3/Tick.svelte";
  import Toaster from "$lib/components/v3/Toaster.svelte";
  import { toast } from "$lib/components/v3/toast.svelte";

  const moments: GhostState[] = ["idle", "locking", "sending", "sent", "asleep", "trouble", "gone"];

  let working = $state(false);
  let done = $state(false);
  function getLink() {
    working = true;
    setTimeout(() => {
      done = true;
      setTimeout(() => {
        working = false;
        done = false;
      }, 1600);
    }, 1800);
  }

  let lasts = $state("3 days");
  let can = $state<"get" | "add">("get");
  let pro = $state(false);
  let email = $state("lotte@studio-noord");
  let password = $state("");
  let passwordOn = $state(false);
  let note = $state("");
  let ticked = $state(true);
  let dialogOpen = $state(false);
  let drawerOpen = $state(false);
  const rows = [
    { id: "a", name: "Annual accounts 2025.pdf", sub: "and 3 more files", size: 433, live: true, ends: "Thu 3 Dec" },
    { id: "b", name: "Lease agreement signed.pdf", sub: "", size: 2.4, live: true, ends: "Sat 5 Dec" },
    { id: "c", name: "Interview recording.m4a", sub: "", size: 64.5, live: false, ends: "Fri 27 Nov" },
  ];
  let bySize = $state(false);
  let ticks = $state<string[]>([]);
  const sorted = $derived(bySize ? [...rows].sort((a, b) => b.size - a.size) : rows);

  const durations = $derived(
    [
      ["1 hour", ""],
      ["1 day", ""],
      ["3 days", ""],
      ["7 days", "Free account"],
      ["30 days", "Pro"],
      ["90 days", "Pro"],
    ].map(([value, need]) => ({ value, label: value, note: need, disabled: !!need && !pro })),
  );
  const emailError = $derived(
    email && !/\.[a-z]{2,}$/i.test(email) ? "That address is missing its ending, like .nl or .com." : "",
  );
  let day = $state("");
</script>

<Seo title="Components v3 - Tessil" robots="noindex" />

<div class="sg">
  <div class="wrap">
    <h1>Components v3<span>The redesign, piece by piece. New screens are built from these.</span></h1>

    <section>
      <header><h2>Ghost</h2><p>The mascot. It appears where something happens, one per screen.</p></header>
      <div class="set">
        {#each moments as m (m)}
          <div class="spec"><Ghost state={m} size={56} /><span>{m}</span></div>
        {/each}
        <div class="spec"><span class="blue"><Ghost size={40} bare tone="onblue" /></span><span>on blue</span></div>
        <div class="spec"><Ghost size={20} bare /><span>20 px</span></div>
      </div>
    </section>

    <section>
      <header><h2>Button</h2><p>Seven kinds, one shape. A screen has at most one primary.</p></header>
      <div class="stack">
        <div class="set">
          <Button kind="primary">Get a link</Button>
          <Button kind="strong">Create a form</Button>
          <Button kind="secondary">Add files</Button>
          <Button kind="soft">Cancel</Button>
          <Button kind="plain">Change</Button>
          <Button kind="careful">Remove</Button>
          <Button kind="final">Delete transfer</Button>
          <Button kind="primary" disabled>Get a link</Button>
        </div>
        <div class="set">
          <Button kind="primary" size="sm">Small</Button>
          <Button kind="primary">Default</Button>
          <Button kind="primary" size="lg">Large</Button>
          <Button kind="primary" {working} ghost={done ? "sent" : "sending"} onclick={getLink} style="min-width: 9rem">
            {working ? (done ? "Link copied" : "Locking") : "Press me"}
          </Button>
          <Button kind="secondary" working ghost="trouble">Try again</Button>
        </div>
      </div>
    </section>

    <section>
      <header><h2>Field</h2><p>Label above, help below. A mistake is a red hairline and a sentence.</p></header>
      <div class="grid">
        <Field label="Email" bind:value={email} placeholder="you@example.com" error={emailError} hint="Where sign-in links go." />
        <Field label="Note" optional area bind:value={note} placeholder="What is this, and what should they do with it?" maxlength={280} hint="{note.length} of 280" />
        <Field label="Not available" value="lotte@studio-noord.example" disabled hint="Change it under Settings, Account." />
        <Field label="Your name" roomy placeholder="As on your passport" hint="The larger size, for forms people fill in." />
      </div>
    </section>

    <section>
      <header><h2>Date field</h2><p>One day, picked from a month. Our own calendar, so it looks the same in every browser.</p></header>
      <div style="max-width: 14rem"><DateField label="Last day" bind:value={day} /></div>
    </section>

    <section>
      <header><h2>Choices</h2><p>A segmented control for up to four short options, a menu for more. What the plan does not include is shown but switched off.</p></header>
      <div>
      <div class="opts">
        <div class="opt">
          <div><b>On Pro</b><p>Switches the plan for the two rows below.</p></div>
          <Switch bind:checked={pro} label="On Pro" onChange={() => { if (!pro) { can = "get"; if (durations.find((d) => d.value === lasts)?.note) lasts = "3 days"; } }} />
        </div>
        <div class="opt">
          <div><b>Lasts</b><p>The files are deleted after {lasts}.</p></div>
          <Menu label="Lasts" align="end" options={durations} bind:value={lasts} />
        </div>
        <div class="opt">
          <div><b>People with the link can <ProBadge /></b><p>{can === "add" ? "Download and add. Everyone with the link sees every file." : pro ? "Only download the files." : "Only download the files. Adding files is part of Pro."}</p></div>
          <Segmented size="sm" label="People with the link can" bind:value={can} options={[{ value: "get", label: "Download" }, { value: "add", label: "Also add files", disabled: !pro }]} />
        </div>
        <div class="opt">
          <div><b id="sg-pw">Password</b><p>Asked before the files open.</p></div>
          <Switch bind:checked={passwordOn} labelledby="sg-pw" />
          {#if passwordOn}<div class="more"><Field label="Password" hideLabel type="password" bind:value={password} placeholder="At least 8 characters" hint="Send it to them some other way than the link." /></div>{/if}
        </div>
      </div>
      <div class="set" style="margin-top: 1rem">
        <Tick bind:checked={ticked}>Passport or ID card</Tick>
        <Tick>Last three payslips</Tick>
        <Tick round name="who" checked help="The link is the key.">Anyone with the link</Tick>
        <Tick round name="who" help="Link and password, sent separately.">Only with a password</Tick>
      </div>
      </div>
    </section>

    <section>
      <header><h2>Settings</h2><p>Every setting is one row: what it is on the left, the control or value on the right. A form opens inside the row. While loading, bars in the same shape.</p></header>
      <div style="display: grid; gap: 1rem; max-width: 38rem">
        <SettingGroup title="A group">
          <Setting title="Your data" body="Everything we have on you, as one file.">
            {#snippet control()}<Button>Export</Button>{/snippet}
          </Setting>
          <Setting title="A link can last">
            {#snippet control()}up to 90 days{/snippet}
          </Setting>
          <Setting title="Vault password">
            <PasswordField label="Current password" autocomplete="off" />
          </Setting>
        </SettingGroup>
        <SettingGroup><Loading label="Loading" rows={2} /></SettingGroup>
      </div>
    </section>

    <section>
      <header><h2>Status and notice</h2><p>A square and a word. A notice stays next to what it is about until it stops being true.</p></header>
      <div class="stack">
        <div class="set">
          <Status kind="ok">Active</Status>
          <Status>Lasts 3 days</Status>
          <Status kind="warn">Expires today</Status>
          <Status kind="bad">Upload failed</Status>
          <Status kind="new">2 new</Status>
          <Status kind="off">Expired</Status>
          <Status kind="ok" boxed>Active</Status>
          <Status kind="warn" boxed>Expires today</Status>
        </div>
        <Notice title="Keep this tab open.">The upload stops if you close it.</Notice>
        <Notice kind="warn" title="You have used 9 of 10 GB.">New responses stop when it is full.
          {#snippet action()}<Button kind="plain" size="sm">See usage</Button>{/snippet}
        </Notice>
        <Notice kind="bad" title="We could not reach the server.">Your files are still here. Check your connection and try again.
          {#snippet action()}<Button kind="plain" size="sm">Try again</Button>{/snippet}
        </Notice>
      </div>
    </section>

    <section>
      <header><h2>Progress line</h2><p>Two pixels, square ends, flat. Only the colour changes.</p></header>
      <div class="lines">
        <span>Moving</span><ProgressLine value={0.64} label="Moving" />
        <span>Locking</span><ProgressLine value={0} state="locking" label="Locking" />
        <span>Held up</span><ProgressLine value={0.64} state="held" label="Held up" />
        <span>Stopped</span><ProgressLine value={0.09} state="stopped" label="Stopped" />
        <span>The total</span><ProgressLine value={0.37} thick label="Total" />
      </div>
    </section>

    <section>
      <header><h2>Toast, dialog, drawer</h2><p>A toast confirms what just happened. A dialog asks before something that cannot be undone. A drawer shows one thing from a list.</p></header>
      <div class="set">
        <Button onclick={() => toast.say("Link copied")}>Toast</Button>
        <Button onclick={() => toast.say("Transfer deleted", () => toast.say("Put back"))}>Toast with undo</Button>
        <Button onclick={() => (dialogOpen = true)}>Dialog</Button>
        <Button onclick={() => (drawerOpen = true)}>Drawer</Button>
      </div>
    </section>

    <section>
      <header>
        <h2>List</h2>
        <p>One row per thing. A name opens the drawer; a row never unfolds in place. Tick rows to act on several. A second action goes behind the three dots.</p>
      </header>
      <List cols="minmax(0, 1fr) 4.5rem 7rem 6rem" picking={ticks.length > 0}>
        {#snippet head()}
          <span>Name</span>
          <ListSort right active={bySize} desc onclick={() => (bySize = !bySize)}>Size</ListSort>
          <span>Status</span>
          <span class="r">Ends</span>
        {/snippet}
        {#each sorted as row (row.id)}
          <ListRow
            name={row.name}
            sub={row.sub}
            gone={!row.live}
            picked={ticks.includes(row.id)}
            selectLabel={"Select " + row.name}
            onPick={(on) => (ticks = on ? [...ticks, row.id] : ticks.filter((x) => x !== row.id))}
            onOpen={() => (drawerOpen = true)}
          >
            {#snippet cells()}
              <span class="num r wide">{row.size} MB</span>
              <Status kind={row.live ? "ok" : "off"}>{row.live ? "Active" : "Expired"}</Status>
              <span class="num r wide">{row.ends}</span>
            {/snippet}
            {#snippet actions()}
              {#if row.live}<Button kind="plain" size="sm" onclick={() => toast.say("Link copied")}>Copy link</Button>{/if}
              <MoreMenu
                label={"More for " + row.name}
                items={[
                  { label: "Duplicate", onSelect: () => toast.say("Duplicated") },
                  { label: "Delete", careful: true, onSelect: () => (dialogOpen = true) },
                ]}
              />
            {/snippet}
          </ListRow>
        {/each}
      </List>
    </section>
  </div>
</div>

<Dialog open={dialogOpen} title="Delete this transfer?" onClose={() => (dialogOpen = false)}>
  The link stops working at once and the 3 files are removed. This cannot be undone.
  {#snippet actions()}
    <Button kind="soft" onclick={() => (dialogOpen = false)}>Keep it</Button>
    <Button kind="final" onclick={() => { dialogOpen = false; toast.say("Transfer deleted"); }}>Delete transfer</Button>
  {/snippet}
</Dialog>

<Drawer open={drawerOpen} title="Annual accounts 2025.pdf" onClose={() => (drawerOpen = false)}>
  {#snippet meta()}<Status kind="ok">Active</Status>{/snippet}
  <Field label="Link" hideLabel readonly value="tessil.app/d/k3Rw9t2m#Yx2vQ8fLr0aZ" hint="Works until Thu 3 Dec." />
  <Notice title="Shared with everyone who has this link.">They can see and download what is added.</Notice>
  {#snippet actions()}
    <Button kind="primary" onclick={() => toast.say("Link copied")}>Copy link</Button>
    <Button kind="careful" onclick={() => (drawerOpen = false)}>Delete</Button>
  {/snippet}
</Drawer>

<BulkBar open={ticks.length > 0} text="{ticks.length} selected">
  <button type="button" class="careful" onclick={() => { ticks = []; toast.say("Transfers deleted", () => {}); }}>Delete</button>
  <button type="button" onclick={() => (ticks = [])}>Clear</button>
</BulkBar>

<Toaster />

<style>
  .sg {
    background: var(--t-paper);
    color: var(--t-ink);
    font-size: 14px;
    line-height: 1.45;
    min-height: 100dvh;
  }
  .wrap {
    max-width: 68rem;
    margin-inline: auto;
    padding: 5.5rem max(16px, env(safe-area-inset-left, 0px)) 4rem;
  }
  h1 {
    font-size: clamp(1.75rem, 4vw, 2.5rem);
    font-weight: 480;
    letter-spacing: -0.035em;
    line-height: 1.05;
    padding-bottom: 1.5rem;
  }
  h1 span {
    display: block;
    color: var(--t-ink-3);
  }
  section {
    display: grid;
    grid-template-columns: 13rem minmax(0, 1fr);
    gap: 1.25rem 2.5rem;
    padding-block: 1.5rem;
    border-top: 1px solid var(--t-hair);
  }
  @media (max-width: 720px) {
    section {
      grid-template-columns: 1fr;
    }
  }
  header h2 {
    font-size: 15px;
    font-weight: 560;
  }
  header p {
    color: var(--t-ink-2);
    font-size: 13px;
    margin-top: 0.375rem;
  }
  .set {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem 1rem;
  }
  .stack {
    display: grid;
    gap: 1rem;
    min-width: 0;
    max-width: 36rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
    gap: 1.125rem 1.5rem;
    align-items: start;
  }
  .spec {
    display: grid;
    justify-items: center;
    gap: 6px;
    font-size: 11px;
    color: var(--t-ink-3);
  }
  .blue {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 14px;
    background: #1b4dff;
  }
  .opts {
    max-width: 30rem;
    border-top: 1px solid var(--t-hair);
  }
  .opt {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px 16px;
    align-items: center;
    padding: 9px 0;
    border-bottom: 1px solid var(--t-hair);
  }
  .opt b {
    font-size: 13.5px;
    font-weight: 520;
    display: block;
  }
  .opt p {
    font-size: 12px;
    color: var(--t-ink-2);
  }
  .more {
    grid-column: 1 / -1;
  }
  .lines {
    display: grid;
    grid-template-columns: 7rem minmax(0, 1fr);
    gap: 12px 20px;
    align-items: center;
    max-width: 36rem;
    font-size: 13px;
  }
</style>
