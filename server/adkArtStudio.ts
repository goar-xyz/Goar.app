import { GoogleGenAI } from "@google/genai";
import {
  FunctionTool,
  Gemini,
  InMemoryRunner,
  LlmAgent,
  SequentialAgent,
  stringifyContent,
} from "@google/adk";
import { z } from "zod";
import type {
  DecalFrameId,
  DecalPatternId,
  DecalSymbolId,
  Game3DBlueprint,
  GameArtDirection,
  GameDecalConfig,
  LightingPresetId,
} from "../src/engine3d/types";

export type NanoBananaQuality = "fast" | "hd";

const TEXT_MODEL_ID = "gemini-4-hydrogen";
const NANO_BANANA_FAST_MODEL = "gemini-3.1-flash-lite-image";
const NANO_BANANA_HD_MODEL = "gemini-nano-banana-2.1";

const VALID_SYMBOLS: readonly DecalSymbolId[] = [
  "cyber-wolf",
  "turbo-wing",
  "mecha-skull",
  "nova-star",
  "dragon-crest",
  "laser-reticle",
  "crown-shield",
  "lightning-bolt",
  "cobra-fang",
  "orbital-ring",
];

const VALID_PATTERNS: readonly DecalPatternId[] = [
  "neon-grid",
  "hazard-stripe",
  "carbon-hex",
  "sunburst",
  "cyber-circuit",
  "topographical",
];

const VALID_FRAMES: readonly DecalFrameId[] = [
  "squircle-metallic",
  "hex-armor",
  "arcade-crest",
  "neon-ring",
];

const VALID_LIGHTING: readonly LightingPresetId[] = [
  "golden-dusk",
  "emerald-ruins",
  "deep-orbital",
  "alpine-twilight",
];

export interface AdkArtStudioInput {
  apiKey: string;
  concept?: string;
  blueprint: Partial<Game3DBlueprint>;
  stylePrompt?: string;
  quality?: NanoBananaQuality;
  generateBanner?: boolean;
}

export interface AdkArtStudioResult {
  decal: GameDecalConfig;
  artDirection: GameArtDirection;
  lightingRecommendation: LightingPresetId;
  iconDataUrl: string | null;
  bannerDataUrl: string | null;
  modelUsed: string;
  adkTrace: string[];
}

function createGenAiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export function resolveNanoBananaModel(quality: NanoBananaQuality = "fast"): string {
  return quality === "hd" ? NANO_BANANA_HD_MODEL : NANO_BANANA_FAST_MODEL;
}

/**
 * Generates bespoke game artwork using Google's Nano Banana image generation models
 * (`gemini-3.1-flash-lite-image` by default, or `gemini-nano-banana-2.1` for HD 1K).
 */
export async function generateNanoBananaImage(params: {
  apiKey: string;
  prompt: string;
  aspectRatio: "1:1" | "16:9";
  quality?: NanoBananaQuality;
}): Promise<{ dataUrl: string; mimeType: string; model: string }> {
  const ai = createGenAiClient(params.apiKey);
  const quality = params.quality === "hd" ? "hd" : "fast";
  const model = resolveNanoBananaModel(quality);

  const imageConfig: { aspectRatio: "1:1" | "16:9"; imageSize?: "1K" } = {
    aspectRatio: params.aspectRatio,
  };
  if (quality === "hd") {
    imageConfig.imageSize = "1K";
  }

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [{ text: params.prompt }],
    },
    config: {
      imageConfig,
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      const mimeType = part.inlineData.mimeType || "image/png";
      return {
        dataUrl: `data:${mimeType};base64,${part.inlineData.data}`,
        mimeType,
        model,
      };
    }
  }

  throw new Error(`Nano Banana (${model}) did not return inline image data.`);
}

function extractFirstJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return null;

  const fenced = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)```/i);
  const candidate = fenced && fenced[1] ? fenced[1].trim() : trimmed;

  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function sanitizeHex(value: unknown, fallback: string): string {
  if (typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
}

function deriveBadgeMonogram(title: string): string {
  const words = (title || "Player One")
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "P1";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 3)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function buildFallbackIconPrompt(
  blueprint: Partial<Game3DBlueprint>,
  stylePrompt: string,
  primaryHex: string,
  accentHex: string
): string {
  const title = blueprint.title || "3D Arcade Game";
  const hero = blueprint.heroName || blueprint.heroSpec || "sleek futuristic 3D vehicle";
  const world = blueprint.worldSpec || "atmospheric neon 3D arena";
  return [
    `High-craft mobile game app store icon artwork for "${title}".`,
    `Centerpiece: iconic, bold stylized 3D emblem render of ${hero} set against ${world}.`,
    stylePrompt ? `Art direction & vibe: ${stylePrompt}.` : "",
    `Color palette dominated by ${primaryHex} and ${accentHex} with dramatic studio rim lighting, metallic clearcoat reflections, crisp silhouette readable at small sizes, dark obsidian vignette edges.`,
    `Zero text, zero letters, zero watermarks, zero UI buttons, square centered composition.`,
  ]
    .filter(Boolean)
    .join(" ");
}

function buildFallbackBannerPrompt(
  blueprint: Partial<Game3DBlueprint>,
  stylePrompt: string,
  primaryHex: string,
  accentHex: string
): string {
  const title = blueprint.title || "3D Arcade Game";
  const hero = blueprint.heroName || blueprint.heroSpec || "sleek futuristic 3D hero";
  const world = blueprint.worldSpec || "cinematic atmospheric 3D world";
  return [
    `Cinematic AAA widescreen 16:9 key art banner illustration for the 3D game "${title}".`,
    `Dynamic wide-angle action shot featuring ${hero} moving through ${world}.`,
    stylePrompt ? `Visual style direction: ${stylePrompt}.` : "",
    `Palette accents of ${primaryHex} and ${accentHex}, volumetric golden/neon atmospheric perspective, crisp studio lighting, ultra-detailed stylized 3D render aesthetic.`,
    `No text, no logos, no letters, no UI overlays, no watermarks.`,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * Orchestrates a multi-agent Google ADK (`@google/adk`) Art Direction & Nano Banana
 * Asset Production pipeline:
 *   1. `ArtDirectionAgent` (`LlmAgent`) authors a cohesive visual styling spec, 3D PBR
 *      material cues, decal livery palette, and bespoke Nano Banana prompts.
 *   2. `NanoBananaArtistAgent` (`LlmAgent` with ADK `FunctionTool`s) executes Nano Banana
 *      image generation for the 1:1 mobile app icon/crest and 16:9 stadium key art banner.
 *   3. Executed as a `SequentialAgent` inside `InMemoryRunner`.
 */
export async function runAdkArtDirectionStudio(
  input: AdkArtStudioInput
): Promise<AdkArtStudioResult> {
  const quality: NanoBananaQuality = input.quality === "hd" ? "hd" : "fast";
  const generateBanner = input.generateBanner !== false;
  const modelUsed = resolveNanoBananaModel(quality);
  const adkTrace: string[] = [];

  // Invocation-scoped artifact store so multi-hundred-KB base64 image strings never bloat LLM tokens
  const artifacts: {
    iconDataUrl: string | null;
    bannerDataUrl: string | null;
    iconPromptUsed: string;
    bannerPromptUsed: string;
  } = {
    iconDataUrl: null,
    bannerDataUrl: null,
    iconPromptUsed: "",
    bannerPromptUsed: "",
  };

  const generateIconTool = new FunctionTool({
    name: "generate_nano_banana_icon",
    description:
      "Generates a bespoke 1:1 square mobile app icon and 3D hero crest artwork using Nano Banana. Always call this once with a rich, text-free visual prompt.",
    parameters: z.object({
      prompt: z
        .string()
        .describe(
          "Detailed visual prompt for the 1:1 game app icon / emblem artwork. Must specify subject, lighting, materials, palette, and explicitly exclude text."
        ),
    }),
    execute: async ({ prompt }) => {
      try {
        artifacts.iconPromptUsed = prompt;
        const img = await generateNanoBananaImage({
          apiKey: input.apiKey,
          prompt,
          aspectRatio: "1:1",
          quality,
        });
        artifacts.iconDataUrl = img.dataUrl;
        adkTrace.push(`NanoBananaIconTool(${img.model}): generated 1:1 icon artwork`);
        return {
          status: "success",
          assetKey: "icon",
          model: img.model,
          mimeType: img.mimeType,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        adkTrace.push(`NanoBananaIconTool error: ${msg}`);
        return { status: "error", error: msg };
      }
    },
  });

  const generateBannerTool = new FunctionTool({
    name: "generate_nano_banana_banner",
    description:
      "Generates a cinematic 16:9 widescreen game key art & 3D stadium jumbotron banner using Nano Banana. Call this once with a sweeping, text-free visual prompt.",
    parameters: z.object({
      prompt: z
        .string()
        .describe(
          "Detailed cinematic 16:9 key art prompt describing the hero, environment, lighting, and atmosphere with zero text."
        ),
    }),
    execute: async ({ prompt }) => {
      try {
        artifacts.bannerPromptUsed = prompt;
        const img = await generateNanoBananaImage({
          apiKey: input.apiKey,
          prompt,
          aspectRatio: "16:9",
          quality,
        });
        artifacts.bannerDataUrl = img.dataUrl;
        adkTrace.push(`NanoBananaBannerTool(${img.model}): generated 16:9 key art banner`);
        return {
          status: "success",
          assetKey: "banner",
          model: img.model,
          mimeType: img.mimeType,
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        adkTrace.push(`NanoBananaBannerTool error: ${msg}`);
        return { status: "error", error: msg };
      }
    },
  });

  const adkModel = new Gemini({
    model: TEXT_MODEL_ID,
    apiKey: input.apiKey,
    headers: {
      "User-Agent": "aistudio-build",
    },
  });

  const artDirectionAgent = new LlmAgent({
    name: "ArtDirectionAgent",
    model: adkModel,
    description:
      "Lead 3D Game Art Director who designs cohesive livery palettes, PBR styling cues, decal emblems, and bespoke Nano Banana prompts.",
    instruction: [
      `You are the Lead Art Director at Player One 3D Game Studio.`,
      `Given a 3D game blueprint and optional creator style direction, design a unified, distinctive visual identity that elevates both the 3D WebGL world and the mobile storefront artwork.`,
      `Output ONLY a valid JSON object (no markdown fences) with these exact keys:`,
      `{`,
      `  "primaryColor": "#RRGGBB",`,
      `  "accentColor": "#RRGGBB",`,
      `  "lightingPreset": "golden-dusk" | "emerald-ruins" | "deep-orbital" | "alpine-twilight",`,
      `  "symbol": "cyber-wolf" | "turbo-wing" | "mecha-skull" | "nova-star" | "dragon-crest" | "laser-reticle" | "crown-shield" | "lightning-bolt" | "cobra-fang" | "orbital-ring",`,
      `  "pattern": "neon-grid" | "hazard-stripe" | "carbon-hex" | "sunburst" | "cyber-circuit" | "topographical",`,
      `  "frame": "squircle-metallic" | "hex-armor" | "arcade-crest" | "neon-ring",`,
      `  "badgeText": "2-4 UPPERCASE CHARS",`,
      `  "summary": "2 punchy sentences describing the visual style, palette harmony, and mood.",`,
      `  "materialNotes": "Specific Three.js PBR material, clearcoat, emissive accent, and fog/atmosphere styling instructions.",`,
      `  "iconPrompt": "Rich visual prompt for a 1:1 mobile game app store icon & 3D emblem artwork. Iconic centered subject, dramatic rim lighting, stylized 3D studio render, crisp silhouette, NO text or letters.",`,
      `  "bannerPrompt": "Rich cinematic 16:9 widescreen key art banner prompt showing the hero in action inside the 3D world with atmospheric depth, NO text or logos."`,
      `}`,
    ].join("\n"),
    outputKey: "artBrief",
  });

  const artistTools = generateBanner
    ? [generateIconTool, generateBannerTool]
    : [generateIconTool];

  const nanoBananaArtistAgent = new LlmAgent({
    name: "NanoBananaArtistAgent",
    model: adkModel,
    description:
      "Production Concept Artist who invokes Nano Banana image generation tools using the Art Director's brief.",
    instruction: [
      `You are the Concept & Key-Art Producer working directly from the Art Director's brief below:`,
      `{artBrief}`,
      generateBanner
        ? `REQUIRED ACTIONS: Call BOTH "generate_nano_banana_icon" (using iconPrompt) AND "generate_nano_banana_banner" (using bannerPrompt). Do not skip either tool call.`
        : `REQUIRED ACTION: Call "generate_nano_banana_icon" using iconPrompt.`,
      `After the tool calls succeed, reply with a single short JSON confirmation: {"produced": true}.`,
    ].join("\n"),
    tools: artistTools,
    outputKey: "studioReport",
  });

  const pipeline = new SequentialAgent({
    name: "PlayerOneArtStudioPipeline",
    description:
      "Multi-agent Google ADK workflow combining Art Direction with Nano Banana artwork production.",
    subAgents: [artDirectionAgent, nanoBananaArtistAgent],
  });

  const appName = "PlayerOneArtStudio";
  const userId = "studio-creator";
  const sessionId = `art_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const runner = new InMemoryRunner({
    agent: pipeline,
    appName,
  });

  let rawArtBriefText = "";

  try {
    await runner.sessionService.createSession({
      appName,
      userId,
      sessionId,
      state: {},
    });

    const userPrompt = [
      `Create a complete Art Direction & Nano Banana artwork kit for this 3D game:`,
      `Title: ${input.blueprint.title || "Untitled 3D Game"}`,
      `Genre: ${input.blueprint.genre || "racer"}`,
      `Tagline: ${input.blueprint.tagline || ""}`,
      `Hero: ${input.blueprint.heroName || ""} — ${input.blueprint.heroSpec || ""}`,
      `World: ${input.blueprint.worldSpec || ""}`,
      `Lighting: ${input.blueprint.lighting || "golden-dusk"}`,
      `Existing Palette: ${input.blueprint.accentColor || "#ef4444"} / ${input.blueprint.secondaryColor || "#38bdf8"}`,
      input.concept ? `Original Game Concept: ${input.concept}` : "",
      input.stylePrompt ? `Creator Style Direction Request: ${input.stylePrompt}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    for await (const event of runner.runAsync({
      userId,
      sessionId,
      newMessage: {
        role: "user",
        parts: [{ text: userPrompt }],
      },
    })) {
      const author = event.author || "pipeline";
      const text = stringifyContent(event).trim();
      if (author === "ArtDirectionAgent" && text) {
        rawArtBriefText = text;
        adkTrace.push("ArtDirectionAgent: authored style brief & Nano Banana prompts");
      } else if (author === "NanoBananaArtistAgent" && text) {
        adkTrace.push("NanoBananaArtistAgent: finalized artwork production");
      }
    }

    const session = await runner.sessionService.getSession({
      appName,
      userId,
      sessionId,
    });
    const stateBrief = session?.state?.artBrief;
    if (typeof stateBrief === "string" && stateBrief.trim().length > 0) {
      rawArtBriefText = stateBrief;
    }
  } finally {
    await runner.close().catch(() => {});
  }

  const parsed = extractFirstJsonObject(rawArtBriefText) || {};

  const primaryColor = sanitizeHex(
    parsed.primaryColor,
    sanitizeHex(input.blueprint.accentColor, "#ef4444")
  );
  const accentColor = sanitizeHex(
    parsed.accentColor,
    sanitizeHex(input.blueprint.secondaryColor, "#f59e0b")
  );

  const lightingRecommendation: LightingPresetId = VALID_LIGHTING.includes(
    parsed.lightingPreset as LightingPresetId
  )
    ? (parsed.lightingPreset as LightingPresetId)
    : VALID_LIGHTING.includes(input.blueprint.lighting as LightingPresetId)
      ? (input.blueprint.lighting as LightingPresetId)
      : "golden-dusk";

  const symbol: DecalSymbolId = VALID_SYMBOLS.includes(parsed.symbol as DecalSymbolId)
    ? (parsed.symbol as DecalSymbolId)
    : "turbo-wing";
  const pattern: DecalPatternId = VALID_PATTERNS.includes(parsed.pattern as DecalPatternId)
    ? (parsed.pattern as DecalPatternId)
    : "carbon-hex";
  const frame: DecalFrameId = VALID_FRAMES.includes(parsed.frame as DecalFrameId)
    ? (parsed.frame as DecalFrameId)
    : "squircle-metallic";

  const rawBadge =
    typeof parsed.badgeText === "string" && parsed.badgeText.trim().length > 0
      ? parsed.badgeText
          .replace(/[^a-zA-Z0-9]/g, "")
          .slice(0, 4)
          .toUpperCase()
      : deriveBadgeMonogram(input.blueprint.title || "P1");
  const badgeText = rawBadge || "P1";

  const stylePromptText = String(input.stylePrompt || input.concept || "").trim();

  const iconPrompt =
    typeof parsed.iconPrompt === "string" && parsed.iconPrompt.trim().length > 20
      ? parsed.iconPrompt.trim()
      : buildFallbackIconPrompt(input.blueprint, stylePromptText, primaryColor, accentColor);

  const bannerPrompt =
    typeof parsed.bannerPrompt === "string" && parsed.bannerPrompt.trim().length > 20
      ? parsed.bannerPrompt.trim()
      : buildFallbackBannerPrompt(input.blueprint, stylePromptText, primaryColor, accentColor);

  // Resilient safeguard: if the LLM artist agent skipped either Nano Banana tool call, run it directly
  const fallbackJobs: Array<Promise<void>> = [];
  if (!artifacts.iconDataUrl) {
    fallbackJobs.push(
      generateNanoBananaImage({
        apiKey: input.apiKey,
        prompt: iconPrompt,
        aspectRatio: "1:1",
        quality,
      })
        .then((img) => {
          artifacts.iconDataUrl = img.dataUrl;
          artifacts.iconPromptUsed = iconPrompt;
          adkTrace.push(`NanoBananaFallback(${img.model}): generated 1:1 icon artwork`);
        })
        .catch((err) => {
          adkTrace.push(
            `NanoBanana icon notice: ${err instanceof Error ? err.message : String(err)}`
          );
        })
    );
  }
  if (generateBanner && !artifacts.bannerDataUrl) {
    fallbackJobs.push(
      generateNanoBananaImage({
        apiKey: input.apiKey,
        prompt: bannerPrompt,
        aspectRatio: "16:9",
        quality,
      })
        .then((img) => {
          artifacts.bannerDataUrl = img.dataUrl;
          artifacts.bannerPromptUsed = bannerPrompt;
          adkTrace.push(`NanoBananaFallback(${img.model}): generated 16:9 key art banner`);
        })
        .catch((err) => {
          adkTrace.push(
            `NanoBanana banner notice: ${err instanceof Error ? err.message : String(err)}`
          );
        })
    );
  }
  if (fallbackJobs.length > 0) {
    await Promise.all(fallbackJobs);
  }

  const summary =
    typeof parsed.summary === "string" && parsed.summary.trim().length > 0
      ? parsed.summary.trim()
      : `High-contrast ${primaryColor} & ${accentColor} livery with metallic studio rim lighting and bespoke Nano Banana artwork.`;

  const materialNotes =
    typeof parsed.materialNotes === "string" && parsed.materialNotes.trim().length > 0
      ? parsed.materialNotes.trim()
      : `Use clearcoat painted ${primaryColor} primary surfaces, emissive ${accentColor} highlights, brushed metal trim, and calibrated ${lightingRecommendation} horizon fog.`;

  const artDirection: GameArtDirection = {
    summary,
    materialNotes,
    iconPrompt: artifacts.iconPromptUsed || iconPrompt,
    bannerPrompt: artifacts.bannerPromptUsed || bannerPrompt,
    modelUsed,
    adkPipeline: "PlayerOneArtStudioPipeline (ArtDirectionAgent -> NanoBananaArtistAgent)",
  };

  const decal: GameDecalConfig = {
    symbol,
    pattern,
    frame,
    badgeText,
    primaryColor,
    accentColor,
    glowIntensity: 1.0,
    showFloorDecal: true,
    showHoloBanners: true,
    showHeroLivery: true,
    artworkIconUrl: artifacts.iconDataUrl || undefined,
    artworkBannerUrl: artifacts.bannerDataUrl || undefined,
    artStyleNotes: summary,
    artModel: modelUsed,
  };

  return {
    decal,
    artDirection,
    lightingRecommendation,
    iconDataUrl: artifacts.iconDataUrl,
    bannerDataUrl: artifacts.bannerDataUrl,
    modelUsed,
    adkTrace,
  };
}
