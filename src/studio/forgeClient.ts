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
    genre: GameGenre3D;
    concept: string;
    lighting: LightingPresetId;
    creator: string;
    mechanic: string;
  },
  signal?: AbortSignal
): Promise<Game3DBlueprint> {
  const res = await postJson<{ blueprint: Game3DBlueprint }>("/api/forge/blueprint", params, signal);
  return res.blueprint;
}

export async function requestGameBuild(
  params: {
    blueprint: Game3DBlueprint;
    referenceSource: string;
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
