import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { getApiKey } from "./forgeApi";

export type NormalizedModuleCategory =
  | "shader"
  | "world"
  | "vfx"
  | "physics"
  | "camera"
  | "motion"
  | "prefab";

export interface NormalizedEngineModule {
  id: string;
  name: string;
  category: NormalizedModuleCategory;
  summary: string;
  recommendedGenres: string[];
  paramsSchema: string;
  factoryRecipe: string;
  createdAt: number;
}

const FORBIDDEN_SNIPPET_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /\bwindow\b/, label: "window" },
  { re: /\bdocument\b/, label: "document" },
  { re: /\bfetch\s*\(/, label: "fetch()" },
  { re: /\bXMLHttpRequest\b/, label: "XMLHttpRequest" },
  { re: /\bWebSocket\b/, label: "WebSocket" },
  { re: /\blocalStorage\b/, label: "localStorage" },
  { re: /\beval\s*\(/, label: "eval()" },
  { re: /\bimport\s+/, label: "ES import statement" },
  { re: /https?:\/\//i, label: "external URL dependency" },
];

const customModulesStore = new Map<string, NormalizedEngineModule>();

export function listCustomNormalizedModules(): NormalizedEngineModule[] {
  return Array.from(customModulesStore.values());
}

export function getCustomModulesPromptBlock(): string {
  const mods = listCustomNormalizedModules();
  if (mods.length === 0) return "";
  const lines = mods.map(
    (m) =>
      `- [${m.category.toUpperCase()}] ${m.name} (id: ${m.id}): ${m.summary}\n  Params: ${m.paramsSchema}\n  Recipe:\n${m.factoryRecipe}`
  );
  return `\nCUSTOM NORMALIZED ENGINE MODULES AVAILABLE FOR COMPOSITION:\n${lines.join("\n\n")}\n`;
}

function validateSafeRecipe(code: string): { ok: true } | { ok: false; error: string } {
  const stripped = code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  for (const rule of FORBIDDEN_SNIPPET_PATTERNS) {
    if (rule.re.test(stripped)) {
      return { ok: false, error: `Normalized recipe contained disallowed token: ${rule.label}` };
    }
  }
  try {
    // Syntax check only (never executes untrusted code on server)
    new Function("THREE", "ctx", `${code}`);
    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: `Normalized recipe syntax error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

const NORMALIZER_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "id",
    "name",
    "category",
    "summary",
    "recommendedGenres",
    "paramsSchema",
    "factoryRecipe",
  ],
  properties: {
    id: {
      type: Type.STRING,
      description: "Kebab-case unique identifier, e.g. aurora-ribbon-dome or neon-rain-puddle",
    },
    name: { type: Type.STRING, description: "Clean commercial Title Case name for the module" },
    category: {
      type: Type.STRING,
      enum: ["shader", "world", "vfx", "physics", "camera", "motion", "prefab"],
    },
    summary: {
      type: Type.STRING,
      description: "Concise 1-sentence description of what visual or mechanical effect this module creates",
    },
    recommendedGenres: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    paramsSchema: {
      type: Type.STRING,
      description: "Compact JSON-like description of configurable parameters and defaults",
    },
    factoryRecipe: {
      type: Type.STRING,
      description:
        "Pure JavaScript helper function `function mountModule(ctx, opts = {}) { ... return { update(dt, elapsed) {}, setParams(next) {}, dispose() {} }; }` using ONLY ctx.THREE, ctx.scene, ctx.camera, ctx.studio. ZERO external URLs, ZERO window/document/fetch, ZERO requestAnimationFrame, ZERO WebGLRenderer creation.",
    },
  },
};

/**
 * Agent-Only Three.js Snippet Normalizer (Builder MCP Tool: `ingest_threejs_module`).
 * Takes raw Three.js/GLSL inspiration code, strips unsafe globals/render loops/external assets,
 * refactors the technique into a clean commercially safe Player One lifecycle module,
 * validates syntax & sandbox rules, and registers it for immediate AI Game Architect composition.
 */
export async function normalizeThreeJsSnippet(input: {
  sourceCode: string;
  name?: string;
  category?: NormalizedModuleCategory;
  notes?: string;
}): Promise<NormalizedEngineModule> {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Settings > Secrets.");
  }
  const raw = String(input.sourceCode || "").trim();
  if (raw.length < 20) {
    throw new Error("Provide at least 20 characters of Three.js or GLSL snippet source code.");
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const systemInstruction = `You are the Player One Engine Module Normalizer.
Your job is to distill raw Three.js, GLSL, or motion inspiration snippets into clean, original, commercially safe, zero-GC first-party Player One engine modules.

STRICT NORMALIZATION RULES:
1. Extract ONLY the visual/mathematical/mechanical technique (shaders, procedural geometry, particle math, camera motion, or physics).
2. NEVER create a WebGLRenderer, PerspectiveCamera, Scene, or requestAnimationFrame loop. Use the shared ctx.scene, ctx.camera, ctx.THREE, and ctx.studio provided to mountModule(ctx, opts).
3. NEVER use window, document, fetch, localStorage, import/export, or any external http/https asset URLs. All textures or noise must be procedural GLSL or Canvas/DataTexture.
4. Implement the exact Player One lifecycle contract:
   function mountModule(ctx, opts = {}) {
     const { THREE, scene } = ctx;
     ...
     return {
       update(dt, elapsed) { ... },
       setParams(next) { ... },
       dispose() { ... } // cleanly remove from scene & dispose geometries/materials
     };
   }
5. Keep per-frame update(dt, elapsed) strictly zero-GC (pre-allocate Vector3/Color/Matrix4 outside update).`;

  const userPrompt = [
    input.name ? `Preferred Module Name: ${input.name}` : "",
    input.category ? `Target Category: ${input.category}` : "",
    input.notes ? `Author Notes: ${input.notes}` : "",
    `Raw Inspiration Snippet:\n${raw.slice(0, 12000)}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const response = await ai.models.generateContent({
    model: "gemini-4-neon",
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: NORMALIZER_SCHEMA,
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
    },
  });

  const text = (response.text ?? "").trim();
  if (!text) {
    throw new Error("Normalizer returned an empty response.");
  }

  const parsed = JSON.parse(text) as Omit<NormalizedEngineModule, "createdAt">;
  const cleanId = String(parsed.id || "custom-module")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "") || `mod-${Date.now()}`;

  const recipe = String(parsed.factoryRecipe || "")
    .replace(/^```(?:javascript|js|ts)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const safety = validateSafeRecipe(recipe);
  if (!safety.ok) {
    throw new Error(safety.error);
  }

  const record: NormalizedEngineModule = {
    id: cleanId,
    name: String(parsed.name || input.name || "Custom Engine Module").trim(),
    category: (parsed.category || input.category || "shader") as NormalizedModuleCategory,
    summary: String(parsed.summary || "Normalized Three.js engine module").trim(),
    recommendedGenres: Array.isArray(parsed.recommendedGenres)
      ? parsed.recommendedGenres.slice(0, 6).map(String)
      : ["racer", "platformer", "arena"],
    paramsSchema: String(parsed.paramsSchema || "{}").trim(),
    factoryRecipe: recipe,
    createdAt: Date.now(),
  };

  customModulesStore.set(record.id, record);
  return record;
}
