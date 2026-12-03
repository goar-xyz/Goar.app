import express, { type Request, type Response, type Router } from "express";
import { getServerApiKey, checkModelCallGuardrails } from "./gemini-proxy";
import { CONFIG } from "../src/config";
import { SHOWCASE_GAMES, buildFallbackBlueprint, getShowcaseByGenre } from "../src/games3d";
import type { Game3DBlueprint, GameGenre3D, LightingPresetId } from "../src/engine3d/types";

const UPSTREAM = (
  process.env.GEMINI_UPSTREAM || "https://generativelanguage.googleapis.com"
).replace(/\/$/, "");

export const PLAYDROP_SDK_DOCS = `# Player One × PlayDrop 3D Game SDK Specification (createGame Contract)

PlayDrop MCP & Player One compile self-contained 60fps Three.js 3D WebGL2 games that run immediately in the browser and can be published as instant cloud drops (\`public\`, \`unlisted\`, or \`private\`).

## 1. Entry Point Contract
Every game script MUST define a single top-level function:
\`\`\`javascript
function createGame(ctx) {
  const { THREE, scene, camera, studio, hud, blueprint, sdk } = ctx;
  const { palette } = studio.setupLighting(blueprint.lighting);
  const horizonRig = studio.behaviors.createWorldTasteRig({
    radius: 170,
    accentHex: blueprint.accentColor,
    silhouetteCount: 28,
    includeHorizonRing: true,
  });

  // Return the 60fps lifecycle controller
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

## 2. StudioKit & GDevelop-Style Zero-GC Behaviors (\`ctx.studio\`)
- \`studio.setupLighting(presetId)\`: Configures sky dome, atmospheric exponential fog, directional key light with shadows, hemisphere fill, and rim backlight (\`"golden-dusk"\` | \`"emerald-ruins"\` | \`"deep-orbital"\` | \`"alpine-twilight"\`).
- \`studio.textures\`: \`asphalt()\`, \`gridFloor(accentHex, bgHex)\`, \`stoneTile()\`, \`sandstone()\`, \`brushedMetal()\`, \`carbonFiber()\`, \`woodPlank()\`, \`contactShadow()\`.
- \`studio.materials\`: \`metal(hex, roughness, metalness)\`, \`painted(hex, clearcoat, roughness)\`, \`emissive(hex, intensity)\`, \`glass(hex, opacity)\`, \`matte(hex, roughness)\`.
- \`studio.prefabs\`: \`createHoverRacer\`, \`createStarfighter\`, \`createExplorerBot\`, \`createGuardianDrone\`, \`createMeteorRock\`, \`createPineTree\`, \`createCrystalCluster\`, \`createTemplePillar\`, \`createEnergyGate\`, \`createCollectibleShard\`.
- \`studio.behaviors\`:
  - \`createPlatformerBody({ gravity, jumpSpeed, maxJumps, coyoteTime, jumpBuffer })\`
  - \`createTopDownMotor({ maxSpeed, accel, drag, dashSpeed, dashDuration, dashCooldown })\`
  - \`createTurretBrain({ range, fireInterval, projectileSpeed })\`
  - \`createHomingChaser({ maxSpeed, turnRate, orbitRadius })\`
  - \`createWaveDirector({ baseSpawnInterval, waveDuration, bossEvery })\`
  - \`createWorldTasteRig({ radius, accentHex, silhouetteCount, includeHorizonRing })\`
- \`studio.particles\`: \`burst(pos, colorHex, count, speed)\`, \`ring(pos, colorHex, maxScale)\`, \`update(dt)\`, \`clear()\`.
- \`studio.audio.play(sfx)\`: \`"jump"\` | \`"shoot"\` | \`"hit"\` | \`"coin"\` | \`"boost"\` | \`"explosion"\` | \`"shield"\` | \`"dash"\` | \`"win"\` | \`"gameover"\` | \`"click"\`.
- \`studio.cameraRig\`: \`follow(targetPos, offset, lookAhead, dt, smooth, bankAngle)\`, \`orbitAttract(center, radius, height, speed, elapsed)\`, \`shake(intensity)\`, \`setFov(targetFov, dt)\`.

## 3. HUD & PlayDrop Cloud Bridge (\`ctx.hud\` & \`ctx.sdk\`)
- \`hud.setScore(n)\`, \`hud.addScore(delta)\`, \`hud.setLives(n)\`, \`hud.setWave(n)\`, \`hud.setCombo(n)\`, \`hud.setSpeed(n)\`, \`hud.setEnergy(0..100)\`, \`hud.toast(msg)\`, \`hud.gameOver(reason)\`.
- \`sdk.sendScore(score)\`, \`sdk.levelComplete(wave)\`, \`sdk.saveData(key, value)\`, \`sdk.loadData(key)\`.
`;

