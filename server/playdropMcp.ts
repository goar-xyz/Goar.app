import express, { type Request, type Response, type Router } from "express";
import { getServerApiKey, checkModelCallGuardrails } from "./gemini-proxy";
import { CONFIG } from "../src/config";
import { SHOWCASE_GAMES, buildFallbackBlueprint, getShowcaseByGenre } from "../src/games3d";
import {
  DESIGN_STYLE_PACKS,
  getDesignLibrarySnapshot,
} from "../src/engine3d/designLibrary";
import { runAdkArtDirectionStudio } from "./adkArtStudio";
import {
  getCustomModulesPromptBlock,
  listCustomNormalizedModules,
  normalizeThreeJsSnippet,
  type NormalizedModuleCategory,
} from "./moduleNormalizer";
import type { Game3DBlueprint, GameGenre3D, LightingPresetId } from "../src/engine3d/types";

const UPSTREAM = (
  process.env.GEMINI_UPSTREAM || "https://generativelanguage.googleapis.com"
).replace(/\/$/, "");

export const PLAYER_ONE_SDK_SPEC = `# Player One 3D Engine (Three.js + Anime.js) & SDK Specification

Player One compiles minimal, fast, 60fps Three.js WebGL2 + single-loop Anime.js games by dynamically composing 7 internal modular engine pillars & 18 playable archetypes:
1. Shaders, Gerstner Water, Volumetric Skies, GPU Wind-Swayed Instanced Biomes & Festival/Firework Rigs (\`ctx.studio.shaders\`)
2. GPU Ribbon Motion Trails, Vertex-Shader Particle Fields & Unified Stylized/Painterly/Cinematic Post-FX (\`ctx.studio.vfx\`, \`ctx.studio.postFx\`)
3. Single-Loop Synchronized Anime.js Motion, Springs & Choreography (\`ctx.studio.motion\`) + Declarative Procedural Animator (\`ctx.studio.animator\`)
4. Procedural WorldCraft Generators (\`ctx.studio.worldCraft\`) & 24 Composite PBR Prefabs (\`ctx.studio.prefabs\`)
5. Zero-GC Vehicle, FPS, Boat, Skate, Explorer, Platformer, Hover-Spring & Combat Physics Rigs (\`ctx.studio.behaviors\`) + Dynamic Camera Rigs (\`ctx.studio.cameraRig\`)
6. Layered Procedural Web Audio Soundscapes & Dynamic SFX (\`ctx.studio.audio\`)
7. 10 Deep Technique Systems (\`ctx.studio.systems\`): Volumetric Cloud Sea, Floating Sky Islands, GPU Boid Flocks, Live Turf Surface Painting, Elemental Spell Reactions, 3-Hit Melee Combo & Timed Parry, 6-DOF Airship Flight, Spline Pod Racing AI, Golden-Angle Phyllotaxis Flora, Branching Storm Lightning & Rotating Bronze Astrolabe Mechanisms.

## 1. Entry Point Contract
Every game script defines a single top-level function:
\`\`\`javascript
function createGame(ctx) {
  const { THREE, scene, camera, studio, hud, blueprint, sdk } = ctx;
  const { keyLight, hemiLight, rimLight, palette } = studio.setupLighting(blueprint.lighting);
  studio.postFx.configure({ grade: "golden-cinema", bloomStrength: 0.4 });
  studio.audio.setSoundscape("ocean-surf", 0.22);

  return {
    update(dt, input, mode) {
      studio.particles.update(dt);
    },
    reset() {},
    continueRun() {},
    dispose() {}
  };
}
\`\`\`

## 2. Player One Runtime SDK (\`ctx.sdk\` & \`window.PlayerOneSDK\`)
- \`sdk.sendScore(score)\`, \`sdk.levelComplete(wave)\`, \`sdk.showInterstitial(placement)\`, \`sdk.showRewarded(placement)\`, \`sdk.saveData(key, value)\`, \`sdk.loadData(key)\`.
- Host containers attach \`window.PlayerOneSDK\` (\`ready\`, \`sessionStart\`, \`sessionEnd\`, \`submitScore\`, \`levelComplete\`, \`onPause\`, \`onResume\`, \`onAudioChange\`, \`requestBreak\`, \`storage\`).
`;

