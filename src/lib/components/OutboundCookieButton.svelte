<script lang="ts">
  import type { Snippet } from "svelte";
  import { COOKIE_9_PATH } from "../md3";
  import { elasticPress, ripple } from "../actions";

  interface Props {
    running: boolean;
    onclick: () => void;
    title?: string;
    children: Snippet;
  }

  let { running, onclick, title, children }: Props = $props();
</script>

<button
  type="button"
  {onclick}
  {title}
  aria-label={title}
  {@attach ripple}
  {@attach elasticPress}
  class="md-focus-on-primary group relative grid h-[92px] w-[92px] shrink-0 cursor-pointer place-items-center text-[var(--md-on-primary)]"
>
  <svg
    viewBox="0 0 100 100"
    class="absolute inset-0 h-full w-full transition-transform duration-[450ms] [transition-timing-function:cubic-bezier(0.3,1.25,0.5,1)] group-hover:scale-[1.04]"
    style:transform={running ? "rotate(40deg)" : "rotate(0deg) scale(0.94)"}
    style:filter="drop-shadow(0 6px 14px color-mix(in oklch, var(--md-primary) 30%, transparent))"
  >
    {#if running}
      <path d={COOKIE_9_PATH} fill="var(--md-primary)" />
    {:else}
      <circle cx="50" cy="50" r="44.5" fill="var(--md-primary)" />
    {/if}
  </svg>
  <span class="relative z-10 grid place-items-center">
    {@render children()}
  </span>
</button>
