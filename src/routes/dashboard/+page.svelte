<script lang="ts">
  import TextLink from "$lib/components/TextLink.svelte";
  import { goto } from "$app/navigation";
  import Alert from "$lib/components/Alert.svelte";
  import Button from "$lib/components/Button.svelte";
  import Modal from "$lib/components/Modal.svelte";
  import Notice from "$lib/components/Notice.svelte";
  import PageHeader from "$lib/components/PageHeader.svelte";
  import PageLayout from "$lib/components/PageLayout.svelte";
  import PasskeyUnlockButton from "$lib/components/PasskeyUnlockButton.svelte";
  import PasswordInput from "$lib/components/PasswordInput.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import Spinner from "$lib/components/Spinner.svelte";
  import BulkBar from "$lib/components/v3/BulkBar.svelte";
  import VButton from "$lib/components/v3/Button.svelte";
  import Field from "$lib/components/v3/Field.svelte";
  import Ghost from "$lib/components/v3/Ghost.svelte";
  import List from "$lib/components/v3/List.svelte";
  import ListRow from "$lib/components/v3/ListRow.svelte";
  import ListSort from "$lib/components/v3/ListSort.svelte";
  import Segmented from "$lib/components/v3/Segmented.svelte";
  import Status from "$lib/components/v3/Status.svelte";
  import { toast } from "$lib/components/v3/toast.svelte";
  import Textarea from "$lib/components/Textarea.svelte";
  import TransferDetailDrawer, {
    type VaultRowState,
  } from "$lib/components/TransferDetailDrawer.svelte";
  import { api, type OwnedTransferSummary, type UsageResponse } from "$lib/api/client";
  import { base64UrlToBytes } from "$lib/crypto/base64url";
  import { decryptFilename, decryptString } from "$lib/crypto/decrypt";
  import { plaintextSize } from "$lib/crypto/streaming";
  import { isHandedCopy } from "$lib/portal/keys";
  import { auth } from "$lib/stores/auth.svelte";
  import { formatSize } from "$lib/utils";
  import UsageBanner from "$lib/components/UsageBanner.svelte";
  import {
    importTransferKey,
    isUnlocked,
    subscribeToVaultState,
    transferKeyToFragment,
    unlockWithPassword,
    unlockWithPhrase,
    unwrapTransferKey,
    vaultHasPassword,
  } from "$lib/vault/client";
  import { vaultFailureMessage } from "$lib/vault/messages";
  import { onDestroy, onMount } from "svelte";
  import { appLocale } from "$lib/i18n/app.svelte";
  import { HTML_LANG } from "$lib/i18n/locale";
  import { chromeMessages } from "$lib/i18n/messages/chrome";
  import { transfersMessages } from "$lib/i18n/messages/transfers";

  const locale = $derived(appLocale());
  const t = $derived(transfersMessages[locale]);
  const c = $derived(chromeMessages[locale]);

  let transfers = $state<OwnedTransferSummary[]>([]);
  let nextCursor = $state<string | null>(null);
  let isLoading = $state(false);
  let isLoadingMore = $state(false);
  let errorMessage = $state<string | null>(null);
  let query = $state("");
  let filter = $state<"all" | "live" | "off">("all");
  let sortKey = $state<"name" | "size" | "ends" | null>(null);
  let sortAsc = $state(false);
  let picked = $state<string[]>([]);
  let copyingId = $state<string | null>(null);
  let copiedId = $state<string | null>(null);
  let vaultStates = $state<Record<string, VaultRowState>>({});

  let openTransferId = $state<string | null>(null);

  let vaultUnlocked = $state(false);
  let promptOpen = $state(false);
  let skipped = $state(false);
  let unlockMode = $state<"password" | "phrase">("password");
  // A vault can exist without a password. Then the dialog offers the
  // passkey and the recovery phrase, and no password field.
  let hasVaultPassword = $state(true);
  $effect(() => {
    if (!promptOpen) return;
    vaultHasPassword()
      .then((has) => {
        hasVaultPassword = has;
        if (!has) unlockMode = "phrase";
      })
      .catch(() => {});
  });
  let unlockPassword = $state("");
  let unlockPhrase = $state("");
  let isUnlocking = $state(false);
  let unlockError = $state<string | null>(null);

  let hasAttemptedLoad = $state(false);

  let usage = $state<UsageResponse | null>(null);

  // Single source of truth for row crypto state: re-lock on lock/expiry, and
  // re-decrypt on (re)unlock - including unlocks triggered from the nav menu,
  // not just the dashboard's own prompt.
  const unsubscribeVault = subscribeToVaultState(({ unlocked }) => {
    vaultUnlocked = unlocked;
    if (!unlocked) {
      for (const id of Object.keys(vaultStates)) {
        if (transfers.find((tr) => tr.id === id)?.wrappedKey) {
          vaultStates[id] = { status: "locked" };
        }
      }
      return;
    }
    for (const tr of transfers) {
      if (!tr.wrappedKey) continue;
      const st = vaultStates[tr.id];
      if (!st || st.status === "locked") {
        vaultStates[tr.id] = { status: "unlocking" };
        void unwrapRow(tr);
      }
    }
  });

  // Someone handed this account a portal it has not accepted yet.
  let pendingShare = $state<string | null>(null);
  onMount(() => {
    if (!auth.user) return;
    api
      .listPortals()
      .then((res) => {
        const row = res.portals.find(
          (p) => p.role === "member" && isHandedCopy(base64UrlToBytes(p.sealedKeys)),
        );
        pendingShare = row ? (row.owner?.email ?? t.someone) : null;
      })
      .catch(() => {});
  });

  onMount(async () => {
    if (auth.user) {
      vaultUnlocked = await isUnlocked(auth.user.id);
      api.getMyUsage().then(
        (u) => (usage = u),
        () => {},
      );
    }
  });

  // Closing the tab does not destroy the page, so a waiting delete is sent then too.
  onMount(() => {
    const flush = () => void commitDelete(true);
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  });

  onDestroy(() => {
    unsubscribeVault();
    void commitDelete(true);
  });

  $effect(() => {
    if (!auth.loaded) return;
    if (!auth.isAuthenticated) {
      goto("/login", { replaceState: true });
      return;
    }
    if (!hasAttemptedLoad) {
      hasAttemptedLoad = true;
      void loadFirstPage();
    }
  });

  // Prompt once on first load; "Skip" hands off to the banner for the rest of the visit.
  $effect(() => {
    if (!auth.loaded || !auth.isAuthenticated) return;
    if (skipped || vaultUnlocked || promptOpen) return;
    if (!hasAttemptedLoad) return;
    if (lockedVaultedCount === 0) return;
    promptOpen = true;
  });

  async function loadFirstPage() {
    isLoading = true;
    errorMessage = null;
    try {
      const res = await api.listMyTransfers();
      transfers = res.transfers;
      nextCursor = res.nextCursor;
      await seedVaultStates(res.transfers);
    } catch (err) {
      errorMessage =
        err instanceof Error ? err.message : t.errors.load;
    } finally {
      isLoading = false;
    }
  }

  async function loadMore() {
    if (!nextCursor || isLoadingMore) return;
    isLoadingMore = true;
    try {
      const res = await api.listMyTransfers(nextCursor);
      transfers = [...transfers, ...res.transfers];
      nextCursor = res.nextCursor;
      await seedVaultStates(res.transfers);
    } catch (err) {
      loadMoreFailed = true;
      errorMessage =
        err instanceof Error ? err.message : t.errors.loadMore;
    } finally {
      isLoadingMore = false;
    }
  }

  async function seedVaultStates(rows: OwnedTransferSummary[]) {
    if (!auth.user) return;
    const unlockedNow = await isUnlocked(auth.user.id);
    for (const tr of rows) {
      if (!tr.wrappedKey) continue;
      if (vaultStates[tr.id]) continue;
      if (unlockedNow) {
        vaultStates[tr.id] = { status: "unlocking" };
        void unwrapRow(tr);
      } else {
        vaultStates[tr.id] = { status: "locked" };
      }
    }
  }

  async function unwrapRow(tr: OwnedTransferSummary) {
    if (!tr.wrappedKey || !auth.user) return;
    const raw = await unwrapTransferKey(auth.user.id, tr.wrappedKey);
    if (!raw) {
      vaultStates[tr.id] = { status: "blind-error" };
      return;
    }
    try {
      const transferKey = await importTransferKey(raw);
      const { files } = await api.getMyTransferFiles(tr.id);
      // What others added is listed apart from what the owner sent.
      const others = files.filter((f) => f.addedAt);
      const own = files.filter((f) => !f.addedAt);
      const names = await Promise.all(
        own.map((f) =>
          decryptFilename(f.encryptedName, f.encryptedNameIv, transferKey),
        ),
      );
      const added = await Promise.all(
        others.map(async (f) => ({
          id: f.id,
          name: await decryptFilename(f.encryptedName, f.encryptedNameIv, transferKey).catch(() => "?"),
          size: plaintextSize(f.size),
          addedAt: f.addedAt!,
        })),
      );
      let title: string | null = null;
      if (tr.encryptedTitle && tr.encryptedTitleIv) {
        try {
          title = await decryptString(tr.encryptedTitle, tr.encryptedTitleIv, transferKey);
        } catch {
          // Title fails-soft so the row still renders.
          title = null;
        }
      }
      const sizes = own.map((f) => plaintextSize(f.size));
      vaultStates[tr.id] = { status: "unlocked", names, sizes, title, added };
    } catch {
      vaultStates[tr.id] = { status: "blind-error" };
    }
  }

  function openUnlockPrompt() {
    skipped = false;
    unlockError = null;
    unlockPassword = "";
    unlockPhrase = "";
    unlockMode = "password";
    promptOpen = true;
  }

  function closeUnlockPrompt() {
    promptOpen = false;
    if (!vaultUnlocked) skipped = true;
    unlockError = null;
    unlockPassword = "";
    unlockPhrase = "";
  }

  async function handleUnlock(e: SubmitEvent) {
    e.preventDefault();
    if (isUnlocking || !auth.user) return;
    unlockError = null;
    isUnlocking = true;
    try {
      const result =
        unlockMode === "password"
          ? await unlockWithPassword(auth.user.id, unlockPassword)
          : await unlockWithPhrase(auth.user.id, unlockPhrase);
      if (!result.ok) {
        unlockError = vaultFailureMessage(result.reason);
        return;
      }
      // Rows decrypt via the vault-state subscription (single decrypt path).
      promptOpen = false;
      unlockPassword = "";
      unlockPhrase = "";
    } catch (err) {
      unlockError = err instanceof Error ? err.message : t.errors.unlock;
    } finally {
      isUnlocking = false;
    }
  }


  async function copyRowLink(tr: OwnedTransferSummary) {
    if (!tr.wrappedKey || !auth.user) return;
    if (copyingId === tr.id) return;
    copyingId = tr.id;
    try {
      const raw = await unwrapTransferKey(auth.user.id, tr.wrappedKey);
      if (!raw) {
        errorMessage = t.errors.rebuild;
        return;
      }
      const fragment = transferKeyToFragment(raw);
      const url = `${window.location.origin}/d/${tr.id}#${fragment}`;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        const input = document.createElement("input");
        input.value = url;
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      copiedId = tr.id;
      setTimeout(() => {
        if (copiedId === tr.id) copiedId = null;
      }, 1500);
    } catch {
      errorMessage = t.errors.copy;
    } finally {
      copyingId = null;
    }
  }

  // A delete leaves the list at once and reaches the server when the toast
  // goes, so Undo has something to bring back.
  let pending: { rows: OwnedTransferSummary[]; timer: ReturnType<typeof setTimeout> } | null = null;

  async function commitDelete(closing = false) {
    if (!pending) return;
    const { rows, timer } = pending;
    pending = null;
    clearTimeout(timer);
    // One request for up to 50. Rows that were already gone count as deleted.
    const failed: OwnedTransferSummary[] = [];
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50);
      try {
        await api.deleteMyTransfers(batch.map((row) => row.id), closing);
        for (const row of batch) delete vaultStates[row.id];
      } catch {
        failed.push(...batch);
      }
    }
    if (failed.length > 0 && !closing) {
      putBack(failed);
      errorMessage = t.errors.delete;
    }
  }

  function putBack(rows: OwnedTransferSummary[]) {
    const have = new Set(transfers.map((tr) => tr.id));
    transfers = [...transfers, ...rows.filter((row) => !have.has(row.id))].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  function remove(ids: string[]) {
    void commitDelete();
    const rows = transfers.filter((tr) => ids.includes(tr.id));
    if (rows.length === 0) return;
    transfers = transfers.filter((tr) => !ids.includes(tr.id));
    picked = picked.filter((id) => !ids.includes(id));
    if (openTransferId && ids.includes(openTransferId)) openTransferId = null;
    const mine = { rows, timer: setTimeout(() => void commitDelete(), 4200) };
    pending = mine;
    toast.say(t.deleted(rows.length), () => {
      if (pending !== mine) return;
      clearTimeout(mine.timer);
      pending = null;
      putBack(rows);
    });
  }

  function rowDisplayName(tr: OwnedTransferSummary): string {
    const vs = vaultStates[tr.id];
    if (vs?.status === "unlocked") {
      if (vs.title && vs.title.length > 0) return vs.title;
      if (vs.names.length > 0) return vs.names[0];
    }
    return t.files(tr.fileCount);
  }

  /** The one quiet line under a name. Empty when there is nothing to add. */
  function rowSub(tr: OwnedTransferSummary): string {
    const vs = vaultStates[tr.id];
    const parts: string[] = [];
    if (vs?.status === "unlocked") {
      if (vs.title && vs.title.length > 0) parts.push(t.files(tr.fileCount));
      else if (vs.names.length > 1) parts.push(t.andMore(vs.names.length - 1));
    } else if (tr.deviceId) parts.push(t.sentBy(keyNames[tr.deviceId] ?? t.anAccessKey));
    else if (!tr.wrappedKey) parts.push(t.nameNotKept);
    else if (vs?.status === "locked") parts.push(t.vaultLocked);
    else if (vs?.status === "unlocking") parts.push(t.decrypting);
    else if (vs?.status === "blind-error") parts.push(t.couldntDecrypt);
    if (tr.hasPassword) parts.push(t.passwordProtected);
    return parts.join(", ");
  }

  const isExpired = (tr: OwnedTransferSummary) => new Date(tr.expiresAt) < new Date();

  const visible = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const rows = transfers.filter((tr) => {
      if (filter !== "all" && (filter === "off") !== isExpired(tr)) return false;
      if (!q) return true;
      const vs = vaultStates[tr.id];
      const text = [rowDisplayName(tr), ...(vs?.status === "unlocked" ? vs.names : [])];
      return text.some((s) => s.toLowerCase().includes(q));
    });
    if (!sortKey) return rows;
    const dir = sortAsc ? 1 : -1;
    return [...rows].sort((a, b) => {
      if (sortKey === "name") return rowDisplayName(a).localeCompare(rowDisplayName(b), HTML_LANG[locale]) * dir;
      if (sortKey === "size") return (a.totalBytes - b.totalBytes) * dir;
      return (new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()) * dir;
    });
  });

  function sortBy(key: "name" | "size" | "ends") {
    if (sortKey === key) sortAsc = !sortAsc;
    else {
      sortKey = key;
      sortAsc = key === "name";
    }
  }

  // Search, filters and sorting work on everything, so fetch what is not here yet.
  let loadMoreFailed = false;
  const narrowed = $derived(query.trim() !== "" || filter !== "all" || sortKey !== null);
  $effect(() => {
    if (narrowed && nextCursor && !isLoadingMore && !loadMoreFailed) void loadMore();
  });

  function pick(id: string, on: boolean) {
    picked = on ? [...picked, id] : picked.filter((x) => x !== id);
  }

  // Names of the access keys behind transfers a program sent.
  let keyNames = $state<Record<string, string>>({});
  let keyNamesAsked = false;
  $effect(() => {
    if (keyNamesAsked || !transfers.some((tr) => tr.deviceId)) return;
    keyNamesAsked = true;
    void api
      .listAccessKeys()
      .then((res) => (keyNames = Object.fromEntries(res.devices.map((d) => [d.id, d.name]))))
      .catch(() => {});
  });

  const lockedVaultedCount = $derived(
    transfers.filter((tr) => tr.wrappedKey && vaultStates[tr.id]?.status === "locked")
      .length,
  );

  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

  function statusOf(tr: OwnedTransferSummary): { label: string; kind: "ok" | "warn" | "off" } {
    if (isExpired(tr)) return { label: t.status.expired, kind: "off" };
    if (!tr.isCompleted) return { label: t.status.inProgress, kind: "warn" };
    if (sameDay(new Date(tr.expiresAt), new Date())) return { label: t.expiresToday, kind: "warn" };
    return { label: t.status.active, kind: "ok" };
  }

  const dayFmt = $derived(
    new Intl.DateTimeFormat(HTML_LANG[locale], { weekday: "short", day: "numeric", month: "short" }),
  );
  const timeFmt = $derived(new Intl.DateTimeFormat(HTML_LANG[locale], { hour: "2-digit", minute: "2-digit" }));

  function ends(iso: string): string {
    const at = new Date(iso);
    return sameDay(at, new Date()) ? t.todayAt(timeFmt.format(at)) : dayFmt.format(at);
  }

  const canSubmitUnlock = $derived(
    !isUnlocking &&
      (unlockMode === "password" ? unlockPassword.length > 0 : unlockPhrase.trim().length > 0),
  );

  function handleTitleSaved(
    id: string,
    decryptedTitle: string | null,
    encryptedTitle: string | null,
    encryptedTitleIv: string | null,
  ) {
    transfers = transfers.map((tr) =>
      tr.id === id
        ? { ...tr, encryptedTitle, encryptedTitleIv }
        : tr,
    );
    const vs = vaultStates[id];
    if (vs?.status === "unlocked") {
      vaultStates[id] = { ...vs, title: decryptedTitle };
    }
  }

  const openTransfer = $derived(
    openTransferId ? transfers.find((tr) => tr.id === openTransferId) ?? null : null,
  );
  const openVaultState = $derived(
    openTransferId ? vaultStates[openTransferId] : undefined,
  );
