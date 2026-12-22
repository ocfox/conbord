import type {
  ConcordConfig,
  ConnectionItem,
  ExitInfo,
  LogSample,
  ProxyEntry,
  RuleItem,
} from "./api";

export function isDemoMode(): boolean {
  return new URLSearchParams(window.location.search).get("demo") === "1";
}

export const DEMO_VERSION = "v0.1.1";

export const DEMO_CONFIG: ConcordConfig = {
  mode: "rule",
  "allow-lan": false,
  ipv6: true,
  "log-level": "info",
  "find-process-mode": "strict",
  "mixed-port": 7890,
  "tproxy-port": 7895,
  "routing-mark": 255,
  "tcp-concurrent": true,
};

export const DEMO_EXIT_INFO: ExitInfo = {
  ip: "203.0.113.42",
  countryCode: "JP",
  country: "Japan",
  org: "NURO Hikari",
  asn: "AS2519",
  ipType: "residential",
  qualityScore: 100,
  qualityLevel: "good",
};

const now = Date.now();
const ts = (offsetSec: number) => new Date(now - offsetSec * 1000).toISOString();

export const DEMO_PROXIES: Record<string, ProxyEntry> = {
  DIRECT: { name: "DIRECT", type: "Direct", history: [{ time: ts(10), delay: 6 }] },
  REJECT: { name: "REJECT", type: "Reject", history: [] },
  "🇯🇵 Tokyo 01": {
    name: "🇯🇵 Tokyo 01",
    type: "ShadowQUIC",
    udp: true,
    history: [{ time: ts(30), delay: 46 }, { time: ts(5), delay: 42 }],
  },
  "🇸🇬 Singapore 01": {
    name: "🇸🇬 Singapore 01",
    type: "ShadowQUIC",
    udp: true,
    history: [{ time: ts(5), delay: 64 }],
  },
  "🇰🇷 Seoul 01": {
    name: "🇰🇷 Seoul 01",
    type: "ShadowQUIC",
    udp: true,
    history: [{ time: ts(5), delay: 58 }],
  },
  "🇺🇸 Oregon 01": {
    name: "🇺🇸 Oregon 01",
    type: "ShadowQUIC",
    udp: true,
    history: [{ time: ts(5), delay: 142 }],
  },
  "🇩🇪 Frankfurt 01": {
    name: "🇩🇪 Frankfurt 01",
    type: "ShadowQUIC",
    udp: true,
    history: [{ time: ts(5), delay: 168 }],
  },
  "🇬🇧 London 01": {
    name: "🇬🇧 London 01",
    type: "ShadowQUIC",
    udp: true,
    history: [{ time: ts(5), delay: 176 }],
  },
  Proxy: {
    name: "Proxy",
    type: "Selector",
    now: "Auto",
    all: ["Auto", "🇯🇵 Tokyo 01", "🇸🇬 Singapore 01", "🇰🇷 Seoul 01", "🇺🇸 Oregon 01", "🇩🇪 Frankfurt 01", "🇬🇧 London 01"],
  },
  Auto: {
    name: "Auto",
    type: "Smart",
    now: "🇯🇵 Tokyo 01",
    all: ["🇯🇵 Tokyo 01", "🇸🇬 Singapore 01", "🇰🇷 Seoul 01", "🇺🇸 Oregon 01", "🇩🇪 Frankfurt 01", "🇬🇧 London 01"],
  },
  Streaming: {
    name: "Streaming",
    type: "Selector",
    now: "🇸🇬 Singapore 01",
    all: ["Proxy", "🇯🇵 Tokyo 01", "🇸🇬 Singapore 01", "🇺🇸 Oregon 01"],
  },
  AI: {
    name: "AI",
    type: "Selector",
    now: "🇺🇸 Oregon 01",
    all: ["🇺🇸 Oregon 01", "🇯🇵 Tokyo 01", "🇬🇧 London 01"],
  },
  CN: {
    name: "CN",
    type: "Selector",
    now: "DIRECT",
    all: ["DIRECT", "Proxy"],
  },
};

export const DEMO_SERVICE_DELAYS: Record<string, { delay: number; via: string }> = {
  bilibili: { delay: 5, via: "DIRECT" },
  wechat: { delay: 6, via: "DIRECT" },
  taobao: { delay: 7, via: "DIRECT" },
  github: { delay: 48, via: "Proxy" },
  cloudflare: { delay: 42, via: "Proxy" },
  youtube: { delay: 51, via: "Proxy" },
  bytedance: { delay: 9, via: "DIRECT" },
  jsdelivr: { delay: 55, via: "Proxy" },
  openai: { delay: 146, via: "Proxy" },
  gemini: { delay: 62, via: "Proxy" },
  spotify: { delay: 69, via: "Proxy" },
  tiktok: { delay: 64, via: "Proxy" },
};

export const DEMO_UP_HISTORY = [
  12000, 18000, 42000, 31000, 26000, 58000, 49000, 35000, 62000, 74000, 51000,
  38000, 29000, 44000, 69000, 54000, 41000, 33000, 47000, 64000, 58000, 42000,
  39000, 52000, 61000, 48000, 36000, 44000, 57000, 49000, 53000, 46000, 51000,
  48000, 55000, 51800,
];

