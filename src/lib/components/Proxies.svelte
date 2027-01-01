<script lang="ts">
  import { Pin, PinOff, RefreshCw, Sparkles, Zap } from "@lucide/svelte";
  import {
    type ProxyEntry,
    delayTone,
    getLatestDelay,
    inferRegion,
  } from "../api";
  import { type Dict } from "../i18n";
  import { elasticPress, ripple } from "../actions";
  import LoadingIndicator from "./LoadingIndicator.svelte";
  import RegionBadge from "./RegionBadge.svelte";

  interface Props {
    t: Dict;
    proxies: Record<string, ProxyEntry>;
    testingGroup: string | null;
    onSelect: (group: string, node: string) => void;
    onClearPin: (group: string) => void;
    onTestGroup: (group: string) => void;
    onTestNode: (node: string) => void;
  }

  let {
    t,
    proxies,
    testingGroup,
    onSelect,
    onClearPin,
    onTestGroup,
    onTestNode,
  }: Props = $props();

  let selectedGroup = $state("all");

  const groups = $derived.by(() => {
    const order = ["Proxy", "Auto", "AI", "Attribution", "Spotify", "CN", "GLOBAL"];
    return Object.values(proxies)
      .filter((p) =>
        ["Selector", "URLTest", "Fallback", "LoadBalance", "Smart"].includes(p.type),
      )
      .filter((p) => !p.hidden && (p.all?.length ?? 0) > 0)
      .sort((a, b) => {
        const ia = order.indexOf(a.name);
        const ib = order.indexOf(b.name);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.name.localeCompare(b.name);
      });
  });

  const visibleGroups = $derived(
    selectedGroup === "all"
      ? groups.filter((g) => g.name !== "GLOBAL")
      : groups.filter((g) => g.name === selectedGroup),
  );
</script>

