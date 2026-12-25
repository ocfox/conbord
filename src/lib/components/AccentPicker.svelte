<script lang="ts">
  import { Pipette } from "@lucide/svelte";
  import { elasticPress, ripple } from "../actions";
  import { type Dict } from "../i18n";
  import {
    ACCENT_PRESETS,
    COLOR_SCHEMES,
    CONTRAST_MODES,
    type ColorSchemeStyle,
    type ContrastMode,
  } from "../md3";
  import SegmentedControl from "./SegmentedControl.svelte";

  interface Props {
    t: Dict;
    seed: string;
    scheme: ColorSchemeStyle;
    contrast: ContrastMode;
    onSeed: (hex: string) => void;
    onScheme: (next: ColorSchemeStyle) => void;
    onContrast: (next: ContrastMode) => void;
  }

  let { t, seed, scheme, contrast, onSeed, onScheme, onContrast }: Props = $props();

  const normalized = $derived(seed.toLowerCase());
  const isCustom = $derived(
    !ACCENT_PRESETS.some((p) => p.color.toLowerCase() === normalized),
  );
</script>

<div class="flex flex-col gap-3">
  <div role="group" aria-label={t.seedPresetsAria} class="flex flex-wrap items-center gap-2">
    {#each ACCENT_PRESETS as preset (preset.id)}
      {const active = $derived(normalized === preset.color.toLowerCase())}
      <button
        type="button"
        title={preset.label}
        aria-label="{t.seedPresetsAria} {preset.label}"
        aria-pressed={active}
        onclick={() => onSeed(preset.color)}
        {@attach elasticPress}
        class="md-focus relative grid h-8 w-8 cursor-pointer place-items-center rounded-full border-none {active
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
      title={isCustom ? `${t.customColor} (${normalized.toUpperCase()})` : t.customColor}
      aria-label={t.customColor}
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

  <div class="flex flex-col gap-1.5">
    <span class="text-[11px] font-semibold text-[var(--md-on-surface-subtle)]">
      {t.colorScheme}
    </span>
    <div role="radiogroup" aria-label={t.colorScheme} class="flex flex-wrap gap-1.5">
      {#each COLOR_SCHEMES as s (s.id)}
        {const active = $derived(scheme === s.id)}
        <button
          type="button"
          role="radio"
          aria-checked={active}
          onclick={() => onScheme(s.id)}
          {@attach ripple}
          {@attach elasticPress}
          class="md-state md-focus cursor-pointer rounded-full border-none px-2.5 py-1 text-[11.5px] font-semibold {active
            ? 'bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]'
            : 'bg-[var(--md-surface)] text-[var(--md-on-surface-muted)] hover:text-[var(--md-on-surface)]'}"
        >
          {s.label}
        </button>
      {/each}
    </div>
  </div>

  <div class="flex flex-col gap-1.5">
    <span class="text-[11px] font-semibold text-[var(--md-on-surface-subtle)]">
      {t.contrast}
    </span>
    <SegmentedControl
      compact
      fullWidth
      ariaLabel={t.contrast}
      value={contrast}
      onchange={onContrast}
      options={CONTRAST_MODES.map((c) => ({
        value: c.id,
        label:
          c.id === "standard"
            ? t.contrastStd
            : c.id === "medium"
              ? t.contrastMed
              : t.contrastHigh,
      }))}
    />
  </div>
</div>
