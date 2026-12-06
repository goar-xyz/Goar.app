import express, { type Router } from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  buildCdnAgentPromptReference,
  isHtmlGameSource,
} from "../src/engine3d/cdnLibraryRegistry";

const MODEL_ID = "gemini-4-hydrogen";

const PLACEHOLDER_KEYS = new Set([
  "",
  "MY_GEMINI_API_KEY",
  "PLACEHOLDER_API_KEY",
  "YOUR_GEMINI_API_KEY",
  "YOUR_API_KEY",
  "unused",
]);

export function getApiKey(): string | undefined {
  const candidates = [process.env.GEMINI_API_KEY, process.env.API_KEY];
  for (const c of candidates) {
    if (typeof c === "string" && !PLACEHOLDER_KEYS.has(c.trim())) {
      return c.trim();
    }
  }
  return undefined;
}

export function hasGeminiKey(): boolean {
  return Boolean(getApiKey());
}

function createClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  required: [
    "title",
    "tagline",
    "genre",
    "engineMode",
    "cdnStack",
    "lighting",
    "creator",
    "heroName",
    "heroSpec",
    "worldSpec",
    "enemies",
    "collectible",
    "signatureMechanic",
    "controlsSummary",
    "objective",
    "accentColor",
    "secondaryColor",
  ],
  properties: {
    title: {
      type: Type.STRING,
      description: "Bold 2-3 word title in Title Case, e.g. Solaris Drift or Neon Samurai",
    },
    tagline: {
      type: Type.STRING,
      description: "Punchy 5-10 word hook describing the gameplay",
    },
    genre: {
      type: Type.STRING,
      enum: ["racer", "shooter", "platformer", "maze", "arena", "dodger"],
    },
    engineMode: {
      type: Type.STRING,
      enum: ["3d", "2d"],
      description: "Whether the game is best built as a flagship 3D WebGL game or a flagship 2D game",
    },
    cdnStack: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [
          "three",
          "cannon-es",
          "phaser",
          "pixi.js",
          "matter-js",
          "simplex-noise",
          "gsap",
          "animejs",
          "canvas-confetti",
        ],
      },
      description: "Exact JS CDN libraries the coding agent should use for this custom game",
    },
    lighting: {
      type: Type.STRING,
      enum: ["golden-dusk", "emerald-ruins", "deep-orbital", "alpine-twilight"],
    },
    creator: { type: Type.STRING },
    heroName: { type: Type.STRING },
    heroSpec: {
      type: Type.STRING,
      description: "Detailed visual silhouette, shaders/sprites & material description for the hero",
    },
    worldSpec: {
      type: Type.STRING,
      description: "Environment landmarks, terrain/parallax layers, shaders, weather, and atmospheric depth",
    },
    enemies: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        required: ["name", "visual", "behavior"],
        properties: {
          name: { type: Type.STRING },
          visual: { type: Type.STRING },
          behavior: { type: Type.STRING },
        },
      },
    },
    collectible: { type: Type.STRING },
    signatureMechanic: { type: Type.STRING },
    controlsSummary: { type: Type.STRING },
    objective: { type: Type.STRING },
    accentColor: {
      type: Type.STRING,
      description: "Hex color like #f59e0b for hero/accent highlights",
    },
    secondaryColor: {
      type: Type.STRING,
      description: "Complementary hex color like #38bdf8 for energy/emissives",
    },
  },
};

const LEGACY_MODULE_SDK_REFERENCE = `
AVAILABLE RUNTIME CONTRACT (Legacy createGame Module):
Return ONLY pure JavaScript code (no markdown fences, no import/export statements) defining:
function createGame(ctx) { ... return { update(dt, input, mode) {}, reset() {}, dispose() {} }; }
Use ctx.THREE, ctx.scene, ctx.camera, ctx.renderer, ctx.studio (setupLighting, textures, materials, prefabs, behaviors, worldCraft, shaders, vfx, postFx, motion, systems, particles, audio, cameraRig), and ctx.hud.
Never reference window, document, or fetch inside a legacy createGame module.
`;

