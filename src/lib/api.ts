export type OutboundMode = "rule" | "global" | "direct";
export type FindProcessMode = "always" | "strict" | "off";
export type LogLevel = "debug" | "info" | "warning" | "error" | "silent";

export interface ProxyDelayEntry {
  time: string;
  delay: number;
}

export interface ProxyEntry {
  name: string;
  type: string;
  udp?: boolean;
  history?: ProxyDelayEntry[];
  now?: string;
  all?: string[];
  fixed?: string;
  hidden?: boolean;
}

export interface ProxiesResponse {
  proxies: Record<string, ProxyEntry>;
}

export interface ConnectionMetadata {
  network: string;
  type: string;
  sourceIP: string;
  destinationIP: string;
  sourcePort: string;
  destinationPort: string;
  inboundName?: string;
  inboundUser?: string;
  host: string;
  sniffHost?: string;
  process: string;
  processPath?: string;
  remoteDestination?: string;
  destinationGeoIP?: string[] | null;
}

export interface ConnectionItem {
  id: string;
  metadata: ConnectionMetadata;
  upload: number;
  download: number;
  start: string;
  chains: string[];
  rule: string;
  rulePayload: string;
}

export interface ConnectionsSnapshot {
  downloadTotal: number;
  uploadTotal: number;
  connections: ConnectionItem[] | null;
}

export interface TrafficSample {
  up: number;
  down: number;
}

export interface MemorySample {
  inuse: number;
  oslimit: number;
}

export interface LogSample {
  id: number;
  time: string;
  type: string;
  payload: string;
}

export interface ConcordConfig {
  mode: OutboundMode;
  "allow-lan": boolean;
  ipv6: boolean;
  "log-level": LogLevel;
  "find-process-mode"?: FindProcessMode;
  "mixed-port": number;
  "tproxy-port": number;
  "routing-mark": number;
  sniffing?: boolean;
  "tcp-concurrent"?: boolean;
  "unified-delay"?: boolean;
}

export interface RuleItem {
  index?: number;
  type: string;
  payload: string;
  proxy: string;
  extra?: {
    disabled?: boolean;
    hitCount?: number;
    hitAt?: string;
    missCount?: number;
  };
}

export interface RuleProvider {
  name: string;
  type: string;
  behavior: string;
  format?: string;
  ruleCount: number;
  updatedAt: string;
}

export interface DnsAnswer {
  name: string;
  type: number;
  TTL: number;
  data: string;
}

export interface DnsResponse {
  Status: number;
  Question?: { Name: string; Qtype: number }[];
  Answer?: DnsAnswer[];
}

export interface ApiSettings {
  baseUrl: string;
  secret: string;
}

export type ExitIpType = "hosting" | "residential" | "mobile" | "unknown";

export interface ExitInfo {
  ip: string;
  countryCode: string;
  country?: string;
  org?: string;
  ipType: ExitIpType;
}

const STORAGE_KEY = "conbord.api";

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ApiSettings>;
      return {
        baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : "",
        secret: typeof parsed.secret === "string" ? parsed.secret : "",
      };
    }
  } catch {
    // ignore storage errors
  }
  return { baseUrl: "", secret: "" };
}

export function saveApiSettings(settings: ApiSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function normalizeBase(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

export function wsUrl(path: string, settings: ApiSettings): string {
  const base = normalizeBase(settings.baseUrl);
  const origin = base || window.location.origin;
  const proto = origin.startsWith("https") ? "wss://" : "ws://";
  const host = origin.replace(/^https?:\/\//, "");
  const [pathname, existingQuery] = path.split("?");
  const q = new URLSearchParams(existingQuery ?? "");
  if (settings.secret) q.set("token", settings.secret);
  const qs = q.toString();
  return `${proto}${host}${pathname}${qs ? `?${qs}` : ""}`;
}

export function apiFetch<T>(
  path: string,
  settings: ApiSettings,
  init?: RequestInit,
): Promise<T> {
  const base = normalizeBase(settings.baseUrl);
  const headers = new Headers(init?.headers);
  if (settings.secret) headers.set("Authorization", `Bearer ${settings.secret}`);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(`${base}${path}`, { ...init, headers }).then(async (res) => {
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(text || `HTTP ${res.status}`);
    }
    if (res.status === 204) return undefined as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  });
}

export function getLatestDelay(proxy?: ProxyEntry): number | null {
  if (!proxy?.history?.length) return null;
  const last = proxy.history[proxy.history.length - 1];
  return typeof last.delay === "number" ? last.delay : null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let val = bytes;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i += 1;
  }
  return `${val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1)} ${units[i]}`;
}

export function formatRateParts(bytesPerSec: number): {
  value: string;
  unit: string;
} {
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) {
    return { value: "0", unit: "B/s" };
  }
  const units = ["B/s", "KB/s", "MB/s", "GB/s"];
  let val = bytesPerSec;
  let i = 0;
  while (val >= 1024 && i < units.length - 1) {
    val /= 1024;
    i += 1;
  }
  return {
    value: val >= 100 || i === 0 ? val.toFixed(0) : val.toFixed(1),
    unit: units[i],
  };
}

