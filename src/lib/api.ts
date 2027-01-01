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
export type ExitQualityLevel = "good" | "normal" | "risky";

export interface ExitInfo {
  ip: string;
  countryCode: string;
  country?: string;
  org?: string;
  asn?: string;
  ipType: ExitIpType;
  qualityScore?: number;
  qualityLevel?: ExitQualityLevel;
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

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isAuthError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 403);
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
      throw new ApiError(res.status, text || `HTTP ${res.status}`);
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

export function delayTone(delay: number | null): "good" | "warn" | "bad" | "idle" {
  if (delay === null) return "idle";
  if (delay === 0) return "bad";
  if (delay < 180) return "good";
  if (delay < 350) return "warn";
  return "bad";
}

const FLAG_PAIR_RE = /([\u{1F1E6}-\u{1F1FF}]{2})/u;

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

/** Strip NixOS makeWrapper framing (e.g. `.spotify-wrapped` → `spotify`) for display. */
export function displayProcessName(name?: string): string {
  if (!name) return "";
  if (name.startsWith(".") && name.endsWith("-wrapped") && name.length > 9) {
    return name.slice(1, -"-wrapped".length);
  }
  return name;
}

/** Resolve badge code from direct/reject literals or a Unicode flag emoji pair in the node name. */
export function inferRegion(name: string): { code: string } {
  const lower = name.toLowerCase();
  if (lower === "direct") return { code: "DIR" };
  if (lower === "reject" || lower === "reject-drop") return { code: "BLK" };
  const fromEmoji = flagEmojiToCode(name);
  if (fromEmoji) return { code: fromEmoji };
  return { code: "PX" };
}

/** Resolve the active outbound leaf name for the current mode and proxy map. */
export function resolveActiveExit(
  mode: OutboundMode | undefined,
  proxies: Record<string, ProxyEntry>,
): string {
  if (mode === "direct") return "DIRECT";
  let cur =
    mode === "global"
      ? (proxies.GLOBAL?.now ?? "GLOBAL")
      : (proxies.Proxy?.now ?? proxies.Auto?.now ?? proxies.GLOBAL?.now ?? "DIRECT");
  const seen = new Set<string>();
  while (cur && proxies[cur]?.now && !seen.has(cur)) {
    seen.add(cur);
    cur = proxies[cur].now!;
  }
  return cur;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 6000): Promise<T> {
  const ctrl = new AbortController();
  const id = window.setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(id);
  }
}

/**
 * Compute FlClash-compatible IP quality score (0-100) from real risk flags.
 * Returns empty unless vpn/proxy/tor are all explicitly reported as booleans.
 */
function scoreIpQuality(
  ipType: ExitIpType,
  risk: { is_vpn?: boolean; is_proxy?: boolean; is_tor?: boolean },
): { qualityScore?: number; qualityLevel?: ExitQualityLevel } {
  if (
    typeof risk.is_vpn !== "boolean" ||
    typeof risk.is_proxy !== "boolean" ||
    typeof risk.is_tor !== "boolean"
  ) {
    return {};
  }
  let score = 100;
  if (ipType === "hosting") score -= 25;
  if (risk.is_vpn) score -= 15;
  if (risk.is_proxy) score -= 20;
  if (risk.is_tor) score -= 70;
  score = Math.max(0, score);
  const qualityLevel: ExitQualityLevel =
    score >= 80 ? "good" : score >= 50 ? "normal" : "risky";
  return { qualityScore: score, qualityLevel };
}

/**
 * Fetch public outbound IP, country, ASN, organization, type, and risk score.
 * Primary: api.ipquery.io (HTTPS, CORS *, no-store, includes ASN & risk flags).
 * Fallback: ipwho.is (HTTPS, omits quality score since risk flags aren't returned).
 */
export async function fetchExitInfo(): Promise<ExitInfo | null> {
  try {
    const r = await fetchJsonWithTimeout<{
      ip?: string;
      isp?: { asn?: string; org?: string; isp?: string };
      location?: { country?: string; country_code?: string };
      risk?: {
        is_datacenter?: boolean;
        is_mobile?: boolean;
        is_vpn?: boolean;
        is_proxy?: boolean;
        is_tor?: boolean;
      };
    }>("https://api.ipquery.io/?format=json");
    if (r.ip) {
      const risk = r.risk ?? {};
      const ipType: ExitIpType = risk.is_datacenter
        ? "hosting"
        : risk.is_mobile
          ? "mobile"
          : typeof risk.is_datacenter === "boolean"
            ? "residential"
            : "unknown";
      return {
        ip: r.ip,
        countryCode: (r.location?.country_code || "").toUpperCase(),
        country: r.location?.country,
        org: r.isp?.org || r.isp?.isp || "",
        asn: r.isp?.asn || "",
        ipType,
        ...scoreIpQuality(ipType, risk),
      };
    }
  } catch {
    // fall through to ipwho.is
  }

  try {
    const r = await fetchJsonWithTimeout<{
      success?: boolean;
      ip?: string;
      country_code?: string;
      connection?: { asn?: number; org?: string; isp?: string; type?: string };
    }>("https://ipwho.is/");
    if (r.success !== false && r.ip) {
      const org = r.connection?.isp || r.connection?.org || "";
      const connType = (r.connection?.type || "").toLowerCase();
      const ipType: ExitIpType =
        connType === "hosting"
          ? "hosting"
          : connType === "mobile"
            ? "mobile"
            : connType === "isp"
              ? "residential"
              : "unknown";
      return {
        ip: r.ip,
        countryCode: (r.country_code || "").toUpperCase(),
        org,
        asn: r.connection?.asn ? `AS${r.connection.asn}` : "",
        ipType,
      };
    }
  } catch {
    // ignore
  }

  return null;
}
