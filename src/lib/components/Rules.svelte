<script lang="ts">
  import { RefreshCw, Search } from "@lucide/svelte";
  import { type RuleItem, type RuleProvider } from "../api";
  import { type Dict } from "../i18n";
  import { elasticPress, ripple } from "../actions";
  import LoadingIndicator from "./LoadingIndicator.svelte";
  import Switch from "./Switch.svelte";

  interface Props {
    t: Dict;
    rules: RuleItem[];
    providers: RuleProvider[];
    updatingProvider: string | null;
    onUpdateProvider: (name: string) => void;
    onToggleRule: (index: number, disabled: boolean) => void;
  }

  let {
    t,
    rules,
    providers,
    updatingProvider,
    onUpdateProvider,
    onToggleRule,
  }: Props = $props();

  let query = $state("");

  const disabledCount = $derived(rules.filter((r) => Boolean(r.extra?.disabled)).length);

  const filtered = $derived.by(() => {
    const q = query.trim().toLowerCase();
    const list = rules.map((rule, fallbackIndex) => ({
      rule,
      idx: rule.index ?? fallbackIndex,
    }));
    if (!q) return list;
    return list.filter(({ rule }) =>
      `${rule.type} ${rule.payload} ${rule.proxy}`.toLowerCase().includes(q),
    );
  });
</script>

<div class="md-page-enter flex flex-col gap-4 pb-6">
  {#if providers.length > 0}
    <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
      {#each providers as p (p.name)}
        <div class="md-card flex items-center justify-between gap-3 p-4">
          <div class="min-w-0">
            <div class="truncate text-[14.5px] font-semibold">{p.name}</div>
            <div class="tabular mt-0.5 text-[12px] text-[var(--md-on-surface-subtle)]">
              {p.ruleCount} {t.rulesCount} · {p.behavior}
            </div>
          </div>
          <button
            type="button"
            onclick={() => onUpdateProvider(p.name)}
            disabled={updatingProvider === p.name}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--md-surface-high)] px-3 py-1.5 text-[12px] font-semibold"
          >
            {#if updatingProvider === p.name}
              <LoadingIndicator size={16} label={t.update} />
            {:else}
              <RefreshCw class="h-3.5 w-3.5" />
            {/if}
            {t.update}
          </button>
        </div>
      {/each}
    </div>
  {/if}

  <div class="md-card p-5">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <h2 class="text-[16px] font-bold">{t.routingRules}</h2>
        <span class="tabular rounded-full bg-[var(--md-surface-high)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--md-on-surface-muted)]">
          {filtered.length}
        </span>
        {#if disabledCount > 0}
          <span class="tabular rounded-full bg-[var(--md-amber)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--md-on-amber)]">
            {disabledCount} {t.disabled}
          </span>
        {/if}
      </div>
      <label class="flex items-center gap-2 rounded-full bg-[var(--md-surface-high)] px-3.5 py-1.5 text-[13px]">
        <Search class="h-3.5 w-3.5 text-[var(--md-on-surface-subtle)]" />
        <input
          bind:value={query}
          placeholder={t.searchRules}
          class="w-48 bg-transparent outline-none placeholder:text-[var(--md-on-surface-subtle)]"
        />
      </label>
    </div>

    <div class="overflow-auto">
      <table class="w-full min-w-[620px] border-collapse text-left text-[13px]">
        <thead>
          <tr class="text-[11.5px] font-medium text-[var(--md-on-surface-subtle)]">
            <th class="pb-2 font-medium">#</th>
            <th class="pb-2 font-medium">{t.type}</th>
            <th class="pb-2 font-medium">{t.payload}</th>
            <th class="pb-2 font-medium">{t.target}</th>
            <th class="pb-2 text-right font-medium">{t.hits}</th>
            <th class="pb-2 pl-4 text-right font-medium">{t.enabled}</th>
          </tr>
        </thead>
        <tbody>
          {#each filtered as { rule: r, idx } (`${idx}-${r.type}-${r.payload}`)}
            {const isDisabled = $derived(Boolean(r.extra?.disabled))}
            <tr
              class="md-row-hover border-t border-[var(--md-outline-variant)] transition-[opacity,background-color] duration-[var(--md-motion-effects-fast-dur)] {isDisabled
                ? 'opacity-50'
                : ''}"
            >
              <td class="tabular py-2.5 pr-3 text-[var(--md-on-surface-subtle)]">{idx}</td>
              <td class="py-2.5 pr-3">
                <span class="rounded-md bg-[var(--md-surface-high)] px-2 py-0.5 text-[11.5px] font-semibold text-[var(--md-on-surface-muted)]">
                  {r.type}
                </span>
              </td>
              <td class="max-w-[300px] truncate py-2.5 pr-3 font-medium {isDisabled ? 'line-through' : ''}">
                {r.payload || "—"}
              </td>
              <td class="py-2.5 pr-3">
                <span class="rounded-full bg-[var(--md-secondary-container)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--md-on-secondary-container)]">
                  {r.proxy}
                </span>
              </td>
              <td class="tabular py-2.5 text-right text-[var(--md-on-surface-muted)]">
                {r.extra?.hitCount ?? 0}
              </td>
              <td class="py-2 pl-4 text-right">
                <div class="inline-flex scale-[0.82] justify-end">
                  <Switch
                    checked={!isDisabled}
                    label="Toggle rule {idx}"
                    onchange={(enabled) => onToggleRule(idx, !enabled)}
                  />
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>
