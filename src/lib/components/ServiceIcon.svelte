<script lang="ts">
  interface Props {
    svg: string;
    label: string;
    color?: string;
    size?: "sm" | "md";
  }

  let { svg, label, color, size = "md" }: Props = $props();
  const cls = $derived(size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4");
</script>

<span
  class="inline-grid shrink-0 place-items-center text-[var(--md-on-surface)] {cls}"
  style:color={color}
  aria-label={label}
>
  {@html svg}
</span>
