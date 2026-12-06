import type { Game3DBlueprint, GameGenre3D, LightingPresetId } from "../engine3d/types";

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function requestBlueprint(
  params: {
    genre?: GameGenre3D;
    concept: string;
    engineMode?: "auto" | "3d" | "2d";
    lighting?: LightingPresetId;
    creator: string;
    mechanic?: string;
  },
  signal?: AbortSignal
): Promise<Game3DBlueprint> {
  const res = await postJson<{ blueprint: Game3DBlueprint }>("/api/forge/blueprint", params, signal);
  return res.blueprint;
}

export async function requestGameBuild(
  params: {
    blueprint: Game3DBlueprint;
    concept?: string;
    referenceSource?: string;
  },
  signal?: AbortSignal
): Promise<string> {
  const res = await postJson<{ source: string }>("/api/forge/build", params, signal);
  return res.source;
}

export async function requestGameRepair(
  params: {
    source: string;
    error: string;
    blueprint: Game3DBlueprint;
  },
  signal?: AbortSignal
): Promise<string> {
  const res = await postJson<{ source: string }>("/api/forge/repair", params, signal);
  return res.source;
}

export async function requestGameTweak(
  params: {
    source: string;
    instruction: string;
    blueprint: Game3DBlueprint;
  },
  signal?: AbortSignal
): Promise<string> {
  const res = await postJson<{ source: string }>("/api/forge/tweak", params, signal);
  return res.source;
}

export interface NanoBananaArtResponse {
  iconDataUrl: string | null;
  bannerDataUrl: string | null;
  modelUsed: string;
}

async function compressImageDataUrl(
  dataUrl: string,
  maxWidth: number,
  maxHeight: number,
  quality = 0.86
): Promise<string> {
  if (typeof window === "undefined" || !dataUrl.startsWith("data:image/")) {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL("image/webp", quality);
        if (webp.startsWith("data:image/webp") && webp.length < dataUrl.length) {
          resolve(webp);
          return;
        }
        const jpeg = canvas.toDataURL("image/jpeg", quality);
        resolve(jpeg.length < dataUrl.length ? jpeg : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export async function requestNanoBananaArt(
  params: {
    blueprint: Game3DBlueprint;
    stylePrompt?: string;
    mode?: "both" | "cover" | "icon";
    quality?: "fast" | "hd";
  },
  signal?: AbortSignal
): Promise<NanoBananaArtResponse> {
  const res = await postJson<NanoBananaArtResponse>("/api/forge/nano-banana", params, signal);
  const [iconDataUrl, bannerDataUrl] = await Promise.all([
    res.iconDataUrl ? compressImageDataUrl(res.iconDataUrl, 512, 512, 0.88) : Promise.resolve(null),
    res.bannerDataUrl ? compressImageDataUrl(res.bannerDataUrl, 1024, 576, 0.85) : Promise.resolve(null),
  ]);
  return {
    iconDataUrl,
    bannerDataUrl,
    modelUsed: res.modelUsed,
  };
}