const MCP_TOOLS = [
  {
    name: "get_sdk_spec",
    description:
      "Returns the first-party Player One 3D Engine (Three.js + Anime.js) & SDK specification, createGame(ctx) contract, and window.PlayerOneSDK runtime hooks.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_design_library",
    description:
      "Returns the complete agent-only 7-pillar Player One Engine Library: 18 playable archetypes, 10 deep technique systems (studio.systems), GLSL shaders/water/skies/biomes, GPU VFX & stylized post-FX, Anime.js motion presets, 24 PBR prefabs, physics/camera rigs, soundscapes, style packs, and any custom normalized modules.",
    inputSchema: {
      type: "object",
      properties: {
        section: {
          type: "string",
          enum: ["all", "archetypes", "systems", "styles", "animations", "motion", "shaders", "vfx", "prefabs", "worldcraft", "modules"],
          description: "Optional catalog filter.",
        },
      },
    },
  },
  {
    name: "ingest_threejs_module",
    description:
      "Agent-Only Snippet Normalizer: converts raw Three.js, GLSL shader, particle, or camera inspiration source code into a clean, commercially safe, sandbox-verified Player One lifecycle module (mount/update/setParams/dispose) and registers it for immediate use in future one-prompt games.",
    inputSchema: {
      type: "object",
      properties: {
        sourceCode: {
          type: "string",
          description: "Raw Three.js or GLSL inspiration snippet to distill and normalize.",
        },
        name: {
          type: "string",
          description: "Optional display name for the normalized engine module.",
        },
        category: {
          type: "string",
          enum: ["shader", "world", "vfx", "physics", "camera", "motion", "prefab"],
          description: "Target engine pillar category.",
        },
        notes: {
          type: "string",
          description: "Optional notes about intended visual style or parameters.",
        },
      },
      required: ["sourceCode"],
    },
  },
  {
    name: "list_showcase_templates",
    description:
      "Lists the 6 built-in playable 3D reference games (racer, shooter, platformer, maze, arena, dodger) for fast composition or remixing.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "generate_artwork",
    description:
      "Runs the Player One ADK Art Director + Nano Banana image pipeline to generate a unique 1:1 commercial game icon, 16:9 start-screen cover artwork, and matched livery palette.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Game title." },
        genre: {
          type: "string",
          enum: ["racer", "shooter", "platformer", "maze", "arena", "dodger"],
        },
        concept: { type: "string", description: "World and hero visual description." },
        stylePrompt: { type: "string", description: "Optional art direction style override." },
        quality: { type: "string", enum: ["fast", "hd"] },
      },
      required: ["title", "genre", "concept"],
    },
  },
  {
    name: "assemble_3d_game",
    description:
      "Assembles a complete playable 3D Three.js + Anime.js game (blueprint + createGame(ctx) source) by dynamically composing Player One's 6 internal engine pillars, style packs, and custom normalized modules.",
    inputSchema: {
      type: "object",
      properties: {
        genre: {
          type: "string",
          enum: ["racer", "shooter", "platformer", "maze", "arena", "dodger"],
          description: "3D game genre.",
        },
        concept: {
          type: "string",
          description: "Creative concept and world description.",
        },
        stylePackId: {
          type: "string",
          description: "Optional Design Style Pack ID from list_design_library.",
        },
        animationIds: {
          type: "array",
          items: { type: "string" },
          description: "Optional list of Motion/Animation Preset IDs to incorporate.",
        },
        lighting: {
          type: "string",
          enum: ["golden-dusk", "emerald-ruins", "deep-orbital", "alpine-twilight"],
          description: "Atmospheric lighting preset.",
        },
        mechanic: {
          type: "string",
          description: "Optional signature gameplay mechanic.",
        },
      },
      required: ["genre", "concept"],
    },
  },
  {
    name: "remix_3d_game",
    description:
      "Applies a focused live modification to an existing createGame(ctx) source script while preserving 60fps performance and PlayerOneSDK lifecycle hooks.",
    inputSchema: {
      type: "object",
      properties: {
        source: {
          type: "string",
          description: "Current JavaScript source containing function createGame(ctx).",
        },
        instruction: {
          type: "string",
          description: "Natural-language change request or library preset to apply.",
        },
      },
      required: ["source", "instruction"],
    },
  },
];

function extractCreateGameSource(raw: string): string {
  let text = raw.trim();
  const fenceMatch = text.match(/```(?:javascript|js|ts)?\s*([\s\S]*?)```/i);
  if (fenceMatch) {
    text = fenceMatch[1].trim();
  }
  const idx = text.indexOf("function createGame");
  if (idx > 0) {
    text = text.slice(idx);
  }
  return text.trim();
}

