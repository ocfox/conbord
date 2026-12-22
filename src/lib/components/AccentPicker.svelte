<script lang="ts">
  import {
    ACCENT_PRESETS,
    COLOR_STYLES,
    type AccentPreset,
    type ColorStyle,
  } from "../md3";
  import { elasticPress } from "../actions";
  import SegmentedControl from "./SegmentedControl.svelte";

  interface Props {
    accent: AccentPreset;
    styleMode: ColorStyle;
    onAccent: (next: AccentPreset) => void;
    onStyle: (next: ColorStyle) => void;
  }

  let { accent, styleMode, onAccent, onStyle }: Props = $props();
</script>

<div class="flex flex-col gap-3">
  <div class="flex flex-wrap items-center gap-2">
    {#each ACCENT_PRESETS as preset (preset.id)}
      {@const active = accent === preset.id}
      <button
        type="button"
        title={preset.label}
        aria-label="Theme color {preset.label}"
        onclick={() => onAccent(preset.id)}
        use:elasticPress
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
  </div>

  <SegmentedControl
    compact
    fullWidth
    value={styleMode}
    onchange={onStyle}
    options={COLOR_STYLES.map((s) => ({ value: s.id, label: s.label }))}
  />
</div>
