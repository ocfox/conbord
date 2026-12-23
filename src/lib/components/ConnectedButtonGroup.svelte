<script lang="ts" generics="T extends string">
  import type { Snippet } from "svelte";
  import { elasticPress, ripple } from "../actions";

  interface Option {
    value: T;
    label: string;
    icon?: Snippet;
  }

  interface Props {
    options: Option[];
    value: T;
    onchange: (next: T) => void;
  }

  let { options, value, onchange }: Props = $props();
</script>

<!-- Exact prism_ui/lib/connected_button.dart: spacing=3, outer=24, inner=10, pill when selected -->
<div class="flex flex-1 items-stretch gap-[3px]">
  {#each options as opt, index (opt.value)}
    {const active = $derived(opt.value === value)}
    {const first = $derived(index === 0)}
    {const last = $derived(index === options.length - 1)}
    {const radius = $derived(active
      ? "9999px"
      : `${first ? "24px" : "10px"} ${last ? "24px" : "10px"} ${last ? "24px" : "10px"} ${first ? "24px" : "10px"}`)}
    <button
      type="button"
      onclick={() => onchange(opt.value)}
      {@attach ripple}
      {@attach elasticPress}
      style:border-radius={radius}
      class="md-state flex h-[50px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 text-[13.5px] font-semibold whitespace-nowrap {active
        ? 'md-focus-on-primary z-10 bg-[var(--md-primary)] text-[var(--md-on-primary)]'
        : 'md-focus bg-[var(--md-surface-low)] text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)]'}"
      style:box-shadow={active
        ? "0 2px 10px color-mix(in oklch, var(--md-primary) 28%, transparent)"
        : "none"}
    >
      {#if opt.icon}
        {@render opt.icon()}
      {/if}
      <span class="truncate">{opt.label}</span>
    </button>
  {/each}
</div>