<div class="md-page-enter flex flex-col gap-4 pb-6">
  <div class="flex flex-wrap items-center gap-2">
    <button
      type="button"
      onclick={() => (selectedGroup = "all")}
      {@attach ripple}
      {@attach elasticPress}
      class="md-state cursor-pointer rounded-full px-4 py-1.5 text-[13.5px] font-semibold {selectedGroup === 'all'
        ? 'md-focus-on-primary bg-[var(--md-primary)] text-[var(--md-on-primary)]'
        : 'md-focus bg-[var(--md-surface)] text-[var(--md-on-surface-muted)] shadow-[var(--md-card-shadow)] hover:text-[var(--md-on-surface)]'}"
    >
      {t.allGroups}
    </button>
    {#each groups as g (g.name)}
      <button
        type="button"
        onclick={() => (selectedGroup = g.name)}
        {@attach ripple}
        {@attach elasticPress}
        class="md-state cursor-pointer rounded-full px-4 py-1.5 text-[13.5px] font-semibold {selectedGroup === g.name
          ? 'md-focus-on-primary bg-[var(--md-primary)] text-[var(--md-on-primary)]'
          : 'md-focus bg-[var(--md-surface)] text-[var(--md-on-surface-muted)] shadow-[var(--md-card-shadow)] hover:text-[var(--md-on-surface)]'}"
      >
        {g.name}
      </button>
    {/each}
  </div>

  {#each visibleGroups as g (g.name)}
    {const isSmart = $derived(g.type === "Smart")}
    {const isPinned = $derived(Boolean(g.fixed))}
    <section class="md-card p-5">
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <h2 class="text-[17px] font-bold tracking-[-0.01em]">{g.name}</h2>
          <span class="inline-flex items-center gap-1 rounded-full bg-[var(--md-surface-high)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--md-on-surface-muted)]">
            {#if isSmart}
              <Sparkles class="h-3 w-3 text-[var(--md-primary)]" />
            {/if}
            {g.type}
          </span>
          {#if isPinned}
            <button
              type="button"
              onclick={() => onClearPin(g.name)}
              class="md-state md-focus inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--md-secondary-container)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--md-on-secondary-container)]"
              title={t.clearPin}
            >
              <PinOff class="h-3 w-3" />
              {t.pinned}: {g.fixed}
            </button>
          {/if}
        </div>

        <div class="flex items-center gap-2">
          <span class="text-[12.5px] text-[var(--md-on-surface-subtle)]">
            {t.now}: <strong class="font-semibold text-[var(--md-on-surface)]">{g.now ?? "—"}</strong>
          </span>
          <button
            type="button"
            onclick={() => onTestGroup(g.name)}
            disabled={testingGroup === g.name}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--md-surface-high)] px-3 py-1.5 text-[12.5px] font-semibold text-[var(--md-on-surface)]"
          >
            {#if testingGroup === g.name}
              <LoadingIndicator size={16} label={t.test} />
            {:else}
              <RefreshCw class="h-3.5 w-3.5" />
            {/if}
            {t.test}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {#each g.all ?? [] as memberName (memberName)}
          {const entry = $derived(proxies[memberName])}
          {const active = $derived(g.now === memberName)}
          {const delay = $derived(getLatestDelay(entry))}
          {const tone = $derived(delayTone(delay))}
          {const reg = $derived(inferRegion(memberName))}
          <div
            role="button"
            tabindex="0"
            onclick={() => onSelect(g.name, memberName)}
            onkeydown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(g.name, memberName);
              }
            }}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus flex cursor-pointer flex-col justify-between rounded-[20px] p-3.5 {active
              ? 'bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]'
              : 'bg-[var(--md-surface-low)] text-[var(--md-on-surface)]'}"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex min-w-0 items-center gap-2.5">
                <RegionBadge code={reg.code} />
                <div class="min-w-0">
                  <div class="truncate text-[14px] font-semibold">{memberName}</div>
                  <div class="text-[11px] {active ? 'text-[var(--md-on-primary-container)]/75' : 'text-[var(--md-on-surface-subtle)]'}">
                    {entry?.type ?? "Outbound"}
                  </div>
                </div>
              </div>
              {#if active && g.fixed === memberName}
                <Pin class="h-3.5 w-3.5 shrink-0 text-[var(--md-on-primary-container)]" />
              {:else if active}
                <span class="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--md-primary)]"></span>
              {/if}
            </div>

            <div class="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onclick={(e) => {
                  e.stopPropagation();
                  onTestNode(memberName);
                }}
                class="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--md-surface)] px-2 py-0.5 text-[11.5px] font-semibold transition-colors duration-[var(--md-motion-effects-fast-dur)] hover:bg-[var(--md-surface-high)]"
                title={t.testLatency}
              >
                <Zap class="h-3 w-3 text-[var(--md-on-surface-subtle)]" />
                <span
                  class="tabular {tone === 'good'
                    ? 'text-[var(--md-mint)]'
                    : tone === 'warn'
                      ? 'text-[var(--md-amber)]'
                      : tone === 'bad'
                        ? 'text-[var(--md-danger)]'
                        : 'text-[var(--md-on-surface-subtle)]'}"
                >
                  {delay === null ? "—" : delay > 0 ? `${delay} ms` : t.timeout}
                </span>
              </button>

              <div class="h-1.5 w-14 overflow-hidden rounded-full {active ? 'bg-[var(--md-surface)]/70' : 'bg-[var(--md-surface-highest)]'}">
                <div
                  class="h-full rounded-full transition-[width] duration-[var(--md-motion-spatial-fast-dur)] [transition-timing-function:var(--md-motion-spatial-fast)] {tone === 'good'
                    ? 'bg-[var(--md-mint)]'
                    : tone === 'warn'
                      ? 'bg-[var(--md-amber)]'
                      : tone === 'bad'
                        ? 'bg-[var(--md-danger)]'
                        : 'bg-transparent'}"
                  style:width={delay && delay > 0
                    ? `${Math.max(15, Math.min(100, 100 - delay / 6))}%`
                    : delay === 0
                      ? "100%"
                      : "0%"}
                ></div>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </section>
  {/each}
</div>