function extractCleanJs(raw: string): string {
  let code = (raw || "").trim();
  const fenced = code.match(/```(?:javascript|js)?\s*\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    code = fenced[1].trim();
  }
  code = code
    .replace(/^import\s+.*?;?\s*$/gm, "")
    .replace(/^\s*export\s+default\s+/gm, "")
    .replace(/^\s*export\s+(?=function|const|let|var)/gm, "")
    .trim();
  return code;
}

function extractCleanHtml(raw: string): string {
  let code = (raw || "").trim();
  const fenced = code.match(/```(?:html|htm)?\s*\n([\s\S]*?)```/i);
  if (fenced && fenced[1]) {
    code = fenced[1].trim();
  }
  const docIdx = code.search(/<!doctype\s+html/i);
  if (docIdx > 0) {
    code = code.slice(docIdx).trim();
  } else if (docIdx === -1) {
    const htmlIdx = code.search(/<html[\s>]/i);
    if (htmlIdx > 0) {
      code = `<!DOCTYPE html>\n${code.slice(htmlIdx).trim()}`;
    }
  }
  return code;
}

export function createForgeRouter(): Router {
  const router = express.Router();

  // 1. Generate structured Flagship 3D or 2D Game Blueprint (with auto-selected JS CDN library stack)
  router.post("/blueprint", async (req, res) => {
    try {
      const { genre, concept, lighting, creator, mechanic, engineMode } = req.body || {};
      const ai = createClient();

      const requestedDim =
        engineMode === "2d"
          ? "MUST be a flagship 2D game (engineMode: '2d', using Phaser 3, PixiJS 8, Matter.js, GSAP, or HiDPI Canvas2D)."
          : engineMode === "3d"
          ? "MUST be a flagship 3D game (engineMode: '3d', using Three.js r186 + addons, Cannon-es if physics-driven, Simplex Noise, GSAP/Anime.js)."
          : "Choose the BEST dimension ('3d' or '2d') and best JS CDN library stack for the user's concept! Pick '2d' for 2D/platformer/pixel/roguelike/metroidvania/pinball/slingshot/bullet-hell/arcade-2D prompts, and '3d' for 3D/driving/FPS/island/flying/3D-combat prompts.";

      const prompt = [
        `Design a flagship, commercial-grade custom web game blueprint from these creator inputs:`,
        `- Game Concept: ${String(concept || "a sleek golden-hour coastal drift supercar weaving through glowing arches").slice(0, 360)}`,
        `- Dimension & Library Strategy: ${requestedDim}`,
        genre ? `- Preferred Genre Hint: ${String(genre).slice(0, 32)}` : "",
        lighting ? `- Mood / Atmosphere Hint: ${String(lighting).slice(0, 32)}` : "",
        `- Creator Name: ${String(creator || "Player One").slice(0, 24)}`,
        mechanic ? `- Requested Signature Mechanic: ${String(mechanic).slice(0, 140)}` : "",
        `Design a genuinely unforgettable, cohesive custom game with bold visual craft, clear game loop, escalating enemy/obstacle variety, and the optimal JS CDN library stack.`,
      ]
        .filter(Boolean)
        .join("\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            "You are the Principal Creative & Technical Game Director at Player One Studio. Return only valid JSON matching the schema. Pick the exact JS CDN libraries (Three.js, Cannon-es, Phaser 3, PixiJS 8, Matter.js, Simplex Noise, GSAP, Anime.js) that will make this specific game feel genuinely flagship.",
          responseMimeType: "application/json",
          responseSchema: BLUEPRINT_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = (response.text || "").trim();
      const parsed = JSON.parse(text);
      parsed.runtime = "cdn-html";
      res.json({ blueprint: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/blueprint] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 2. Synthesize complete flagship custom 3D or 2D game using real JS CDN libraries & bespoke coding
  router.post("/build", async (req, res) => {
    try {
      const { blueprint, concept } = req.body || {};
      if (!blueprint || typeof blueprint !== "object") {
        res.status(400).json({ error: "Missing blueprint object" });
        return;
      }

      const ai = createClient();
      const engineMode = blueprint.engineMode === "2d" ? "2d" : "3d";
      const cdnStack = Array.isArray(blueprint.cdnStack) && blueprint.cdnStack.length > 0
        ? blueprint.cdnStack.join(", ")
        : engineMode === "2d"
        ? "phaser, gsap"
        : "three, simplex-noise, gsap";

      const cdnReference = buildCdnAgentPromptReference();

      const prompt = [
        `Build a genuinely FLAGSHIP, bespoke, ultra-polished ${engineMode.toUpperCase()} HTML5 web game from scratch using your full game-engineering coding skills and the JS CDN libraries (${cdnStack}):`,
        concept ? `ORIGINAL CREATOR PROMPT: "${String(concept).slice(0, 400)}"` : "",
        `GAME BLUEPRINT:\n${JSON.stringify(blueprint, null, 2)}`,
        engineMode === "2d"
          ? [
              `2D FLAGSHIP CRAFT REQUIREMENTS:`,
              `- Use the chosen 2D CDN library stack (${cdnStack}) cleanly (e.g., Phaser 3.87 via <script src="https://cdn.jsdelivr.net/npm/phaser@3.87.0/dist/phaser.min.js"></script>, OR ES module imports for PixiJS 8 / Matter.js / GSAP / Simplex Noise).`,
              `- Craft rich procedural textures/sprites on offscreen canvas or Phaser Graphics.generateTexture() — multi-layered parallax backgrounds, crisp readable character/enemy silhouettes with animated limbs/thrusters, particle trails, hit-stop, camera shake, floating score/combo popups, escalating waves/levels, and punchy Web Audio SFX.`,
              `- Make sure the live Attract Mode (while !PlayerOne.isPlaying()) runs an exciting AI demo/living world immediately so the screen is gorgeous the millisecond it loads!`,
            ].join("\n")
          : [
              `3D FLAGSHIP CRAFT REQUIREMENTS (THREE.JS r186):`,
              `- Use Three.js r186 (three@0.186.0) ES modules + addons (EffectComposer, RenderPass, UnrealBloomPass, OutputPass, RoomEnvironment) plus any chosen physics/motion/noise CDN libraries (${cdnStack}) via <script type="importmap"> and <script type="module">.`,
              `- Follow r186 best practices strictly: use THREE.Timer (connected to document) instead of Clock, THREE.PCFShadowMap instead of PCFSoftShadowMap, renderer.setAnimationLoop instead of raw requestAnimationFrame, SRGBColorSpace on color maps & NoColorSpace on scalar maps, OutputPass at the end of EffectComposer, and #include <tonemapping_fragment> + #include <colorspace_fragment> in custom ShaderMaterials.`,
              `- Craft rich multi-part 3D hero/enemy models, InstancedMesh for repeated scenery, custom GLSL shaders (sky dome / water / energy / wind foliage), procedural high-res Canvas PBR textures, grounded shadows, dynamic chase/action camera with FOV speed kick and shake, pooled particle explosions, and layered Web Audio SFX.`,
              `- Make sure the live Attract Mode (while !PlayerOne.isPlaying()) runs a gorgeous animated orbital/autopilot showcase immediately so the world breathes right away!`,
            ].join("\n"),
        `Wire window.PlayerOne (ready, onPlay, onPause, onMute, onRestart, setScore, setLives, setWave, setCombo, setSpeed, setEnergy, toast, gameOver, isPlaying) AND window.GoarSDK (getPlayer, onPlayerChange, loadSave, onSaveLoaded, saveProgress, unlockAchievement) cleanly so the goar.app HUD, mobile controls, player @goarTag identity, and Firebase cloud progress saves all work effortlessly.`,
        `Output ONLY the complete raw HTML document starting with <!DOCTYPE html> and ending with </html>. No markdown fences, no commentary.`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: cdnReference,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });

      const html = extractCleanHtml(response.text || "");
      if (!isHtmlGameSource(html)) {
        throw new Error("Generated output was not a complete HTML5 game document");
      }
      res.json({ source: html, runtime: "cdn-html" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/build] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 3. Auto-repair for both Full Custom CDN HTML5 Games & Legacy createGame Modules
  router.post("/repair", async (req, res) => {
    try {
      const { source, error, blueprint } = req.body || {};
      if (!source || !error) {
        res.status(400).json({ error: "Missing source or error for repair" });
        return;
      }

      const ai = createClient();
      const isHtml = isHtmlGameSource(String(source));

      if (isHtml) {
        const prompt = [
          `The following custom CDN HTML5 game threw a runtime/verification error:`,
          `ERROR: ${String(error)}`,
          blueprint ? `GAME: ${blueprint.title} (${blueprint.engineMode || "3d"} · ${blueprint.genre})` : "",
          `CURRENT HTML5 SOURCE:\n${String(source)}`,
          `Fix the root cause cleanly (broken CDN import, null reference, WebGL/Phaser/Matter/Cannon initialization bug, or missing PlayerOne hook) while preserving 100% of the visual craft and gameplay. Return ONLY the complete fixed <!DOCTYPE html>...</html> document with no markdown fences.`,
        ].join("\n\n");

        const response = await ai.models.generateContent({
          model: MODEL_ID,
          contents: prompt,
          config: {
            systemInstruction: `You are a principal web game engineer debugging a custom CDN HTML5 game.\n\n${buildCdnAgentPromptReference()}`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        });

        const fixed = extractCleanHtml(response.text || "");
        if (!isHtmlGameSource(fixed)) {
          throw new Error("Repaired output was not a valid HTML5 game document");
        }
        res.json({ source: fixed, runtime: "cdn-html" });
        return;
      }

      const prompt = [
        `The following Three.js game module failed verification with this exact error:`,
        `ERROR: ${String(error)}`,
        blueprint ? `BLUEPRINT TITLE: ${blueprint.title} (${blueprint.genre})` : "",
        `CURRENT CODE:\n${String(source)}`,
        `Fix the root cause cleanly. Return ONLY the complete fixed JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ].join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js debugger fixing a game module.\n${LEGACY_MODULE_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const fixed = extractCleanJs(response.text || "");
      if (!fixed.includes("function createGame")) {
        throw new Error("Repaired script did not define createGame(ctx)");
      }
      res.json({ source: fixed, runtime: "three-module" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/repair] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 4. Live AI Remix / Tweak for both Full Custom CDN HTML5 Games & Legacy createGame Modules
  router.post("/tweak", async (req, res) => {
    try {
      const { source, instruction, blueprint } = req.body || {};
      if (!source || !instruction) {
        res.status(400).json({ error: "Missing source or tweak instruction" });
        return;
      }

      const ai = createClient();
      const isHtml = isHtmlGameSource(String(source));

      if (isHtml) {
        const prompt = [
          `Apply the creator's live remix request to this custom CDN HTML5 game while elevating visual craft, adding any helpful CDN libraries if needed, and keeping it 100% playable at 60 FPS:`,
          `USER REMIX REQUEST: ${String(instruction).slice(0, 450)}`,
          blueprint ? `GAME BLUEPRINT: ${JSON.stringify(blueprint)}` : "",
          `CURRENT HTML5 SOURCE:\n${String(source)}`,
          `Return ONLY the complete updated <!DOCTYPE html>...</html> document with no markdown fences.`,
        ].join("\n\n");

        const response = await ai.models.generateContent({
          model: MODEL_ID,
          contents: prompt,
          config: {
            systemInstruction: `You are a principal game engineer applying a live creative remix to a flagship HTML5 game.\n\n${buildCdnAgentPromptReference()}`,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          },
        });

        const updated = extractCleanHtml(response.text || "");
        if (!isHtmlGameSource(updated)) {
          throw new Error("Tweaked output was not a valid HTML5 game document");
        }
        res.json({ source: updated, runtime: "cdn-html" });
        return;
      }

      const prompt = [
        `Apply the user's live remix request to this Three.js 3D game module while keeping it 100% playable and bug-free:`,
        `USER REMIX REQUEST: ${String(instruction).slice(0, 400)}`,
        blueprint ? `GAME BLUEPRINT: ${JSON.stringify(blueprint)}` : "",
        `CURRENT GAME SOURCE:\n${String(source)}`,
        `Return ONLY the complete updated JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ].join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js gameplay & VFX engineer applying a live remix.\n${LEGACY_MODULE_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });

      const updated = extractCleanJs(response.text || "");
      if (!updated.includes("function createGame")) {
        throw new Error("Tweaked script did not define createGame(ctx)");
      }
      res.json({ source: updated, runtime: "three-module" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/tweak] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 5. Nano Banana Commercial Game Cover (16:9) & App Icon (1:1) Generation
  router.post("/nano-banana", async (req, res) => {
    try {
      const {
        blueprint,
        stylePrompt = "",
        mode = "both",
        quality = "fast",
      } = req.body || {};

      if (!blueprint || typeof blueprint !== "object") {
        res.status(400).json({ error: "Missing blueprint object" });
        return;
      }

      const ai = createClient();
      const FAST_IMAGE_MODEL = "gemini-3.1-flash-lite-image";
      const HD_IMAGE_MODEL = "gemini-nano-banana-2.1";
      const preferredModel = quality === "hd" ? HD_IMAGE_MODEL : FAST_IMAGE_MODEL;

      const title = String(blueprint.title || "Arcade Game").slice(0, 80);
      const genre = String(blueprint.genre || "arcade").slice(0, 32);
      const tagline = String(blueprint.tagline || "").slice(0, 160);
      const heroSpec = String(blueprint.heroSpec || blueprint.heroName || "sleek futuristic hero").slice(0, 260);
      const worldSpec = String(blueprint.worldSpec || "dramatic stylized 3D world").slice(0, 260);
      const lighting = String(blueprint.lighting || "golden-dusk").slice(0, 40);
      const accent = String(blueprint.accentColor || "#ef4444").slice(0, 16);
      const secondary = String(blueprint.secondaryColor || "#38bdf8").slice(0, 16);
      const customStyle = String(stylePrompt || "").trim().slice(0, 240);

      const styleLine = customStyle
        ? `Additional art direction: ${customStyle}.`
        : "Stylized AAA console key-art illustration with crisp silhouettes, volumetric rim lighting, tactile PBR materials, and bold contrast.";

      const iconPrompt = [
        `Design a flagship mobile App Store / console square 1:1 game icon for the ${genre} game "${title}".`,
        `Hero centerpiece: ${heroSpec}.`,
        `Color palette anchored by ${accent} and ${secondary} under ${lighting} atmospheric lighting.`,
        styleLine,
        `Tight centered composition that reads clearly at small icon sizes, clean dark vignette edges, dramatic rim highlights. STRICTLY NO text, NO letters, NO numbers, NO watermarks, NO UI frames.`,
      ].join(" ");

      const coverPrompt = [
        `Create breathtaking wide 16:9 commercial video game cover key art for the ${genre} game "${title}" (${tagline}).`,
        `Dynamic hero in action: ${heroSpec}.`,
        `Expansive world setting: ${worldSpec}.`,
        `Cinematic ${lighting} lighting with ${accent} and ${secondary} energy highlights, atmospheric depth, foreground/midground/background parallax separation.`,
        styleLine,
        `Full-bleed borderless AAA splash artwork. STRICTLY NO text, NO title logo, NO letters, NO UI buttons, NO watermarks.`,
      ].join(" ");

      const generateOne = async (
        promptText: string,
        aspectRatio: "1:1" | "16:9"
      ): Promise<{ dataUrl: string | null; modelUsed: string }> => {
        const modelsToTry =
          preferredModel === HD_IMAGE_MODEL
            ? [HD_IMAGE_MODEL, FAST_IMAGE_MODEL]
            : [FAST_IMAGE_MODEL];

        let lastError: unknown = null;
        for (const model of modelsToTry) {
          try {
            const response = await ai.models.generateContent({
              model,
              contents: { parts: [{ text: promptText }] },
              config: {
                imageConfig: { aspectRatio },
              },
            });

            const parts = response.candidates?.[0]?.content?.parts || [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                const mime = part.inlineData.mimeType || "image/png";
                return {
                  dataUrl: `data:${mime};base64,${part.inlineData.data}`,
                  modelUsed: model,
                };
              }
            }
          } catch (err) {
            lastError = err;
            console.warn(`[forge/nano-banana] ${model} (${aspectRatio}) failed:`, err instanceof Error ? err.message : err);
          }
        }
        if (lastError) {
          throw lastError;
        }
        return { dataUrl: null, modelUsed: preferredModel };
      };

      const wantIcon = mode === "both" || mode === "icon";
      const wantCover = mode === "both" || mode === "cover";

      const [iconRes, coverRes] = await Promise.all([
        wantIcon ? generateOne(iconPrompt, "1:1") : Promise.resolve({ dataUrl: null, modelUsed: preferredModel }),
        wantCover ? generateOne(coverPrompt, "16:9") : Promise.resolve({ dataUrl: null, modelUsed: preferredModel }),
      ]);

      if ((wantIcon && !iconRes.dataUrl) && (wantCover && !coverRes.dataUrl)) {
        res.status(502).json({ error: "Nano Banana did not return image data. Please try again." });
        return;
      }

      res.json({
        iconDataUrl: iconRes.dataUrl,
        bannerDataUrl: coverRes.dataUrl,
        modelUsed: coverRes.dataUrl ? coverRes.modelUsed : iconRes.modelUsed,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/nano-banana] error:", message);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
