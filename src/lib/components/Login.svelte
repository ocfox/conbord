<script lang="ts">
  import {
    AlertCircle,
    ChevronDown,
    Eye,
    EyeOff,
    KeyRound,
    Monitor,
    Moon,
    Sun,
  } from "@lucide/svelte";
  import { type ApiSettings } from "../api";
  import { type Dict, type Lang } from "../i18n";
  import { COOKIE_9_PATH, type ThemeMode } from "../md3";
  import { elasticPress, ripple } from "../actions";
  import CookieBackdrop from "./CookieBackdrop.svelte";
  import SegmentedControl from "./SegmentedControl.svelte";

  interface Props {
    t: Dict;
    lang: Lang;
    onChangeLang: (l: Lang) => void;
    theme: ThemeMode;
    onChangeTheme: (t: ThemeMode) => void;
    settings: ApiSettings;
    errorKind: "invalid" | "unreachable" | null;
    submitting: boolean;
    onSubmit: (next: ApiSettings) => void;
  }

  let {
    t,
    lang,
    onChangeLang,
    theme,
    onChangeTheme,
    settings,
    errorKind,
    submitting,
    onSubmit,
  }: Props = $props();

  const uid = $props.id();
  const secretId = `${uid}-secret`;
  const baseUrlId = `${uid}-base`;
  const errorId = `${uid}-error`;

  let secret = $state("");
  let baseUrl = $state("");
  let showSecret = $state(false);
  let showAdvanced = $state(false);
  let initialized = false;
  let secretInputEl: HTMLInputElement | undefined = $state();

  $effect(() => {
    if (initialized) return;
    initialized = true;
    secret = settings.secret;
    baseUrl = settings.baseUrl;
    showAdvanced = Boolean(settings.baseUrl.trim());
    queueMicrotask(() => secretInputEl?.focus());
  });

  $effect(() => {
    if (errorKind === "unreachable") {
      showAdvanced = true;
    }
  });

  const errorMessage = $derived(
    errorKind === "invalid"
      ? t.loginInvalidSecret
      : errorKind === "unreachable"
        ? t.loginUnreachable
        : null,
  );

  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (submitting) return;
    onSubmit({
      baseUrl: baseUrl.trim(),
      secret: secret.trim(),
    });
  }
</script>

