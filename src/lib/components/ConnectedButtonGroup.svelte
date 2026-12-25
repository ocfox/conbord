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
    size?: "sm" | "md";
    ariaLabel?: string;
  }

  let { options, value, onchange, size = "md", ariaLabel }: Props = $props();
  const btnEls: Record<string, HTMLButtonElement | undefined> = $state({});

  function onKeydown(e: KeyboardEvent, idx: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" ? 1 : -1;
    const nextIdx = (idx + delta + options.length) % options.length;
    const nextOpt = options[nextIdx];
    onchange(nextOpt.value);
    btnEls[nextOpt.value]?.focus();
  }
</script>

<!-- Official M3 Expressive Connected Button Group: 2px gap, round outer, 8px inner (selected pill, active 4px) -->
<div role="radiogroup" aria-label={ariaLabel} class="flex flex-1 items-stretch gap-[2px]">
  {#each options as opt, index (opt.value)}
    {const active = $derived(opt.value === value)}
    {const first = $derived(index === 0)}
    {const last = $derived(index === options.length - 1)}
    {const pill = $derived(size === "sm" ? "20px" : "24px")}
    {const radius = $derived(active
      ? pill
      : `${first ? pill : "8px"} ${last ? pill : "8px"} ${last ? pill : "8px"} ${first ? pill : "8px"}`)}
    <button
      bind:this={btnEls[opt.value]}
      type="button"
      role="radio"
      aria-checked={active}
      tabindex={active ? 0 : -1}
      onclick={() => onchange(opt.value)}
      onkeydown={(e) => onKeydown(e, index)}
      {@attach ripple}
      {@attach elasticPress}
      style:border-radius={radius}
      style:box-shadow={active
        ? "0 2px 10px color-mix(in oklch, var(--md-primary) 24%, transparent)"
        : "none"}
      class="md-state flex min-w-[48px] flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 font-semibold whitespace-nowrap active:rounded-[4px] {size === 'sm'
        ? 'h-[40px] text-[13px]'
        : 'h-[48px] text-[13.5px]'} {active
        ? 'md-focus-on-primary z-10 bg-[var(--md-primary)] text-[var(--md-on-primary)]'
        : 'md-focus bg-[var(--md-surface-low)] text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)]'}"
    >
      {#if opt.icon}
        {@render opt.icon()}
      {/if}
      <span class="truncate">{opt.label}</span>
    </button>
  {/each}
</div>
