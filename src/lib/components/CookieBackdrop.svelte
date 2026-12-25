<script lang="ts">
  import { COOKIE_12_PATH } from "../md3";

  let { running }: { running: boolean } = $props();
</script>

<svg
  viewBox="0 0 1 1"
  aria-hidden="true"
  class="pointer-events-none absolute -top-[84px] -right-[68px] h-[290px] w-[290px] overflow-visible transition-[transform,fill] duration-[var(--md-motion-spatial-default-dur)] [transition-timing-function:var(--md-motion-spatial-default)]"
  style:transform={running ? "rotate(30deg) scale(1.12)" : "rotate(0deg) scale(1)"}
  style:fill={running
    ? "color-mix(in oklch, var(--md-primary) 12%, var(--md-surface))"
    : "var(--md-surface-low)"}
>
  <path d={COOKIE_12_PATH} />
</svg>
