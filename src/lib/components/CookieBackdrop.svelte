<script lang="ts">
  import { COOKIE_12_PATH } from "../md3";

  let { running }: { running: boolean } = $props();
</script>

<svg
  viewBox="0 0 100 100"
  aria-hidden="true"
  class="pointer-events-none absolute -top-[82px] -right-[66px] h-[290px] w-[290px] transition-[transform,fill] duration-[450ms] [transition-timing-function:cubic-bezier(0.3,1.25,0.5,1)]"
  style:transform={running ? "rotate(30deg) scale(1.12)" : "rotate(0deg) scale(1)"}
  style:fill={running
    ? "color-mix(in oklch, var(--md-primary) 12%, var(--md-surface))"
    : "var(--md-surface-low)"}
>
  <path d={COOKIE_12_PATH} />
</svg>