</script>

<Seo title={t.seoTitle} robots="noindex" />

<PageLayout width="5xl">
  {#if !auth.loaded}
    <div
      role="status"
      aria-live="polite"
      class="flex flex-col items-center gap-4 py-16 text-info"
    >
      <Spinner class="size-8" aria-hidden="true" />
      <p class="text-muted-foreground">{t.loading}</p>
    </div>
  {:else if auth.user}
    <PageHeader title={t.title} tagline={t.tagline} align="left" />

    <UsageBanner {usage} />

    {#if pendingShare}
      <Notice class="mb-6">
        {t.sharedWithYou(pendingShare)}
        {#snippet action()}
          <Button variant="secondary" fullWidth={false} href="/dashboard/portals">{t.view}</Button>
        {/snippet}
      </Notice>
    {/if}

    <div class="space-y-4">
      {#if errorMessage}
        <Alert tone="destructive">{errorMessage}</Alert>
      {/if}

      {#if auth.needsVaultSetup}
        <Notice>
          {t.noVault}
          {#snippet action()}
            <Button variant="secondary" fullWidth={false} href="/setup/vault">{t.setUpVault}</Button>
          {/snippet}
        </Notice>
      {/if}

      {#if !vaultUnlocked && lockedVaultedCount > 0 && skipped}
        <Notice>
          {t.locked(lockedVaultedCount)}
          {#snippet action()}
            <Button variant="secondary" fullWidth={false} onclick={openUnlockPrompt}>
              {t.unlockVault}
            </Button>
          {/snippet}
        </Notice>
      {/if}

      {#if isLoading}
        <p class="quiet" role="status" aria-live="polite">{t.loadingTransfers}</p>
      {:else if transfers.length === 0}
        <div class="none first">
          <Ghost state="asleep" size={56} />
          <strong>{t.emptyTitle}</strong>
          <p>{t.empty}</p>
          <VButton kind="primary" href="/dashboard/new">{t.newTransfer}</VButton>
        </div>
      {:else}
        <div>
          <div class="bar">
            <div class="search">
              <Field label={t.search} hideLabel type="search" placeholder={t.search} bind:value={query}>
                {#snippet lead()}
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
                {/snippet}
              </Field>
            </div>
            <Segmented
              size="sm"
              label={t.show}
              bind:value={filter}
              options={[
                { value: "all", label: t.filter.all },
                { value: "live", label: t.filter.live },
                { value: "off", label: t.filter.off },
              ]}
            />
            <span class="grow"></span>
            <VButton kind="primary" href="/dashboard/new">{t.newTransfer}</VButton>
          </div>

          <List cols="minmax(0, 1fr) 4.5rem 8rem 6.5rem" actions="6.5rem" picking={picked.length > 0}>
            {#snippet head()}
              <ListSort active={sortKey === "name"} desc={!sortAsc} onclick={() => sortBy("name")}>{t.cols.name}</ListSort>
              <ListSort right active={sortKey === "size"} desc={!sortAsc} onclick={() => sortBy("size")}>{t.cols.size}</ListSort>
              <span>{t.cols.status}</span>
              <ListSort right active={sortKey === "ends"} desc={!sortAsc} onclick={() => sortBy("ends")}>{t.ends}</ListSort>
            {/snippet}

            {#each visible as tr (tr.id)}
              {@const status = statusOf(tr)}
              {@const canCopy = !!tr.wrappedKey && vaultStates[tr.id]?.status === "unlocked" && status.kind !== "off"}
              <ListRow
                name={rowDisplayName(tr)}
                gone={status.kind === "off"}
                current={openTransferId === tr.id}
                picked={picked.includes(tr.id)}
                selectLabel={t.select(rowDisplayName(tr))}
                onPick={(on) => pick(tr.id, on)}
                onOpen={() => (openTransferId = tr.id)}
                sub={rowSub(tr)}
                mark={tr.addedCount ? t.addedByOthers(tr.addedCount) : undefined}
              >
                {#snippet cells()}
                  <span class="num r wide">{formatSize(tr.totalBytes)}</span>
                  <Status kind={status.kind}>{status.label}</Status>
                  <span class="num r wide">{ends(tr.expiresAt)}</span>
                {/snippet}
                {#snippet actions()}
                  {#if canCopy}
                    <VButton kind="plain" size="sm" class="wide" onclick={() => copyRowLink(tr)} disabled={copyingId === tr.id}>
                      {#key copiedId === tr.id}<span class="t-in">{copiedId === tr.id ? t.copied : t.copyLink}</span>{/key}
                    </VButton>
                  {/if}
                {/snippet}
              </ListRow>
            {:else}
              <div class="none">
                <strong>{query.trim() ? t.noMatchTitle(query.trim()) : t.noMatchFilter}</strong>
                {#if query.trim()}
                  <p>{t.noMatch}</p>
                  <VButton onclick={() => (query = "")}>{t.clearSearch}</VButton>
                {:else}
                  <VButton onclick={() => (filter = "all")}>{t.showAll}</VButton>
                {/if}
              </div>
            {/each}
          </List>

          <div class="foot">
            <span>{nextCursor ? t.shownMore(transfers.length) : t.shown(visible.length)}</span>
            {#if nextCursor}
              <VButton size="sm" onclick={loadMore} working={isLoadingMore}>{t.loadMore}</VButton>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  {/if}
</PageLayout>

<BulkBar open={picked.length > 0} text={t.selected(picked.length)}>
  <button type="button" class="careful" onclick={() => remove(picked)}>{t.delete}</button>
  <button type="button" onclick={() => (picked = [])}>{t.clear}</button>
</BulkBar>

<TransferDetailDrawer
  open={openTransferId !== null}
  userId={auth.user?.id ?? null}
  transfer={openTransfer}
  name={openTransfer ? rowDisplayName(openTransfer) : ""}
  vaultState={openVaultState}
  onClose={() => (openTransferId = null)}
  onDelete={(id) => remove([id])}
  onUnlock={() => {
    openTransferId = null;
    openUnlockPrompt();
  }}
  onAddingChanged={(id, canAdd, notifyOnAdd) => {
    transfers = transfers.map((tr) =>
      tr.id === id ? { ...tr, canAdd, notifyOnAdd: notifyOnAdd ?? tr.notifyOnAdd } : tr,
    );
  }}
  onFileRemoved={(id, fileId) => {
    transfers = transfers.map((tr) =>
      tr.id === id ? { ...tr, addedCount: Math.max(0, (tr.addedCount ?? 1) - 1) } : tr,
    );
    const vs = vaultStates[id];
    if (vs?.status === "unlocked") {
      vaultStates[id] = { ...vs, added: (vs.added ?? []).filter((f) => f.id !== fileId) };
    }
  }}
  onTitleSaved={handleTitleSaved}
/>

<Modal
  open={promptOpen}
  title={c.unlockTitle}
  description={t.unlockBody}
  onClose={closeUnlockPrompt}
>
  <form onsubmit={handleUnlock} class="space-y-4" novalidate>
    <!-- Rows decrypt via the vault-state subscription, as with a password. -->
    <PasskeyUnlockButton
      active={promptOpen}
      disabled={isUnlocking}
      onUnlocked={() => {
        promptOpen = false;
        unlockPassword = "";
        unlockPhrase = "";
      }}
    />
    {#if unlockMode === "password"}
      <PasswordInput
        id="unlock-vault-password"
        label={c.vaultPassword}
        autocomplete="current-password"
        required
        bind:value={unlockPassword}
        disabled={isUnlocking}
      />
    {:else}
      <Textarea
        id="unlock-recovery-phrase"
        label={c.recoveryPhrase}
        placeholder={t.phrasePlaceholder}
        rows={3}
        bind:value={unlockPhrase}
        disabled={isUnlocking}
      />
      <p class="text-xs text-muted-foreground">
        {t.phraseHint}
      </p>
    {/if}

    {#if unlockError}
      <Alert tone="destructive">{unlockError}</Alert>
    {/if}

    {#if hasVaultPassword}
    <TextLink
      onclick={() => {
        unlockMode = unlockMode === "password" ? "phrase" : "password";
        unlockError = null;
      }}
      class="text-xs text-muted-foreground"
      disabled={isUnlocking}
    >
      {unlockMode === "password" ? c.usePhrase : c.usePassword}
    </TextLink>
    {/if}

    {#snippet footerActions()}
      <Button
        type="button"
        variant="ghost"
        fullWidth={false}
        onclick={closeUnlockPrompt}
        disabled={isUnlocking}
      >
        {t.skip}
      </Button>
      <Button type="submit" fullWidth={false} disabled={!canSubmitUnlock}>
        {#if isUnlocking}
          <Spinner aria-hidden="true" />
          {c.unlocking}
        {:else}
          {c.unlock}
        {/if}
      </Button>
    {/snippet}

    <div class="flex items-center justify-end gap-2 pt-2 border-t border-border">
      {@render footerActions()}
    </div>
  </form>
</Modal>

<style>
  .quiet {
    font-size: 13px;
    color: var(--t-ink-2);
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-bottom: 10px;
  }
  .search {
    width: 15rem;
    max-width: 100%;
  }
  .search svg {
    width: 14px;
    height: 14px;
    color: var(--t-ink-3);
    flex: none;
  }
  .grow {
    flex: 1;
  }
  .foot {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 26px;
    padding-top: 10px;
    font-size: 12.5px;
    color: var(--t-ink-2);
    font-variant-numeric: tabular-nums;
  }
  .none {
    display: grid;
    justify-items: center;
    text-align: center;
    gap: 3px;
    padding: 26px 16px;
    color: var(--t-ink);
  }
  .none strong {
    font-size: 15px;
    font-weight: 560;
  }
  .none p {
    font-size: 13px;
    color: var(--t-ink-2);
    margin-bottom: 10px;
  }
  .none.first {
    padding: 56px 16px;
  }
  .none.first strong {
    margin-top: 10px;
  }
  @media (max-width: 560px) {
    .search {
      width: 100%;
    }
  }
</style>
