<script lang="ts">
  interface Props {
    code: string;
    size?: "xs" | "sm" | "md";
  }

  let { code, size = "sm" }: Props = $props();

  // Lazy-load only ISO-2 country SVG flags from MIT circle-flags (offline, zero WebGL, zero bloat).
  const FLAG_MODULES = import.meta.glob<string>(
    "/node_modules/circle-flags/flags/??.svg",
    { query: "?url", import: "default" },
  );

  let flagUrl = $state<string | null>(null);

  const nonCountryCodes = new Set(["PX", "DIR", "BLK", "XX"]);
  const isoCode = $derived(code.toLowerCase());
  const isFlag = $derived(
    /^[a-z]{2}$/.test(isoCode) && !nonCountryCodes.has(code.toUpperCase()),
  );

  $effect(() => {
    const key = `/node_modules/circle-flags/flags/${isoCode}.svg`;
    const loader = isFlag ? FLAG_MODULES[key] : undefined;
    if (!loader) {
      flagUrl = null;
      return;
    }
    let cancelled = false;
    loader()
      .then((url) => {
        if (!cancelled) flagUrl = url;
      })
      .catch(() => {
        if (!cancelled) flagUrl = null;
      });
    return () => {
      cancelled = true;
    };
  });

  const sizeCls = $derived(
    size === "md"
      ? "h-12 w-12 text-[13px]"
      : size === "xs"
        ? "h-10 w-10 text-[12px]"
        : "h-8 w-8 text-[11px]",
  );
  const pillRadius = $derived(
    size === "md" ? "rounded-[14px]" : "rounded-[10px]",
  );
</script>

{#if flagUrl}
  <img
    src={flagUrl}
    alt={code.toUpperCase()}
    class="inline-block shrink-0 rounded-full object-cover {sizeCls}"
    draggable="false"
  />
{:else}
  <span
    class="inline-grid shrink-0 place-items-center bg-[var(--md-surface-high)] font-bold tracking-wide text-[var(--md-on-surface-muted)] {sizeCls} {pillRadius}"
  >
    {code}
  </span>
{/if}