const MCP_TOOLS = [
  {
    name: "get_documentation",
    description:
      "Returns the full Player One × PlayDrop 3D Three.js game engine documentation, createGame(ctx) contract, GDevelop zero-GC 3D behaviors, and world-taste visual quality rules.",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "Optional topic filter: 'all', 'behaviors', 'prefabs', or 'sdk'.",
        },
      },
    },
  },
  {
    name: "list_showcase_templates",
    description:
      "Lists the 6 commercial-grade 3D game reference templates (racer, shooter, platformer, maze, arena, dodger) available for remixing or reference.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "generate_3d_game",
    description:
      "Generates a complete playable 3D Three.js game (blueprint + createGame(ctx) source code) from a natural-language concept using Gemini.",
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
    name: "tweak_3d_game",
    description:
      "Applies a conversational live modification to an existing 3D game's createGame(ctx) source code while preserving 60fps behavior and HUD lifecycle.",
    inputSchema: {
      type: "object",
      properties: {
        source: {
          type: "string",
          description: "Current JavaScript source containing function createGame(ctx).",
        },
        instruction: {
          type: "string",
          description: "Natural-language change request (e.g., 'Add a crimson boss wave every 3 waves').",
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

  // 1. GET /api/mcp/manifest — Human & Agent readable PlayDrop MCP manifest
  router.get("/manifest", (_req: Request, res: Response) => {
    res.status(200).json({
      name: "player-one-playdrop-mcp",
      title: "Player One × PlayDrop 3D Game Studio MCP Server",
      version: "1.0.0",
      protocolVersion: "2024-11-05",
      upstreamCompatibleWith: "https://mcp.playdrop.ai/mcp",
      pluginSkill: "playdrop-ai/playdrop-plugin",
      capabilities: {
        tools: { listChanged: false },
      },
      visibilityModes: ["public", "unlisted", "private"],
      tools: MCP_TOOLS,
    });
  });

  // 2. GET /api/mcp/docs — Direct documentation fetch
  router.get("/docs", (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      documentation: PLAYDROP_SDK_DOCS,
      showcaseGenres: SHOWCASE_GAMES.map((g) => ({
        id: g.id,
        genre: g.blueprint.genre,
        title: g.blueprint.title,
        tagline: g.blueprint.tagline,
      })),
    });
  });

  // 3. POST /api/mcp — Standard JSON-RPC 2.0 MCP endpoint (initialize, tools/list, tools/call)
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
            name: "player-one-playdrop-mcp",
            version: "1.0.0",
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
        if (toolName === "get_documentation") {
          res.status(200).json({
            jsonrpc,
            id,
            result: {
              content: [
                {
                  type: "text",
                  text: PLAYDROP_SDK_DOCS,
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
              content: [
                {
                  type: "text",
                  text: JSON.stringify(list, null, 2),
                },
              ],
            },
          });
          return;
        }

        if (toolName === "generate_3d_game") {
          const genre = (["racer", "shooter", "platformer", "maze", "arena", "dodger"].includes(
            String(args.genre)
          )
            ? String(args.genre)
            : "racer") as GameGenre3D;
          const lighting = ([
            "golden-dusk",
            "emerald-ruins",
            "deep-orbital",
            "alpine-twilight",
          ].includes(String(args.lighting))
            ? String(args.lighting)
            : "golden-dusk") as LightingPresetId;
          const concept = String(args.concept || "High-speed crimson cyber canyon").slice(0, 300);
          const mechanic = String(args.mechanic || "Precision drift & overdrive boost").slice(
            0,
            180
          );

          const refGame = getShowcaseByGenre(genre);
          const blueprint: Game3DBlueprint = buildFallbackBlueprint({
            genre,
            concept,
            lighting,
            creator: "PlayDrop Agent",
            mechanic,
          });

          const prompt = `You are a Principal Three.js WebGL2 Game Architect for Player One × PlayDrop.
Write a complete, self-contained 3D game script defining \`function createGame(ctx)\` for this blueprint:
${JSON.stringify(blueprint, null, 2)}

${PLAYDROP_SDK_DOCS}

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
              content: [
                {
                  type: "text",
                  text: JSON.stringify({ blueprint, source }, null, 2),
                },
              ],
            },
          });
          return;
        }

        if (toolName === "tweak_3d_game") {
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

          const prompt = `You are a Principal Three.js WebGL2 Game Engineer for Player One × PlayDrop.
Apply this conversational live edit to the 3D game below:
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
              content: [
                {
                  type: "text",
                  text: updatedSource,
                },
              ],
            },
          });
          return;
        }

        res.status(200).json({
          jsonrpc,
          id,
          error: {
            code: -32601,
            message: `Unknown PlayDrop MCP tool: ${toolName}`,
          },
        });
        return;
      } catch (err) {
        res.status(200).json({
          jsonrpc,
          id,
          error: {
            code: -32000,
            message: err instanceof Error ? err.message : "PlayDrop MCP tool execution failed",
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
