import bilibiliSvg from "../assets/services/bilibili.svg?raw";
import bytedanceSvg from "../assets/services/bytedance.svg?raw";
import cloudflareSvg from "../assets/services/cloudflare.svg?raw";
import geminiSvg from "../assets/services/gemini.svg?raw";
import githubSvg from "../assets/services/github.svg?raw";
import jsdelivrSvg from "../assets/services/jsdelivr.svg?raw";
import openaiSvg from "../assets/services/openai.svg?raw";
import spotifySvg from "../assets/services/spotify.svg?raw";
import taobaoSvg from "../assets/services/taobao.svg?raw";
import tiktokSvg from "../assets/services/tiktok.svg?raw";
import wechatSvg from "../assets/services/wechat.svg?raw";
import youtubeSvg from "../assets/services/youtube.svg?raw";
import { type Lang } from "./i18n";

export type ServiceId =
  | "bytedance"
  | "bilibili"
  | "wechat"
  | "taobao"
  | "github"
  | "jsdelivr"
  | "cloudflare"
  | "youtube"
  | "openai"
  | "gemini"
  | "spotify"
  | "tiktok";

export interface ServiceDef {
  id: ServiceId;
  label: string;
  labelZh?: string;
  labelJa?: string;
  url: string;
  svg: string;
  /** Official brand color; omit to inherit currentColor for dark/light contrast. */
  color?: string;
  /** Domestic sites probe DIRECT in rule mode. */
  directInRuleMode?: boolean;
  /** Optional proxy group to probe through in rule mode (e.g. "AI", "Spotify"). */
  group?: string;
}

export function serviceLabel(svc: ServiceDef, lang: Lang): string {
  if (lang === "zh" && svc.labelZh) return svc.labelZh;
  if (lang === "ja" && svc.labelJa) return svc.labelJa;
  return svc.label;
}

/** CC0 Simple Icons 13.0.0 marks — zero GPL, works completely offline. */
export const ALL_SERVICES: ServiceDef[] = [
  // Domestic (DIRECT in rule mode)
  {
    id: "bilibili",
    label: "Bilibili",
    url: "https://i0.hdslb.com/bfs/static/jinkela/long/images/favicon.ico",
    svg: bilibiliSvg,
    color: "#FB7299",
    directInRuleMode: true,
  },
  {
    id: "wechat",
    label: "WeChat",
    labelZh: "微信",
    labelJa: "WeChat",
    url: "https://res.wx.qq.com/a/wx_fed/assets/res/NTI4MWU5.ico",
    svg: wechatSvg,
    color: "#07C160",
    directInRuleMode: true,
  },
  {
    id: "taobao",
    label: "Taobao",
    labelZh: "淘宝",
    labelJa: "淘宝",
    url: "https://img.alicdn.com/tfs/TB1_ZXuNcfpK1RjSZFOXXa6nFXa-32-32.ico",
    svg: taobaoSvg,
    color: "#FF5000",
    directInRuleMode: true,
  },
  {
    id: "bytedance",
    label: "ByteDance",
    labelZh: "字节跳动",
    labelJa: "ByteDance",
    url: "https://lf1-cdn-tos.bytegoofy.com/goofy/ies/douyin_web/public/favicon.ico",
    svg: bytedanceSvg,
    color: "#3C8CE7",
    directInRuleMode: true,
  },
  // Global (Proxy/GLOBAL in rule mode)
  {
    id: "github",
    label: "GitHub",
    url: "https://github.com/robots.txt",
    svg: githubSvg,
  },
  {
    id: "cloudflare",
    label: "Cloudflare",
    url: "https://cp.cloudflare.com/generate_204",
    svg: cloudflareSvg,
    color: "#F38020",
  },
  {
    id: "youtube",
    label: "YouTube",
    url: "https://www.youtube.com/generate_204",
    svg: youtubeSvg,
    color: "#FF0000",
  },
  {
    id: "jsdelivr",
    label: "jsDelivr",
    url: "https://cdn.jsdelivr.net/gh/jquery/jquery@3.7.1/package.json",
    svg: jsdelivrSvg,
    color: "#E84D3D",
  },
  {
    id: "openai",
    label: "OpenAI",
    url: "https://api.openai.com/v1/models",
    svg: openaiSvg,
    color: "#10A37F",
    group: "AI",
  },
  {
    id: "gemini",
    label: "Gemini",
    url: "https://gemini.google.com/robots.txt",
    svg: geminiSvg,
    color: "#4E7FF6",
    group: "AI",
  },
  {
    id: "spotify",
    label: "Spotify",
    url: "https://open.spotify.com/robots.txt",
    svg: spotifySvg,
    color: "#1DB954",
    group: "Spotify",
  },
  {
    id: "tiktok",
    label: "TikTok",
    url: "https://www.tiktok.com/robots.txt",
    svg: tiktokSvg,
  },
];

export const DEFAULT_SERVICE_IDS: ServiceId[] = [
  "bilibili",
  "wechat",
  "taobao",
  "github",
  "cloudflare",
  "youtube",
];

const STORAGE_KEY = "conbord.services.v2";

export function loadEnabledServices(): ServiceId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((id): id is ServiceId =>
          ALL_SERVICES.some((s) => s.id === id),
        );
        if (valid.length > 0) return valid;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [...DEFAULT_SERVICE_IDS];
}

export function saveEnabledServices(ids: ServiceId[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}