export function formatUptime(startMs: number, nowMs: number): string {
  const sec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function delayTone(delay: number | null): "good" | "warn" | "bad" | "idle" {
  if (delay === null) return "idle";
  if (delay === 0) return "bad";
  if (delay < 180) return "good";
  if (delay < 350) return "warn";
  return "bad";
}

const FLAG_PAIR_RE = /([\u{1F1E6}-\u{1F1FF}]{2})/u;

const REGION_PATTERNS: [RegExp, string][] = [
  [/\b(hk|hkg|hong\s*kong)\b|香港/i, "HK"],
  [/\b(tw|tpe|taiwan|taipei)\b|台湾|台北/i, "TW"],
  [/\b(jp|tyo|tokyo|osaka|japan)\b|日本|东京|大阪/i, "JP"],
  [/\b(sg|sin|singapore)\b|新加坡/i, "SG"],
  [/\b(kr|sel|seoul|korea)\b|韩国|首尔/i, "KR"],
  [/\b(us|usa|united\s*states|los\s*angeles|san\s*jose|seattle|new\s*york|oregon)\b|美国/i, "US"],
  [/\b(gb|uk|london|britain)\b|英国|伦敦/i, "GB"],
  [/\b(de|fra|frankfurt|germany)\b|德国|法兰克福/i, "DE"],
  [/\b(nl|ams|amsterdam|netherlands)\b|荷兰/i, "NL"],
  [/\b(fr|par|paris|france)\b|法国|巴黎/i, "FR"],
  [/\b(ca|canada|toronto|vancouver|montreal)\b|加拿大/i, "CA"],
  [/\b(au|syd|sydney|australia)\b|澳大利亚|悉尼/i, "AU"],
  [/\b(cn|china|beijing|shanghai|shenzhen)\b|中国/i, "CN"],
];

/** Convert a regional indicator flag emoji pair (e.g. 🇯🇵) to ISO-2 code ("JP"). */
function flagEmojiToCode(text: string): string | null {
  const m = text.match(FLAG_PAIR_RE);
  if (!m) return null;
  const pts = Array.from(m[1], (ch) => ch.codePointAt(0)! - 0x1f1e6 + 65);
  if (pts.length === 2 && pts.every((p) => p >= 65 && p <= 90)) {
    return String.fromCharCode(pts[0], pts[1]);
  }
  return null;
}

/** Public-safe region badge inference using only standard flags, ISO codes, and city names. */
export function inferRegion(name: string): { code: string } {
  const lower = name.toLowerCase();
  if (lower === "direct") return { code: "DIR" };
  if (lower === "reject" || lower === "reject-drop") return { code: "BLK" };
  const fromEmoji = flagEmojiToCode(name);
  if (fromEmoji) return { code: fromEmoji };
  for (const [re, code] of REGION_PATTERNS) {
    if (re.test(name)) return { code };
  }
  return { code: "PX" };
}

const HOSTING_HINTS =
  /\b(amazon|aws|google cloud|gcp|microsoft|azure|digitalocean|linode|akamai|vultr|hetzner|ovh|oracle|cloudflare|alibaba|aliyun|tencent|choopa|datacamp|m247|contabo|leaseweb|hostinger|racknerd|bandwagon|data\s*services|hosting|datacenter|cloud)\b/i;

function guessTypeFromOrg(org?: string): ExitIpType {
  if (!org) return "unknown";
  if (HOSTING_HINTS.test(org)) return "hosting";
  return "unknown";
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T> {
  const ctrl = new AbortController();
  const id = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(id);
  }
}

/**
 * Fetch public outbound IP, country, organization, and hosting/residential hint.
 * Uses keyless public APIs (same sources as FlClash) and fails softly if blocked.
 */
export async function fetchExitInfo(): Promise<ExitInfo | null> {
  // Over HTTP, ip-api.com gives accurate hosting/mobile flags in a single request.
  if (window.location.protocol === "http:") {
    try {
      const r = await fetchJsonWithTimeout<{
        status: string;
        query: string;
        countryCode?: string;
        org?: string;
        isp?: string;
        hosting?: boolean;
        mobile?: boolean;
      }>("http://ip-api.com/json/?fields=status,countryCode,org,isp,hosting,mobile,query");
      if (r.status === "success" && r.query) {
        const org = r.org || r.isp || "";
        const ipType: ExitIpType = r.hosting
          ? "hosting"
          : r.mobile
            ? "mobile"
            : r.hosting === false
              ? "residential"
              : guessTypeFromOrg(org);
        return {
          ip: r.query,
          countryCode: (r.countryCode || "").toUpperCase(),
          org,
          ipType,
        };
      }
    } catch {
      // fall through to HTTPS APIs
    }
  }

  try {
    const r = await fetchJsonWithTimeout<{
      ip?: string;
      country?: string;
      company?: string;
      asn?: string;
    }>("https://api.ipapi.is/");
    if (r.ip) {
      const org = r.company || r.asn || "";
      return {
        ip: r.ip,
        countryCode: "",
        country: r.country,
        org,
        ipType: guessTypeFromOrg(org),
      };
    }
  } catch {
    // fall through
  }

  try {
    const r = await fetchJsonWithTimeout<{
      success?: boolean;
      ip?: string;
      country_code?: string;
      connection?: { org?: string; isp?: string };
    }>("https://ipwho.is/");
    if (r.success !== false && r.ip) {
      const org = r.connection?.isp || r.connection?.org || "";
      return {
        ip: r.ip,
        countryCode: (r.country_code || "").toUpperCase(),
        org,
        ipType: guessTypeFromOrg(org),
      };
    }
  } catch {
    // ignore
  }

  return null;
}
