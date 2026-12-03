import express, { type Router } from "express";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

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
      description: "Bold 2-3 word title in Title Case, e.g. Solaris Drift or Obsidian Sky",
    },
    tagline: {
      type: Type.STRING,
      description: "Punchy 5-10 word hook describing the 3D action",
    },
    genre: {
      type: Type.STRING,
      enum: ["racer", "shooter", "platformer", "maze", "arena", "dodger"],
    },
    lighting: {
      type: Type.STRING,
      enum: ["golden-dusk", "emerald-ruins", "deep-orbital", "alpine-twilight"],
    },
    creator: { type: Type.STRING },
    heroName: { type: Type.STRING },
    heroSpec: {
      type: Type.STRING,
      description: "Detailed 3D silhouette & material description for composite 6-10 part PBR hero",
    },
    worldSpec: {
      type: Type.STRING,
      description: "3D environment landmarks, terrain, and natural horizon perimeter",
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
      description: "Hex color like #f59e0b for hero/accent PBR highlights",
    },
    secondaryColor: {
      type: Type.STRING,
      description: "Complementary hex color like #38bdf8 for energy/emissives",
    },
  },
};

const STUDIO_SDK_REFERENCE = `
AVAILABLE RUNTIME CONTRACT:
You MUST return ONLY pure JavaScript code (no markdown fences, no import/export statements) defining a single function:
function createGame(ctx) { ... return { update(dt, input, mode) {}, reset() {}, dispose() {} }; }

Inside createGame(ctx), you receive:
- ctx.THREE: Full Three.js r170 namespace (Scene, Group, Mesh, InstancedMesh, Vector3, Quaternion, Color, MathUtils, ExtrudeGeometry, LatheGeometry, TubeGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, IcosahedronGeometry, OctahedronGeometry, SphereGeometry, PlaneGeometry, Shape, CatmullRomCurve3, MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, PointLight, SpotLight, etc.)
- ctx.scene: THREE.Scene (already configured with studio RoomEnvironment reflections!)
- ctx.camera: THREE.PerspectiveCamera (manage smoothly via ctx.studio.cameraRig or damped Vector3 lerps)
- ctx.renderer: THREE.WebGLRenderer (ACESFilmicToneMapping, SRGBColorSpace, shadows enabled on GPU)
- ctx.isSoftwareGl: boolean (true on software WebGL — NEVER change geometry/logic based on it)
- ctx.blueprint: The Game3DBlueprint JSON object
- ctx.studio:
  * ctx.studio.setupLighting(lightingPresetId): Sets up calibrated 3-point warm/cool lighting, shadow frustum, horizon-matched FogExp2, and procedural gradient SkyDome. Returns { keyLight, hemiLight, rimLight, palette }.
  * ctx.studio.textures: Procedural high-res PBR CanvasTextures (already SRGBColorSpace + max anisotropy):
    - asphalt(repeatX, repeatY)
    - gridFloor(accentHex, bgHex, repeatX, repeatY)
    - stoneTile(repeatX, repeatY)
    - sandstone(repeatX, repeatY)
    - brushedMetal(repeatX, repeatY)
    - carbonFiber(repeatX, repeatY)
    - woodPlank(repeatX, repeatY)
    - contactShadow()
  * ctx.studio.materials:
    - metal(hex, roughness=0.22, metalness=0.88)
    - painted(hex, clearcoat=0.85, roughness=0.28)
    - emissive(hex, intensity=1.6)
    - glass(hex, opacity=0.4)
    - matte(hex, roughness=0.82)
  * ctx.studio.prefabs: Composite 6-10 part PBR THREE.Group builders (bottom-center pivoted, castShadow/receiveShadow enabled):
    - createHoverRacer(primaryHex, accentHex)
    - createStarfighter(primaryHex, accentHex)
    - createExplorerBot(primaryHex, accentHex)
    - createGuardianDrone(primaryHex, accentHex)
    - createMeteorRock(coreHex)
    - createPineTree(foliageHex, trunkHex)
    - createCrystalCluster(hex)
    - createTemplePillar(stoneHex, accentHex)
    - createEnergyGate(accentHex)
    - createCollectibleShard(hex)
  * ctx.studio.behaviors (GDevelop-inspired reusable zero-GC 3D gameplay & world-taste behaviors — use these for crisp AAA feel!):
    - createPlatformerBody({ gravity=32, jumpSpeed=14.5, maxJumps=2, coyoteTime=0.14, jumpBuffer=0.14 }): returns { vy, grounded, jumpsLeft, step(dt, groundY, currentY, jumpPressed, jumpHeld) => { y, jumped, landed }, reset() }
    - createTopDownMotor({ maxSpeed=18, accel=58, drag=12, dashSpeed=36, dashDuration=0.18, dashCooldown=1.4 }): returns { vx, vz, dashTimer, dashCooldown, step(dt, inputX, inputZ, dashPressed) => { dx, dz, speed, heading, dashed }, reset() }
    - createTurretBrain({ range=42, fireInterval=1.1, projectileSpeed=38 }): predictive lead-aiming enemy brain returning { update(dt, origin, target, targetVel) => { shouldFire, aimDir, distance }, reset() }
    - createHomingChaser({ maxSpeed=13, turnRate=4.2, orbitRadius=0 }): smooth steering chaser returning { step(dt, pos, target) => { dx, dz, heading, distance }, reset() }
    - createWaveDirector({ baseSpawnInterval=1.6, waveDuration=22, bossEvery=3 }): automatic pacing & boss-wave director returning { wave, elapsed, update(dt) => { shouldSpawn, waveChanged, isBossWave, wave, difficulty }, reset() }
    - createWorldTasteRig({ radius=96, accentHex, silhouetteCount=14, includeHorizonRing=true }): StarKnightt world-taste spatial framing rig — generates sculpted distant horizon monoliths, atmospheric spires, and glowing horizon framing arcs so every world looks like an artisanal indie 3D showcase!
  * ctx.studio.createContactShadow(radius): Returns soft grounded shadow Mesh to attach under floating/ground actors.
  * ctx.studio.hitStop(seconds=0.055): Triggers a crisp AAA micro hit-stop freeze on heavy collisions, boss hits, or explosions!
  * ctx.studio.particles:
    - burst(positionVec3, colorHex, count=14, speed=8)
    - ring(positionVec3, colorHex, maxScale=4)
    - update(dt)  // MUST be called inside your update(dt) loop!
  * ctx.studio.audio:
    - play(name): "jump" | "shoot" | "hit" | "coin" | "boost" | "explosion" | "shield" | "dash" | "win" | "gameover"
  * ctx.studio.cameraRig:
    - follow(targetPosVec3, offsetVec3, lookAheadVec3, dt, smooth=6, bankAngle=0)
    - orbitAttract(centerVec3, radius, height, speed, elapsed)
    - shake(intensity)
    - setFov(targetFov, dt)
    - getCameraMode(): "follow" | "wide" | "cinematic" (automatically changes when user clicks Camera button!)
- ctx.hud:
  * ctx.hud.setScore(n)
  * ctx.hud.addScore(delta)
  * ctx.hud.setLives(n)
  * ctx.hud.setWave(n)
  * ctx.hud.setCombo(n)
  * ctx.hud.setSpeed(n)  // optional speed/altitude telemetry
  * ctx.hud.setEnergy(pct0to100) // special ability meter
  * ctx.hud.toast(message) // brief in-world feedback (e.g. "PHASE SHIELD ACTIVE", "WAVE 2")
  * ctx.hud.gameOver(reason)
- ctx.sdk (Unified Google GameSnacks + Playgama Bridge Distribution SDK — lifecycle, scoring, pause/resume & mute are auto-wired by the host!):
  * ctx.sdk.levelComplete(level): Optional call when clearing a wave/level (auto-called when hud.setWave increases)
  * ctx.sdk.saveData(key, value) / ctx.sdk.loadData(key): Cross-platform cloud/local persistence

INPUT OBJECT passed into update(dt, input, mode):
- input.left, input.right, input.up, input.down (WASD + Arrow keys + Mobile Touch-Drag!)
- input.action (Space / Z / Left-Click / Mobile Action Button)
- input.actionPressed (true only on press frame)
- input.special (Shift / X / E / Right-Click / Mobile Boost Button)
- input.specialPressed (true only on press frame)
- input.pointerX (-1 to 1 normalized canvas X), input.pointerY (-1 to 1)
- mode: "attract" | "playing" | "gameover"
  * CRITICAL: When mode === "attract", animate the living 3D world beautifully and run an AI autopilot for the hero while calling ctx.studio.cameraRig.orbitAttract(...) or cinematic flyby so the scene looks breathtaking immediately on load!
  * When mode === "playing", obey player input responsively with tight, satisfying arcade-3D game feel!
  * When mode === "gameover", gently slow camera motion while particles/lights keep breathing.

STRICT AAA GRAPHICS, WORLD-TASTE ART DIRECTION & GAME-FEEL RULES (PLAYER ONE ENGINE):
1. WORLD-TASTE ART DIRECTION (StarKnightt Standard): Every world MUST compose three distinct depth planes — crisp tactile foreground hero/track, richly lit midground landmarks/gates/archways, and atmospheric background silhouettes (use ctx.studio.behaviors.createWorldTasteRig(...) plus custom focal monuments). Pair warm key lighting with cool atmospheric rim separation and clear figure-ground contrast so every screenshot looks like an award-winning artisanal WebGL experience!
2. ZERO single-primitive heroes or enemies! Either customize & augment a composite prefab from ctx.studio.prefabs OR construct bespoke 8-12 part THREE.Group models using ExtrudeGeometry, LatheGeometry, TubeGeometry, beveled silhouettes, anisotropic metals (studio.materials.metal), clearcoat paint (studio.materials.painted), varied roughness (>= 0.25 delta between adjacent parts), and grounded bottom-center pivots.
3. GDEVELOP-STYLE BEHAVIOR COMPOSITION: Prefer ctx.studio.behaviors (createPlatformerBody, createTopDownMotor, createTurretBrain, createHomingChaser, createWaveDirector) for buttery-smooth coyote-time jumps, dash inertia, predictive enemy aim, and escalating boss waves instead of rough ad-hoc physics!
4. Selective HDR Bloom Mastery: Hardware GPUs run UnrealBloomPass (threshold 0.92). Reserve studio.materials.emissive(hex, 1.6..2.6) strictly for thrusters, energy cores, collectible shards, projectiles, and architectural light strips so they glow cinematically against rich matte/metallic surfaces!
5. Natural outdoor perimeters & environmental storytelling: Outdoor worlds MUST extend terrain far toward the horizon with mountains/cliffs/trees/monoliths/floating sky beacons and horizon-matched fog fade-off — never box an outdoor arena inside flat rectangular walls in a void.
6. Zero garbage collection in update(dt): Pre-allocate reusable Vector3 / Color / Object3D helpers outside update(dt).
7. Always clamp dt: const step = Math.min(dt, 0.05); and always call ctx.studio.particles.update(step).
8. Portal-ready Game Feel (GameSnacks & Playgama): Responsive on both desktop 16:9 AND narrow mobile aspect ratios; instant 1-second fun; escalating difficulty; generous forgiving hitboxes; invulnerability frames + studio.hitStop(0.05) + cameraRig.shake() + particle bursts + audio.play() on every major impact!
9. Optional Second Wind Rewarded Ad hook: Return { update, reset, continueRun, dispose } where continueRun() restores player lives to 2, refills energy to 100, clears immediate nearby hazards, and grants 2.5s invulnerability without wiping score/wave!
10. NEVER use window, document, fetch, import, export, or external asset URLs. 100% procedural Three.js code. Keep code clean, bug-free, and between 260 and 500 lines.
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

export function createForgeRouter(): Router {
  const router = express.Router();

  // 1. Generate structured 3D Game Blueprint
  router.post("/blueprint", async (req, res) => {
    try {
      const { genre, concept, lighting, creator, mechanic } = req.body || {};
      const ai = createClient();

      const prompt = [
        `Design an ultra-high-craft Player One Three.js 3D game blueprint from these creator inputs:`,
        `- Genre: ${String(genre || "racer").slice(0, 32)}`,
        `- Hero & World Concept: ${String(concept || "a sleek obsidian-crimson hover-craft racing through desert sandstone arches").slice(0, 260)}`,
        `- Lighting & Atmosphere: ${String(lighting || "golden-dusk").slice(0, 32)}`,
        `- Creator Name: ${String(creator || "Player One").slice(0, 24)}`,
        mechanic ? `- Requested Signature Mechanic: ${String(mechanic).slice(0, 120)}` : "",
        `Make it imaginative, cohesive, and tailored for layered world-taste 3D PBR art direction, sculpted landmarks, dynamic lighting, and crisp 60fps arcade-3D gameplay.`,
      ]
        .filter(Boolean)
        .join("\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction:
            "You are the lead 3D art & game director at Player One, an elite artisanal Three.js studio. Return only valid JSON matching the schema with vivid 3D visual details, layered silhouette depth, and concrete gameplay rules.",
          responseMimeType: "application/json",
          responseSchema: BLUEPRINT_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const text = (response.text || "").trim();
      const parsed = JSON.parse(text);
      res.json({ blueprint: parsed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/blueprint] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 2. Synthesize complete playable Three.js 3D game code
  router.post("/build", async (req, res) => {
    try {
      const { blueprint, referenceSource } = req.body || {};
      if (!blueprint || typeof blueprint !== "object") {
        res.status(400).json({ error: "Missing blueprint object" });
        return;
      }

      const ai = createClient();
      const prompt = [
        `Build an extremely high-quality, visually stunning, 60fps playable Three.js 3D game implementing this Game3DBlueprint:`,
        JSON.stringify(blueprint, null, 2),
        referenceSource
          ? `Here is a reference flagship game in a similar genre for architectural quality & API usage (build a genuinely bespoke, original 3D world and mechanics tailored to the blueprint above — do NOT merely rename variables):\n\n${String(referenceSource).slice(0, 9000)}`
          : "",
        `Ensure the hero, enemies, collectibles, and 3D world landmarks authentically depict the blueprint's heroSpec, worldSpec, and signatureMechanic.`,
        `Output ONLY raw JavaScript defining function createGame(ctx) { ... } with no markdown fences and no explanation.`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js graphics and gameplay engineer.\n${STUDIO_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });

      const code = extractCleanJs(response.text || "");
      if (!code.includes("function createGame")) {
        throw new Error("Generated script did not define createGame(ctx)");
      }
      res.json({ source: code });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/build] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 3. Auto-repair if client 30-tick verification catches a syntax/runtime issue
  router.post("/repair", async (req, res) => {
    try {
      const { source, error, blueprint } = req.body || {};
      if (!source || !error) {
        res.status(400).json({ error: "Missing source or error for repair" });
        return;
      }

      const ai = createClient();
      const prompt = [
        `The following Three.js game failed verification with this exact error:`,
        `ERROR: ${String(error)}`,
        blueprint ? `BLUEPRINT TITLE: ${blueprint.title} (${blueprint.genre})` : "",
        `CURRENT CODE:`,
        String(source),
        `Fix the root cause cleanly while preserving all 3D visual richness and gameplay mechanics. Return ONLY the complete fixed JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ].join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js debugger fixing a generated game module.\n${STUDIO_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        },
      });

      const fixed = extractCleanJs(response.text || "");
      if (!fixed.includes("function createGame")) {
        throw new Error("Repaired script did not define createGame(ctx)");
      }
      res.json({ source: fixed });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/repair] error:", message);
      res.status(500).json({ error: message });
    }
  });

  // 4. Live Tweak / Remix an active 3D game via natural language
  router.post("/tweak", async (req, res) => {
    try {
      const { source, instruction, blueprint } = req.body || {};
      if (!source || !instruction) {
        res.status(400).json({ error: "Missing source or tweak instruction" });
        return;
      }

      const ai = createClient();
      const prompt = [
        `Apply the user's live remix request to this Three.js 3D game while keeping it 100% playable, visually cohesive, and bug-free:`,
        `USER REMIX REQUEST: ${String(instruction).slice(0, 400)}`,
        blueprint ? `GAME BLUEPRINT: ${JSON.stringify(blueprint)}` : "",
        `CURRENT GAME SOURCE:`,
        String(source),
        `Return ONLY the complete updated JavaScript defining function createGame(ctx) { ... } with no markdown fences.`,
      ].join("\n\n");

      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: prompt,
        config: {
          systemInstruction: `You are a principal Three.js gameplay & visual effects engineer applying a live creative remix to a 3D game.\n${STUDIO_SDK_REFERENCE}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        },
      });

      const updated = extractCleanJs(response.text || "");
      if (!updated.includes("function createGame")) {
        throw new Error("Tweaked script did not define createGame(ctx)");
      }
      res.json({ source: updated });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.error("[forge/tweak] error:", message);
      res.status(500).json({ error: message });
    }
  });

  return router;
}