{#snippet sunIcon()}<Sun class="h-3.5 w-3.5" />{/snippet}
{#snippet moonIcon()}<Moon class="h-3.5 w-3.5" />{/snippet}
{#snippet autoIcon()}<Monitor class="h-3.5 w-3.5" />{/snippet}

<div class="relative flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-[var(--md-canvas)] text-[var(--md-on-surface)]">
  <header class="relative z-10 flex w-full items-center justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top,0px)+1rem)] sm:px-6">
    <div class="inline-flex items-center gap-2">
      <span class="text-[15px] font-bold tracking-[-0.015em] text-[var(--md-on-surface)]">
        conbord
      </span>
      <span class="md-chip md-chip-secondary">{t.loginRequiredHint}</span>
    </div>

    <div class="flex flex-wrap items-center justify-end gap-2">
      <div class="hidden sm:block">
        <SegmentedControl
          compact
          ariaLabel={t.language}
          value={lang}
          onchange={onChangeLang}
          options={[
            { value: "en", label: "EN" },
            { value: "zh", label: "中文" },
            { value: "ja", label: "日本語" },
          ]}
        />
      </div>
      <SegmentedControl
        compact
        ariaLabel={t.themeMode}
        value={theme}
        onchange={onChangeTheme}
        options={[
          { value: "light", label: t.light, icon: sunIcon },
          { value: "dark", label: t.dark, icon: moonIcon },
          { value: "system", label: t.auto, icon: autoIcon },
        ]}
      />
    </div>
  </header>

  <main class="relative z-10 flex flex-1 items-center justify-center px-4 py-8 pb-[calc(env(safe-area-inset-bottom,0px)+2rem)]">
    <div class="md-card md-modal-enter relative w-full max-w-[408px] overflow-hidden p-7 sm:p-8">
      <CookieBackdrop running={submitting} />

      <div class="relative z-10 flex flex-col gap-6">
        <div class="flex flex-col gap-3">
          <div class="relative grid h-14 w-14 place-items-center text-[var(--md-primary-container)]">
            <svg viewBox="0 0 1 1" aria-hidden="true" class="h-14 w-14 overflow-visible">
              <path d={COOKIE_9_PATH} fill="currentColor" />
            </svg>
            <KeyRound
              class="absolute h-6 w-6 text-[var(--md-on-primary-container)]"
              strokeWidth={2.2}
            />
          </div>
          <div class="flex flex-col gap-1">
            <h1 class="text-[24px] leading-[30px] font-bold tracking-[-0.025em] text-[var(--md-on-surface)]">
              {t.loginTitle}
            </h1>
            <p class="text-[13.5px] leading-[20px] text-[var(--md-on-surface-muted)]">
              {t.loginSubtitle}
            </p>
          </div>
        </div>

        <form onsubmit={handleSubmit} class="flex flex-col gap-4">
          <div class="flex flex-col gap-1.5">
            <label
              for={secretId}
              class="text-[12.5px] font-semibold text-[var(--md-on-surface-muted)]"
            >
              {t.loginSecret}
            </label>
            <div class="relative flex items-center">
              <input
                bind:this={secretInputEl}
                id={secretId}
                type={showSecret ? "text" : "password"}
                bind:value={secret}
                autocomplete="current-password"
                spellcheck="false"
                placeholder={t.loginSecretPlaceholder}
                aria-invalid={errorKind === "invalid" ? "true" : undefined}
                aria-describedby={errorMessage ? errorId : undefined}
                class="md-focus w-full rounded-[16px] bg-[var(--md-surface-high)] py-3 pr-11 pl-4 text-[14px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-muted)]/60"
              />
              <button
                type="button"
                onclick={() => (showSecret = !showSecret)}
                {@attach ripple}
                aria-label={showSecret ? t.loginHideSecret : t.loginShowSecret}
                title={showSecret ? t.loginHideSecret : t.loginShowSecret}
                class="md-state md-focus absolute right-1.5 grid h-8 w-8 cursor-pointer place-items-center rounded-full border-none bg-transparent text-[var(--md-on-surface-muted)]"
              >
                {#if showSecret}
                  <EyeOff class="h-4 w-4" />
                {:else}
                  <Eye class="h-4 w-4" />
                {/if}
              </button>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <button
              type="button"
              onclick={() => (showAdvanced = !showAdvanced)}
              aria-expanded={showAdvanced}
              aria-controls={baseUrlId}
              class="md-focus inline-flex w-fit cursor-pointer items-center gap-1 rounded-full border-none bg-transparent px-1 py-0.5 text-[12px] font-semibold text-[var(--md-on-surface-muted)] transition-colors duration-[var(--md-motion-effects-fast-dur)] [transition-timing-function:var(--md-motion-effects-fast)] hover:text-[var(--md-on-surface)]"
            >
              <ChevronDown
                class="h-3.5 w-3.5 transition-transform duration-[var(--md-motion-spatial-fast-dur)] [transition-timing-function:var(--md-motion-spatial-fast)] {showAdvanced
                  ? 'rotate-180'
                  : 'rotate-0'}"
              />
              {t.loginAdvanced}
            </button>

            {#if showAdvanced}
              <div class="md-page-enter flex flex-col gap-1.5">
                <label
                  for={baseUrlId}
                  class="text-[12px] font-medium text-[var(--md-on-surface-muted)]"
                >
                  {t.apiBaseUrl}
                </label>
                <input
                  id={baseUrlId}
                  type="url"
                  bind:value={baseUrl}
                  spellcheck="false"
                  placeholder="http://127.0.0.1:9090"
                  class="md-focus w-full rounded-[16px] bg-[var(--md-surface-high)] px-4 py-2.5 text-[13.5px] text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-muted)]/60"
                />
              </div>
            {/if}
          </div>

          {#if errorMessage}
            <div
              id={errorId}
              role="alert"
              class="md-page-enter flex items-start gap-2.5 rounded-[16px] bg-[var(--md-danger-container)] px-3.5 py-2.5 text-[12.5px] leading-[18px] font-medium text-[var(--md-on-danger-container)]"
            >
              <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          {/if}

          <button
            type="submit"
            disabled={submitting}
            {@attach ripple}
            {@attach elasticPress}
            class="md-state md-focus-on-primary mt-1 inline-flex h-[46px] w-full cursor-pointer items-center justify-center rounded-full border-none bg-[var(--md-primary)] px-6 text-[14px] font-semibold text-[var(--md-on-primary)] disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? t.loginConnecting : t.loginSubmit}
          </button>
        </form>

        <div class="flex justify-center sm:hidden">
          <SegmentedControl
            compact
            ariaLabel={t.language}
            value={lang}
            onchange={onChangeLang}
            options={[
              { value: "en", label: "EN" },
              { value: "zh", label: "中文" },
              { value: "ja", label: "日本語" },
            ]}
          />
        </div>
      </div>
    </div>
  </main>
</div>
