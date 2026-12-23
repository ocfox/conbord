<script lang="ts">
  import { Pipette } from "@lucide/svelte";
  import { ACCENT_PRESETS, COLOR_STYLES, type ColorStyle } from "../md3";
  import { elasticPress } from "../actions";
  import SegmentedControl from "./SegmentedControl.svelte";

  interface Props {
    seed: string;
    styleMode: ColorStyle;
    onSeed: (hex: string) => void;
    onStyle: (next: ColorStyle) => void;
  }

  let { seed, styleMode, onSeed, onStyle }: Props = $props();

  const normalized = $derived(seed.toLowerCase());
  const isCustom = $derived(
    !ACCENT_PRESETS.some((p) => p.color.toLowerCase() === normalized),
  );
</script>

<div class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center gap-2">
    {#each ACCENT_PRESETS as preset (preset.id)}
      {const active = $derived(normalized === preset.color.toLowerCase())}
      <button
        type="button"
        title={preset.label}
        aria-label="Theme color {preset.label}"
        onclick={() => onSeed(preset.color)}
        {@attach elasticPress}
        class="md-focus relative grid h-8 w-8 cursor-pointer place-items-center rounded-full {active
          ? 'ring-2 ring-[var(--md-on-surface)] ring-offset-2 ring-offset-[var(--md-surface-low)]'
          : ''}"
        style:background-color={preset.color}
      >
        {#if active}
          <span class="h-2.5 w-2.5 rounded-full bg-white"></span>
        {/if}
      </button>
    {/each}

    <label
      title={isCustom ? `Custom (${normalized.toUpperCase()})` : "Custom color"}
      aria-label="Custom seed color"
      {@attach elasticPress}
      class="md-focus relative grid h-8 w-8 cursor-pointer place-items-center overflow-hidden rounded-full {isCustom
        ? 'ring-2 ring-[var(--md-on-surface)] ring-offset-2 ring-offset-[var(--md-surface-low)]'
        : ''}"
      style:background={isCustom
        ? normalized
        : "conic-gradient(#f43f5e, #f59e0b, #22c55e, #06b6d4, #6366f1, #ec4899, #f43f5e)"}
    >
      <input
        type="color"
        value={normalized}
        oninput={(e) => onSeed((e.currentTarget as HTMLInputElement).value)}
        class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <Pipette
        class="h-3.5 w-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
        strokeWidth={2.3}
      />
    </label>
  </div>

  <SegmentedControl
    compact
    fullWidth
    value={styleMode}
    onchange={onStyle}
    options={COLOR_STYLES.map((s) => ({ value: s.id, label: s.label }))}
  />
</div>
