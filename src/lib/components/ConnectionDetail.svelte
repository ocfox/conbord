<script lang="ts">
  import { Check, Copy, Globe, MapPin, Trash2, X } from "@lucide/svelte";
  import {
    type ConnectionItem,
    type ProxyEntry,
    displayProcessName,
    formatBytes,
    formatRateParts,
    inferRegion,
  } from "../api";
  import { type Dict } from "../i18n";
  import { elasticPress, ripple } from "../actions";
  import RegionBadge from "./RegionBadge.svelte";
  import SegmentedControl from "./SegmentedControl.svelte";

  interface Props {
    t: Dict;
    item: ConnectionItem;
    isLive: boolean;
    upSpeed: number;
    downSpeed: number;
    proxies: Record<string, ProxyEntry>;
    onClose: () => void;
    onDisconnect: (id: string) => void;
  }

  let {
    t,
    item,
    isLive,
    upSpeed,
    downSpeed,
    proxies,
    onClose,
    onDisconnect,
  }: Props = $props();

  type DetailTab = "overview" | "raw" | "proxies";
  let tab = $state<DetailTab>("overview");
  let copied = $state(false);
  let dialogEl: HTMLDialogElement | undefined = $state();

  const m = $derived(item.metadata);
  const rawJson = $derived(JSON.stringify(item, null, 2));
  const hostDisplay = $derived(m.host || m.sniffHost || m.destinationIP);
  const resolved = $derived(m.destinationIP || "");
  const resolvedType = $derived(resolved.includes(":") ? "IPv6" : resolved ? "IPv4" : "—");
  const upRate = $derived(formatRateParts(upSpeed));
  const downRate = $derived(formatRateParts(downSpeed));

  function timeAgo(iso: string): string {
    const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
    if (diff < 60) return `${diff}s`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m`;
    return `${Math.floor(diff / 3600)}h`;
  }

  function copyRaw() {
    navigator.clipboard
      ?.writeText(rawJson)
      .then(() => {
        copied = true;
        window.setTimeout(() => (copied = false), 1200);
      })
      .catch(() => {});
  }

  $effect(() => {
    const el = dialogEl;
    if (!el) return;
    if (!el.open) el.showModal();
    return () => {
      if (el.open) el.close();
    };
  });
</script>

{#snippet kv(label: string, value: string)}
  <div class="grid grid-cols-[132px_1fr] items-baseline gap-3 text-[13px]">
    <span class="text-[var(--md-on-surface-subtle)]">{label}</span>
    <span class="tabular break-all font-medium text-[var(--md-on-surface)]">{value || "—"}</span>
  </div>
{/snippet}

<!-- Native <dialog> with top-layer backdrop and @starting-style spring transition -->
<dialog
  bind:this={dialogEl}
  aria-label={t.connDetails}
  oncancel={(e) => {
    e.preventDefault();
    onClose();
  }}
  onclick={(e) => {
    if (e.target === dialogEl) onClose();
  }}
  class="md-dialog"
>
  <!-- Fixed consistent height across all 3 tabs so modal frame never jumps -->
  <div
    class="flex h-[min(640px,84vh)] w-full flex-col overflow-hidden rounded-[28px] bg-[var(--md-surface)] shadow-[var(--md-modal-shadow)]"
  >
    <div class="flex shrink-0 items-center justify-between px-6 pt-5 pb-3">
      <h2 class="text-[19px] font-bold tracking-[-0.02em]">{t.connDetails}</h2>
      <div class="flex items-center gap-1.5">
        {#if isLive}
          <button
            type="button"
            onclick={() => {
              onDisconnect(item.id);
              onClose();
            }}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--md-danger-container)] px-3 py-1.5 text-[12px] font-semibold text-[var(--md-on-danger-container)]"
          >
            <Trash2 class="h-3.5 w-3.5" />
            {t.disconnect}
          </button>
        {/if}
        <button
          type="button"
          onclick={onClose}
          {@attach ripple}
          class="md-state md-focus grid h-9 w-9 cursor-pointer place-items-center rounded-full text-[var(--md-on-surface-muted)]"
          aria-label={t.close}
        >
          <X class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div class="shrink-0 px-6 pb-4">
      <SegmentedControl
        fullWidth
        ariaLabel={t.connDetails}
        value={tab}
        onchange={(v) => (tab = v)}
        options={[
          { value: "overview", label: t.overview },
          { value: "raw", label: t.raw },
          { value: "proxies", label: t.proxies },
        ]}
      />
    </div>

    <div class="flex-1 overflow-y-auto px-6 pb-6">
      {#if tab === "overview"}
        <div class="md-seg-list">
          <div class="md-seg-item flex flex-col gap-2 bg-[var(--md-surface-low)] p-4">
            <div class="mb-0.5 text-[13.5px] font-bold">{t.basic}</div>
            {@render kv(t.id, item.id)}
            {@render kv(t.type, `${m.type} | ${m.network}`)}
            {@render kv(t.connectTime, timeAgo(item.start))}
            {@render kv(t.rule, item.rulePayload ? `${item.rule} · ${item.rulePayload}` : item.rule)}
            {@render kv(t.inboundUser, m.inboundUser || m.inboundName || `DEFAULT-${m.type.toUpperCase()}`)}
            {#if m.process}
              {@render kv(t.process, displayProcessName(m.process))}
            {/if}
            {#if m.processPath}
              {@render kv(t.processPath, m.processPath)}
            {/if}
          </div>

          <div class="md-seg-item flex flex-col gap-2 bg-[var(--md-surface-low)] p-4">
            <div class="mb-0.5 text-[13.5px] font-bold">{t.sourceDest}</div>
            {@render kv(t.sourceIp, m.sourceIP)}
            {@render kv(t.sourcePort, m.sourcePort)}
            {@render kv(t.host, `${hostDisplay}:${m.destinationPort}`)}
            {@render kv(t.resolvedAddr, resolved)}
            {@render kv(t.resolvedType, resolvedType)}
            {#if m.remoteDestination}
              {@render kv(t.remoteAddr, m.remoteDestination)}
            {/if}
          </div>

          {#if resolved || m.destinationGeoIP?.length}
            <div class="md-seg-item flex flex-col gap-2 bg-[var(--md-surface-low)] p-4">
              <div class="mb-0.5 text-[13.5px] font-bold">{t.geoIp}</div>
              <div class="flex items-center gap-2 text-[13px] font-medium">
                <Globe class="h-4 w-4 text-[var(--md-on-surface-muted)]" />
                <span class="tabular">{resolved || hostDisplay}</span>
              </div>
              <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--md-on-surface-muted)]">
                {#if m.destinationGeoIP?.length}
                  <span class="inline-flex items-center gap-1.5">
                    <MapPin class="h-3.5 w-3.5" />
                    {m.destinationGeoIP.join(", ")}
                  </span>
                {/if}
                {#if m.process}
                  <span class="font-medium text-[var(--md-on-surface)]">{displayProcessName(m.process)}</span>
                {/if}
              </div>
            </div>
          {/if}

          <div class="md-seg-item flex flex-col gap-2 bg-[var(--md-surface-low)] p-4">
            <div class="mb-0.5 text-[13.5px] font-bold">{t.traffic}</div>
            {@render kv("DL", formatBytes(item.download))}
            {@render kv("UL", formatBytes(item.upload))}
            {@render kv(t.dlSpeed, `${downRate.value} ${downRate.unit}`)}
            {@render kv(t.ulSpeed, `${upRate.value} ${upRate.unit}`)}
          </div>
        </div>
      {:else if tab === "raw"}
        <div class="flex h-full flex-col gap-2.5">
          <div class="flex shrink-0 justify-end">
            <button
              type="button"
              onclick={copyRaw}
              {@attach ripple}
              {@attach elasticPress}
              class="md-state md-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--md-surface-high)] px-3 py-1.5 text-[12px] font-semibold"
            >
              {#if copied}
                <Check class="h-3.5 w-3.5" />
              {:else}
                <Copy class="h-3.5 w-3.5" />
              {/if}
              {copied ? t.copied : t.copyJson}
            </button>
          </div>
          <pre class="flex-1 overflow-auto rounded-[20px] bg-[var(--md-surface-low)] p-4 font-mono text-[12px] leading-relaxed text-[var(--md-on-surface)]">{rawJson}</pre>
        </div>
      {:else}
        <div class="md-seg-list">
          {#each item.chains.slice().reverse() as hop, idx (`${hop}-${idx}`)}
            {const entry = $derived(proxies[hop])}
            {const reg = $derived(inferRegion(hop))}
            {const delay = $derived(entry?.history?.length ? entry.history[entry.history.length - 1].delay : null)}
            <div class="md-seg-item flex items-center justify-between gap-3 bg-[var(--md-surface-low)] px-4 py-3">
              <div class="flex min-w-0 items-center gap-3">
                <RegionBadge code={reg.code} />
                <div class="min-w-0">
                  <div class="truncate text-[14px] font-bold">{hop}</div>
                  <div class="text-[12px] text-[var(--md-on-surface-subtle)]">
                    {entry?.type ?? "Outbound"} · {t.hop} {idx + 1}
                  </div>
                </div>
              </div>
              {#if delay !== null}
                <span class="tabular rounded-full bg-[var(--md-surface)] px-2.5 py-1 text-[12px] font-semibold">
                  {delay > 0 ? `${delay} ms` : t.timeout}
                </span>
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</dialog>