async function callServerGeminiText(req: Request, prompt: string, temperature = 0.35): Promise<string> {
  const model = CONFIG.FLASH_MODEL;
  const guard = checkModelCallGuardrails(req, model, false);
  if (!guard.ok) {
    throw new Error(guard.message);
  }
  const apiKey = getServerApiKey();
  if (!apiKey) {
    throw new Error("Server missing GEMINI_API_KEY");
  }
  const res = await fetch(`${UPSTREAM}/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens: 8192,
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini upstream HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

export function createPlaydropMcpRouter(): Router {
  const router = express.Router();
  router.use(express.json({ limit: "2mb" }));

  // 1. GET /api/mcp/manifest — First-party Player One Builder MCP manifest
  router.get("/manifest", (_req: Request, res: Response) => {
    res.status(200).json({
      name: "player-one-builder-mcp",
      title: "Player One Builder MCP Server",
      version: "2.0.0",
      protocolVersion: "2024-11-05",
      capabilities: {
        tools: { listChanged: false },
      },
      visibilityModes: ["public", "unlisted", "private"],
      tools: MCP_TOOLS,
    });
  });

  // 2. GET /api/mcp/library — Direct HTTP inspection of the Agent-Only 6-Pillar Engine Library
  router.get("/library", (req: Request, res: Response) => {
    const section = typeof req.query.section === "string" ? req.query.section : "all";
    res.status(200).json({
      ok: true,
      ...getDesignLibrarySnapshot(section),
      customNormalizedModules: listCustomNormalizedModules(),
    });
  });

  // 3. GET /api/mcp/docs — Direct SDK specification fetch
  router.get("/docs", (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      specification: PLAYER_ONE_SDK_SPEC,
      showcaseTemplates: SHOWCASE_GAMES.map((g) => ({
        id: g.id,
        genre: g.blueprint.genre,
        title: g.blueprint.title,
        tagline: g.blueprint.tagline,
      })),
    });
  });

  // 4. POST /api/mcp — Standard JSON-RPC 2.0 MCP endpoint (initialize, tools/list, tools/call)
  router.post("/", async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const jsonrpc = "2.0";
    const id = body.id !== undefined ? body.id : 1;
    const method = typeof body.method === "string" ? body.method : "";
    const params = body.params && typeof body.params === "object" ? body.params : {};

    if (method === "initialize") {
      res.status(200).json({
        jsonrpc,
        id,
        result: {
          protocolVersion: "2024-11-05",
          serverInfo: {
            name: "player-one-builder-mcp",
            version: "2.0.0",
          },
          capabilities: {
            tools: {},
          },
        },
      });
      return;
    }

    if (method === "tools/list") {
      res.status(200).json({
        jsonrpc,
        id,
        result: {
          tools: MCP_TOOLS,
        },
      });
      return;
    }

    if (method === "tools/call") {
      const toolName = typeof params.name === "string" ? params.name : "";
      const args = params.arguments && typeof params.arguments === "object" ? params.arguments : {};

      try {
        if (toolName === "get_sdk_spec" || toolName === "get_documentation") {
          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [{ type: "text", text: PLAYER_ONE_SDK_SPEC }],
            },
          });
          return;
        }

        if (toolName === "list_design_library" || toolName === "list_engine_modules") {
          const snapshot = {
            ...getDesignLibrarySnapshot(
              typeof args.section === "string" ? args.section : "all"
            ),
            customNormalizedModules: listCustomNormalizedModules(),
          };
          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(snapshot, null, 2) }],
            },
          });
          return;
        }

        if (toolName === "ingest_threejs_module") {
          const normalized = await normalizeThreeJsSnippet({
            sourceCode: String(args.sourceCode || ""),
            name: typeof args.name === "string" ? args.name : undefined,
            category: typeof args.category === "string" ? (args.category as NormalizedModuleCategory) : undefined,
            notes: typeof args.notes === "string" ? args.notes : undefined,
          });
          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      ok: true,
                      registeredModule: normalized,
                      totalCustomModules: listCustomNormalizedModules().length,
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          });
          return;
        }

        if (toolName === "list_showcase_templates") {
          const list = SHOWCASE_GAMES.map((g) => ({
            id: g.id,
            genre: g.blueprint.genre,
            title: g.blueprint.title,
            tagline: g.blueprint.tagline,
            signatureMechanic: g.blueprint.signatureMechanic,
          }));
          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(list, null, 2) }],
            },
          });
          return;
        }

        if (toolName === "generate_artwork") {
          const genre = (["racer", "shooter", "platformer", "maze", "arena", "dodger"].includes(
            String(args.genre)
          )
            ? String(args.genre)
            : "racer") as GameGenre3D;
          const concept = String(args.concept || "High-speed canyon racer").slice(0, 300);
          const blueprint = buildFallbackBlueprint({
            genre,
            concept,
            lighting: "golden-dusk",
            creator: "Player One Agent",
            mechanic: "",
          });
          if (typeof args.title === "string" && args.title.trim()) {
            blueprint.title = args.title.trim().slice(0, 60);
          }

          const apiKey = getServerApiKey();
          if (!apiKey) {
            throw new Error("GEMINI_API_KEY is not configured on the server.");
          }
          const artResult = await runAdkArtDirectionStudio({
            apiKey,
            blueprint,
            concept,
            stylePrompt: typeof args.stylePrompt === "string" ? args.stylePrompt : undefined,
            quality: args.quality === "hd" ? "hd" : "fast",
            generateBanner: true,
          });

          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: JSON.stringify(
                    {
                      title: blueprint.title,
                      modelUsed: artResult.modelUsed,
                      artDirection: artResult.artDirection,
                      decal: artResult.decal,
                      hasIconArtwork: Boolean(artResult.iconDataUrl),
                      hasBannerArtwork: Boolean(artResult.bannerDataUrl),
                    },
                    null,
                    2
                  ),
                },
              ],
            },
          });
          return;
        }

        if (toolName === "assemble_3d_game" || toolName === "generate_3d_game") {
          const genre = (["racer", "shooter", "platformer", "maze", "arena", "dodger"].includes(
            String(args.genre)
          )
            ? String(args.genre)
            : "racer") as GameGenre3D;

          const stylePack = DESIGN_STYLE_PACKS.find((s) => s.id === String(args.stylePackId || ""));
          const lighting = (["golden-dusk", "emerald-ruins", "deep-orbital", "alpine-twilight"].includes(
            String(args.lighting)
          )
            ? String(args.lighting)
            : stylePack?.lighting || "golden-dusk") as LightingPresetId;

          const concept = String(args.concept || "High-speed crimson cyber canyon").slice(0, 300);
          const mechanic = String(args.mechanic || "Precision drift & overdrive boost").slice(
            0,
            180
          );
          const requestedAnims = Array.isArray(args.animationIds)
            ? args.animationIds.map((x: unknown) => String(x)).slice(0, 6)
            : [];

          const refGame = getShowcaseByGenre(genre);
          const blueprint: Game3DBlueprint = buildFallbackBlueprint({
            genre,
            concept,
            lighting,
            creator: "Player One Agent",
            mechanic,
          });
          if (stylePack) {
            blueprint.accentColor = stylePack.primaryColor;
            blueprint.secondaryColor = stylePack.accentColor;
          }

          const customBlock = getCustomModulesPromptBlock();
          const prompt = `You are a Principal Three.js + Anime.js WebGL2 Game Architect for Player One.
Write a complete, self-contained 3D game script defining \`function createGame(ctx)\` for this blueprint:
${JSON.stringify(blueprint, null, 2)}

${stylePack ? `SELECTED DESIGN STYLE PACK:\n${JSON.stringify(stylePack, null, 2)}\n` : ""}
${requestedAnims.length > 0 ? `REQUESTED MOTION PRESETS: ${requestedAnims.join(", ")}\n` : ""}
${PLAYER_ONE_SDK_SPEC}
${customBlock}

REFERENCE TEMPLATE (${refGame.blueprint.title}):
\`\`\`javascript
${refGame.source}
\`\`\`

Return ONLY valid JavaScript starting with \`function createGame(ctx) {\`.`;

          let source = refGame.source;
          try {
            const raw = await callServerGeminiText(req, prompt, 0.35);
            const extracted = extractCreateGameSource(raw);
            if (extracted.includes("function createGame")) {
              source = extracted;
            }
          } catch {
            // Fallback to reference template if GEMINI_API_KEY is not configured
          }

          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify({ blueprint, source }, null, 2) }],
            },
          });
          return;
        }

        if (toolName === "remix_3d_game" || toolName === "tweak_3d_game") {
          const currentSource = String(args.source || "");
          const instruction = String(args.instruction || "").slice(0, 400);
          if (!currentSource.includes("function createGame")) {
            res.status(200).json({
              jsonrpc,
              id,
              error: {
                code: -32602,
                message: "source must contain function createGame(ctx)",
              },
            });
            return;
          }

          const prompt = `You are a Principal Three.js + Anime.js WebGL2 Game Engineer for Player One.
Apply this live edit to the 3D game below:
INSTRUCTION: "${instruction}"

CURRENT SOURCE:
\`\`\`javascript
${currentSource}
\`\`\`

Return ONLY the updated JavaScript starting with \`function createGame(ctx) {\`.`;

          const raw = await callServerGeminiText(req, prompt, 0.3);
          const updatedSource = extractCreateGameSource(raw);

          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [{ type: "text", text: updatedSource }],
            },
          });
          return;
        }

        res.status(200).json({
          jsonrpc,
          id,
          error: {
            code: -32601,
            message: `Unknown Player One MCP tool: ${toolName}`,
          },
        });
        return;
      } catch (err) {
        res.status(200).json({
          jsonrpc,
          id,
          error: {
            code: -32000,
            message: err instanceof Error ? err.message : "Player One MCP tool execution failed",
          },
        });
        return;
      }
    }

    res.status(200).json({
      jsonrpc,
      id,
      error: {
        code: -32601,
        message: `Unsupported JSON-RPC method "${method}". Supported: initialize, tools/list, tools/call`,
      },
    });
  });

  return router;
}
