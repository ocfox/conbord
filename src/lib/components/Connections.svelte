<script lang="ts">
  import { Search, Trash2, X } from "@lucide/svelte";
  import { type ConnectionItem, displayProcessName, formatBytes, inferRegion } from "../api";
  import { type Dict } from "../i18n";
  import { elasticPress, ripple } from "../actions";
  import SegmentedControl from "./SegmentedControl.svelte";

  interface Props {
    t: Dict;
    connections: ConnectionItem[];
    closedConnections: ConnectionItem[];
    onCloseOne: (id: string) => void;
    onCloseAll: () => void;
    onInspect: (item: ConnectionItem, isLive: boolean) => void;
  }

  let {
    t,
    connections,
    closedConnections,
    onCloseOne,
    onCloseAll,
    onInspect,
  }: Props = $props();

  let tab = $state<"live" | "closed">("live");
  let query = $state("");
  let sortBy = $state<"time" | "download" | "upload">("download");

  const items = $derived.by(() => {
    const src = tab === "live" ? connections : closedConnections;
    const q = query.trim().toLowerCase();
    const filtered = q
      ? src.filter((c) =>
          [
            c.metadata.host,
            c.metadata.sniffHost,
            c.metadata.destinationIP,
            c.metadata.process,
            c.metadata.processPath,
            c.rule,
            c.rulePayload,
            ...c.chains,
          ]
            .join(" ")
            .toLowerCase()
            .includes(q),
        )
      : src;

    return [...filtered].sort((a, b) => {
      if (sortBy === "download") return b.download - a.download;
      if (sortBy === "upload") return b.upload - a.upload;
      return new Date(b.start).getTime() - new Date(a.start).getTime();
    });
  });
</script>

<div class="md-page-enter flex flex-col gap-4 pb-6">
  <div class="md-card flex flex-wrap items-center justify-between gap-3 p-4">
    <div class="flex flex-wrap items-center gap-3">
      <SegmentedControl
        compact
        ariaLabel={t.navConnections}
        value={tab}
        onchange={(v) => (tab = v)}
        options={[
          { value: "live", label: `${connections.length} ${t.live}` },
          { value: "closed", label: `${closedConnections.length} ${t.closed}` },
        ]}
      />
      <SegmentedControl
        compact
        ariaLabel={t.newest}
        value={sortBy}
        onchange={(v) => (sortBy = v)}
        options={[
          { value: "download", label: t.download },
          { value: "upload", label: t.upload },
          { value: "time", label: t.newest },
        ]}
      />
    </div>

    <div class="flex items-center gap-2">
      <label class="flex items-center gap-2 rounded-full bg-[var(--md-surface-high)] px-3.5 py-1.5 text-[13px]">
        <Search class="h-3.5 w-3.5 text-[var(--md-on-surface-subtle)]" />
        <input
          bind:value={query}
          placeholder={t.filterConns}
          class="w-44 bg-transparent text-[var(--md-on-surface)] outline-none placeholder:text-[var(--md-on-surface-subtle)]"
        />
      </label>
      {#if tab === "live"}
        <button
          type="button"
          onclick={onCloseAll}
          {@attach ripple}
          {@attach elasticPress}
          class="md-state md-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--md-danger-container)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--md-on-danger-container)]"
        >
          <Trash2 class="h-3.5 w-3.5" />
          {t.closeAll}
        </button>
      {/if}
    </div>
  </div>

  <div class="md-card overflow-hidden p-4">
    <div class="overflow-auto">
      <table class="w-full min-w-[780px] table-fixed border-collapse text-left text-[13px]">
        <colgroup>
          <col class="w-[15%]" />
          <col class="w-[24%]" />
          <col class="w-[8%]" />
          <col class="w-[16%]" />
          <col class="w-[17%]" />
          <col class="w-[8%]" />
          <col class="w-[8%]" />
          <col class="w-[44px]" />
        </colgroup>
        <thead>
          <tr class="text-[11.5px] font-medium text-[var(--md-on-surface-subtle)]">
            <th class="pb-2.5 pl-2 font-medium">{t.source}</th>
            <th class="pb-2.5 font-medium">{t.target}</th>
            <th class="pb-2.5 font-medium">{t.network}</th>
            <th class="pb-2.5 font-medium">{t.rule}</th>
            <th class="pb-2.5 font-medium">{t.chain}</th>
            <th class="pb-2.5 text-right font-medium">{t.download}</th>
            <th class="pb-2.5 text-right font-medium">{t.upload}</th>
            <th class="w-[44px] pb-2.5 pr-2 text-right font-medium"></th>
          </tr>
        </thead>
        <tbody>
          {#each items as c (c.id)}
            {const target = $derived(c.metadata.host || c.metadata.sniffHost || c.metadata.destinationIP)}
            {const exit = $derived(c.chains[0] ?? "DIRECT")}
            {const reg = $derived(inferRegion(exit))}
            <tr
              onclick={() => onInspect(c, tab === "live")}
              class="md-row-hover h-[48px] cursor-pointer border-t border-[var(--md-outline-variant)] transition-colors duration-[var(--md-motion-effects-fast-dur)]"
            >
              <td
                class="truncate py-2 pr-3 pl-2 font-medium"
                title={c.metadata.processPath || c.metadata.process || undefined}
              >
                {displayProcessName(c.metadata.process) || c.metadata.sourceIP}
              </td>
              <td class="truncate py-2 pr-3 text-[var(--md-on-surface-muted)]">
                {target}:{c.metadata.destinationPort}
              </td>
              <td class="py-2 pr-3">
                <span class="rounded-md bg-[var(--md-surface-high)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--md-on-surface-muted)]">
                  {c.metadata.network}
                </span>
              </td>
              <td class="truncate py-2 pr-3 text-[12px] text-[var(--md-on-surface-subtle)]">
                {c.rule}{c.rulePayload ? ` · ${c.rulePayload}` : ""}
              </td>
              <td class="truncate py-2 pr-3">
                <span class="inline-flex max-w-full items-center gap-1.5 truncate text-[12.5px] font-medium">
                  <span class="shrink-0 rounded bg-[var(--md-surface-high)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--md-on-surface-muted)]">
                    {reg.code}
                  </span>
                  <span class="truncate">{c.chains.slice().reverse().join(" → ")}</span>
                </span>
              </td>
              <td class="tabular whitespace-nowrap py-2 pr-3 text-right font-medium">{formatBytes(c.download)}</td>
              <td class="tabular whitespace-nowrap py-2 pr-3 text-right font-medium">
                {formatBytes(c.upload)}
              </td>
              <td class="w-[44px] py-2 pr-2 text-right">
                {#if tab === "live"}
                  <button
                    type="button"
                    onclick={(e) => {
                      e.stopPropagation();
                      onCloseOne(c.id);
                    }}
                    class="md-state md-focus grid h-7 w-7 cursor-pointer place-items-center rounded-full text-[var(--md-on-surface-subtle)] hover:text-[var(--md-danger)]"
                    title={t.closeConn}
                  >
                    <X class="h-3.5 w-3.5" />
                  </button>
                {/if}
              </td>
            </tr>
          {:else}
            <tr>
              <td colspan="8" class="py-12 text-center text-[var(--md-on-surface-subtle)]">
                {t.noMatchingConns}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