export const DEMO_DOWN_HISTORY = [
  680000, 920000, 1450000, 1280000, 1100000, 1620000, 1890000, 1540000, 1210000,
  1480000, 1750000, 1630000, 1320000, 1190000, 1580000, 1940000, 2180000, 1820000,
  1490000, 1660000, 1840000, 1710000, 1390000, 1520000, 1890000, 2120000, 1960000,
  1740000, 1680000, 1810000, 2050000, 2240000, 1980000, 1860000, 2090000, 2140000,
];

export const DEMO_CONNECTIONS: ConnectionItem[] = [
  {
    id: "101",
    metadata: {
      network: "tcp",
      type: "TProxy",
      sourceIP: "192.0.2.10",
      destinationIP: "198.51.100.12",
      sourcePort: "52410",
      destinationPort: "443",
      host: "www.youtube.com",
      process: "Safari",
      destinationGeoIP: ["US"],
    },
    upload: 2411724,
    download: 96468992,
    start: ts(420),
    chains: ["🇯🇵 Tokyo 01", "Auto", "Proxy"],
    rule: "GEOSITE",
    rulePayload: "youtube",
  },
  {
    id: "102",
    metadata: {
      network: "tcp",
      type: "TProxy",
      sourceIP: "192.0.2.10",
      destinationIP: "198.51.100.24",
      sourcePort: "53108",
      destinationPort: "443",
      host: "github.com",
      process: "Chrome",
      destinationGeoIP: ["US"],
    },
    upload: 94208,
    download: 8598323,
    start: ts(185),
    chains: ["🇯🇵 Tokyo 01", "Auto", "Proxy"],
    rule: "GEOSITE",
    rulePayload: "github",
  },
  {
    id: "103",
    metadata: {
      network: "tcp",
      type: "TProxy",
      sourceIP: "192.0.2.10",
      destinationIP: "198.51.100.38",
      sourcePort: "49822",
      destinationPort: "443",
      host: "api.bilibili.com",
      process: "Bilibili",
      destinationGeoIP: ["CN"],
    },
    upload: 52428,
    download: 14680064,
    start: ts(260),
    chains: ["DIRECT", "CN"],
    rule: "GEOSITE",
    rulePayload: "cn",
  },
  {
    id: "104",
    metadata: {
      network: "tcp",
      type: "TProxy",
      sourceIP: "192.0.2.10",
      destinationIP: "198.51.100.51",
      sourcePort: "54012",
      destinationPort: "443",
      host: "audio.spotify.com",
      process: "Spotify",
      destinationGeoIP: ["SG"],
    },
    upload: 38000,
    download: 45980000,
    start: ts(920),
    chains: ["🇸🇬 Singapore 01", "Streaming"],
    rule: "DOMAIN-SUFFIX",
    rulePayload: "spotify.com",
  },
  {
    id: "105",
    metadata: {
      network: "udp",
      type: "TProxy",
      sourceIP: "192.0.2.10",
      destinationIP: "198.51.100.77",
      sourcePort: "55194",
      destinationPort: "443",
      host: "chat.openai.com",
      process: "Firefox",
      destinationGeoIP: ["US"],
    },
    upload: 420000,
    download: 3145728,
    start: ts(110),
    chains: ["🇺🇸 Oregon 01", "AI"],
    rule: "DOMAIN-SUFFIX",
    rulePayload: "openai.com",
  },
];

export const DEMO_CLOSED_CONNECTIONS: ConnectionItem[] = [
  {
    id: "98",
    metadata: {
      network: "tcp",
      type: "TProxy",
      sourceIP: "192.0.2.10",
      destinationIP: "198.51.100.90",
      sourcePort: "51002",
      destinationPort: "443",
      host: "cdn.jsdelivr.net",
      process: "curl",
      destinationGeoIP: ["DE"],
    },
    upload: 1840,
    download: 620400,
    start: ts(640),
    chains: ["🇯🇵 Tokyo 01", "Auto", "Proxy"],
    rule: "MATCH",
    rulePayload: "",
  },
];

export const DEMO_RULES: RuleItem[] = [
  { index: 0, type: "DST-PORT", payload: "53", proxy: "dns-out", extra: { hitCount: 1420 } },
  { index: 1, type: "GEOSITE", payload: "private", proxy: "DIRECT", extra: { hitCount: 84 } },
  { index: 2, type: "GEOSITE", payload: "cn", proxy: "DIRECT", extra: { hitCount: 612 } },
  { index: 3, type: "DOMAIN-SUFFIX", payload: "openai.com", proxy: "AI", extra: { hitCount: 129 } },
  { index: 4, type: "DOMAIN-SUFFIX", payload: "spotify.com", proxy: "Streaming", extra: { hitCount: 248 } },
  { index: 5, type: "MATCH", payload: "", proxy: "Proxy", extra: { hitCount: 894 } },
];

export const DEMO_LOGS: LogSample[] = [
  { id: 1, time: "01:02:14", type: "info", payload: "[TCP] 192.0.2.10:52410 --> www.youtube.com:443 match GEOSITE(youtube) using Proxy[Auto[Tokyo 01]]" },
  { id: 2, time: "01:02:12", type: "info", payload: "[TCP] 192.0.2.10:49822 --> api.bilibili.com:443 match GEOSITE(cn) using DIRECT" },
  { id: 3, time: "01:02:09", type: "info", payload: "[UDP] 192.0.2.10:55194 --> chat.openai.com:443 match DOMAIN-SUFFIX(openai.com) using AI[Oregon 01]" },
];
