import * as THREE from "three";

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, anisotropy);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createTextureFactory(maxAnisotropy: number, track: (t: THREE.Texture) => void) {
  return {
    asphalt(repeatX = 1, repeatY = 8): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(512, 512);
      ctx.fillStyle = "#22252c";
      ctx.fillRect(0, 0, 512, 512);

      const rand = seededRand(101);
      for (let i = 0; i < 6500; i++) {
        const x = rand() * 512;
        const y = rand() * 512;
        const v = 24 + Math.floor(rand() * 34);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(x, y, 2, 2);
      }

      // Subtle tire wear streaks
      ctx.fillStyle = "rgba(12, 14, 18, 0.25)";
      ctx.fillRect(104, 0, 68, 512);
      ctx.fillRect(340, 0, 68, 512);

      // Edge shoulder stripes
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(18, 0, 10, 512);
      ctx.fillRect(484, 0, 10, 512);

      // Center dashed markings
      ctx.fillStyle = "rgba(248, 250, 252, 0.72)";
      for (let y = 16; y < 512; y += 96) {
        ctx.fillRect(250, y, 12, 54);
      }

      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    gridFloor(accentHex = "#38bdf8", bgHex = "#111827", repeatX = 12, repeatY = 12): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(512, 512);
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 512);

      // Subtle beveled panel shading
      const grad = ctx.createLinearGradient(0, 0, 512, 512);
      grad.addColorStop(0, "rgba(255,255,255,0.05)");
      grad.addColorStop(0.5, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(0,0,0,0.16)");
      ctx.fillStyle = grad;
      ctx.fillRect(8, 8, 496, 496);

      // Sub-grid hairlines
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 2;
      for (let i = 128; i < 512; i += 128) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }

      // Outer tile accent line
      ctx.strokeStyle = accentHex;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 506, 506);
      ctx.globalAlpha = 1;

      // Corner rivets
      ctx.fillStyle = accentHex;
      for (const [rx, ry] of [
        [20, 20],
        [492, 20],
        [20, 492],
        [492, 492],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    stoneTile(repeatX = 4, repeatY = 4): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(512, 512);
      ctx.fillStyle = "#3f4643";
      ctx.fillRect(0, 0, 512, 512);

      const rand = seededRand(202);
      const tiles = 4;
      const step = 512 / tiles;
      for (let ty = 0; ty < tiles; ty++) {
        for (let tx = 0; tx < tiles; tx++) {
          const offset = (ty % 2) * (step * 0.5);
          const x = (tx * step + offset) % 512;
          const y = ty * step;
          const shade = 66 + Math.floor(rand() * 24);
          ctx.fillStyle = `rgb(${shade},${shade + 6},${shade + 2})`;
          ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
          if (x + step > 512) {
            ctx.fillRect(x - 512 + 3, y + 3, step - 6, step - 6);
          }
        }
      }

      for (let i = 0; i < 4200; i++) {
        const x = rand() * 512;
        const y = rand() * 512;
        ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.1)";
        ctx.fillRect(x, y, 2, 2);
      }

      // Moss accents in mortar seams
      for (let i = 0; i < 24; i++) {
        const x = rand() * 512;
        const y = Math.floor(rand() * tiles) * step;
        ctx.fillStyle = "rgba(46, 125, 86, 0.35)";
        ctx.beginPath();
        ctx.arc(x, y, 4 + rand() * 10, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    sandstone(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(512, 512);
      const rand = seededRand(303);
      ctx.fillStyle = "#8a5338";
      ctx.fillRect(0, 0, 512, 512);

      for (let y = 0; y < 512; y += 8) {
        const wave = Math.sin(y * 0.06) * 14 + (rand() - 0.5) * 12;
        const r = Math.min(255, Math.max(0, Math.floor(142 + wave)));
        const g = Math.min(255, Math.max(0, Math.floor(86 + wave * 0.6)));
        const b = Math.min(255, Math.max(0, Math.floor(56 + wave * 0.4)));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(0, y, 512, 9);
      }

      for (let i = 0; i < 3600; i++) {
        ctx.fillStyle = rand() > 0.5 ? "rgba(255,220,180,0.08)" : "rgba(35,15,8,0.12)";
        ctx.fillRect(rand() * 512, rand() * 512, 3, 2);
      }

      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    brushedMetal(repeatX = 2, repeatY = 2): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(512, 512);
      const rand = seededRand(404);
      ctx.fillStyle = "#8d96a5";
      ctx.fillRect(0, 0, 512, 512);

      for (let i = 0; i < 900; i++) {
        const y = rand() * 512;
        const alpha = 0.04 + rand() * 0.1;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(20,25,35,${alpha})`;
        ctx.fillRect(0, y, 512, 1 + rand() * 1.5);
      }

      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    carbonFiber(repeatX = 6, repeatY = 6): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(128, 128);
      ctx.fillStyle = "#181b22";
      ctx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 16) {
        for (let x = 0; x < 128; x += 16) {
          const shift = ((y / 16) % 2) * 8;
          ctx.fillStyle = "#292e3a";
          ctx.fillRect((x + shift) % 128, y, 8, 8);
          ctx.fillStyle = "#20242e";
          ctx.fillRect((x + shift + 8) % 128, y + 8, 8, 8);
        }
      }
      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    woodPlank(repeatX = 3, repeatY = 3): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(512, 512);
      const rand = seededRand(505);
      ctx.fillStyle = "#6e472b";
      ctx.fillRect(0, 0, 512, 512);

      for (let p = 0; p < 8; p++) {
        const py = p * 64;
        const tone = (rand() - 0.5) * 18;
        ctx.fillStyle = `rgb(${110 + tone},${72 + tone * 0.7},${44 + tone * 0.5})`;
        ctx.fillRect(0, py + 2, 512, 60);
        for (let g = 0; g < 45; g++) {
          ctx.fillStyle = "rgba(38, 22, 10, 0.14)";
          ctx.fillRect(0, py + rand() * 62, 512, 1.5);
        }
      }

      const tex = configureTexture(c, maxAnisotropy, repeatX, repeatY, true);
      track(tex);
      return tex;
    },

    contactShadow(): THREE.CanvasTexture {
      const [c, ctx] = makeCanvas(128, 128);
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
      grad.addColorStop(0, "rgba(0, 0, 0, 0.65)");
      grad.addColorStop(0.55, "rgba(0, 0, 0, 0.25)");
      grad.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      track(tex);
      return tex;
    },
  };
}

export function createSkyDomeMesh(
  topHex: string,
  horizonHex: string,
  bottomHex: string
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(420, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTop: { value: new THREE.Color(topHex) },
      uHorizon: { value: new THREE.Color(horizonHex) },
      uBottom: { value: new THREE.Color(bottomHex) },
    },
    vertexShader: `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      uniform vec3 uBottom;
      varying vec3 vLocalPos;
      void main() {
        float h = normalize(vLocalPos).y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(uHorizon, uBottom, pow(clamp(-h, 0.0, 1.0), 0.7));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -100;
  return mesh;
}

// ============================================================================
// High-Craft Procedural PBR Texture Forge (Shared & Cached for Prefabs/Worlds)
// ============================================================================

export interface PbrMapTriplet {
  map: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

const pbrCache = new Map<string, PbrMapTriplet>();

function makeSafeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  return [c, ctx];
}

function wrapCanvasTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Miami Beach Streamline Moderne Art Deco hotel facade (stucco + lit/reflective windows + awnings) */
export function getArtDecoFacadeMaps(
  wallHex = "#f5efe6",
  accentHex = "#fb7185"
): PbrMapTriplet | null {
  const key = `artdeco:${wallHex}:${accentHex}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const albedoPair = makeSafeCanvas(512, 512);
  const emissivePair = makeSafeCanvas(512, 512);
  const bumpPair = makeSafeCanvas(512, 512);
  if (!albedoPair || !emissivePair || !bumpPair) return null;

  const [cA, a] = albedoPair;
  const [cE, e] = emissivePair;
  const [cB, b] = bumpPair;
  const rand = seededRand(wallHex.charCodeAt(1) * 97 + accentHex.charCodeAt(2) * 31);

  // Stucco wall base
  a.fillStyle = wallHex;
  a.fillRect(0, 0, 512, 512);
  e.fillStyle = "#000000";
  e.fillRect(0, 0, 512, 512);
  b.fillStyle = "#b8b8b8";
  b.fillRect(0, 0, 512, 512);

  // Subtle sun-baked plaster grain
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const bright = rand() > 0.5;
    a.fillStyle = bright ? "rgba(255,255,255,0.06)" : "rgba(40,28,22,0.05)";
    a.fillRect(x, y, 2, 2);
    b.fillStyle = bright ? "#c6c6c6" : "#a8a8a8";
    b.fillRect(x, y, 2, 2);
  }

  // Vertical Art Deco pilaster flutes
  for (const fx of [18, 28, 246, 258, 480, 490]) {
    a.fillStyle = "rgba(0,0,0,0.08)";
    a.fillRect(fx, 0, 5, 512);
    b.fillStyle = "#dcdcdc";
    b.fillRect(fx, 0, 5, 512);
  }

  // 5 hotel stories + ground-floor glowing café colonnade
  const floors = 5;
  const cols = 4;
  for (let fl = 0; fl < floors; fl++) {
    const y0 = 28 + fl * 74;
    // Horizontal concrete eyebrow overhang + shadow underneath
    a.fillStyle = accentHex;
    a.fillRect(0, y0 - 12, 512, 7);
    a.fillStyle = "rgba(18, 12, 22, 0.24)";
    a.fillRect(0, y0 - 5, 512, 9);
    b.fillStyle = "#ffffff";
    b.fillRect(0, y0 - 12, 512, 8);

    for (let col = 0; col < cols; col++) {
      const wx = 44 + col * 112;
      const ww = 76;
      const wh = 46;
      const lit = rand() > 0.36;

      // Recessed window sill & frame
      a.fillStyle = "#d6d3d1";
      a.fillRect(wx - 4, y0 + 2, ww + 8, wh + 8);
      b.fillStyle = "#303030";
      b.fillRect(wx, y0 + 5, ww, wh);

      if (lit) {
        const g = a.createLinearGradient(wx, y0 + 5, wx, y0 + 5 + wh);
        g.addColorStop(0, "#fde68a");
        g.addColorStop(0.55, "#fb923c");
        g.addColorStop(1, "#7c2d12");
        a.fillStyle = g;
        a.fillRect(wx, y0 + 5, ww, wh);

        const ge = e.createLinearGradient(wx, y0 + 5, wx, y0 + 5 + wh);
        ge.addColorStop(0, "#ffd88a");
        ge.addColorStop(0.7, "#e87e3c");
        ge.addColorStop(1, "#4a1d0b");
        e.fillStyle = ge;
        e.fillRect(wx, y0 + 5, ww, wh);
      } else {
        const g = a.createLinearGradient(wx, y0 + 5, wx + ww, y0 + 5 + wh);
        g.addColorStop(0, "#1e3a5f");
        g.addColorStop(0.45, "#0f172a");
        g.addColorStop(1, "#334155");
        a.fillStyle = g;
        a.fillRect(wx, y0 + 5, ww, wh);
      }

      // Window mullions & venetian blind slats
      a.fillStyle = "rgba(255,255,255,0.22)";
      a.fillRect(wx + ww * 0.5 - 2, y0 + 5, 4, wh);
      a.fillStyle = "rgba(15,23,42,0.28)";
      for (let sy = y0 + 11; sy < y0 + 26; sy += 5) {
        a.fillRect(wx, sy, ww, 2);
        e.fillStyle = "rgba(0,0,0,0.38)";
        e.fillRect(wx, sy, ww, 2);
      }
    }
  }

  // Ground-floor warm Art Deco lobby & café bay
  const gy = 406;
  a.fillStyle = "#1f2430";
  a.fillRect(0, gy, 512, 106);
  for (let bay = 0; bay < 3; bay++) {
    const bx = 28 + bay * 160;
    const g = a.createLinearGradient(bx, gy + 18, bx, gy + 98);
    g.addColorStop(0, "#fef3c7");
    g.addColorStop(0.6, "#f59e0b");
    g.addColorStop(1, "#78350f");
    a.fillStyle = g;
    a.fillRect(bx, gy + 18, 134, 80);
    e.fillStyle = "#f59e0b";
    e.fillRect(bx, gy + 18, 134, 80);

    // Striped café awning above storefront
    for (let s = 0; s < 10; s++) {
      a.fillStyle = s % 2 === 0 ? accentHex : "#fffbeb";
      a.fillRect(bx - 4 + s * 14.2, gy + 4, 14.2, 16);
    }
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 1, 1, true),
    emissiveMap: wrapCanvasTex(cE, 1, 1, true),
    bumpMap: wrapCanvasTex(cB, 1, 1, false),
  };
  pbrCache.set(key, result);
  return result;
}

/** Realistic coastal / highway / railway road PBR textures with puddles & crisp lane paint */
export function getRoadAsphaltMaps(
  style: "highway" | "coastal-boulevard" | "railway"
): PbrMapTriplet | null {
  const key = `road:${style}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const albedoPair = makeSafeCanvas(512, 512);
  const roughPair = makeSafeCanvas(512, 512);
  const bumpPair = makeSafeCanvas(512, 512);
  if (!albedoPair || !roughPair || !bumpPair) return null;

  const [cA, a] = albedoPair;
  const [cR, r] = roughPair;
  const [cB, b] = bumpPair;
  const rand = seededRand(style === "railway" ? 777 : style === "highway" ? 888 : 999);

  if (style === "railway") {
    a.fillStyle = "#483f36";
    a.fillRect(0, 0, 512, 512);
    r.fillStyle = "#e6e6e6";
    r.fillRect(0, 0, 512, 512);
    b.fillStyle = "#707070";
    b.fillRect(0, 0, 512, 512);

    // Crushed gravel granite ballast stones
    for (let i = 0; i < 12000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = 52 + Math.floor(rand() * 58);
      a.fillStyle = `rgb(${v + 8},${v + 2},${v - 6})`;
      a.fillRect(x, y, 3, 3);
      const bv = 80 + Math.floor(rand() * 140);
      b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.fillRect(x, y, 3, 3);
    }

    // Lush mossy grass shoulders on outer edges
    const lg = a.createLinearGradient(0, 0, 86, 0);
    lg.addColorStop(0, "rgba(42, 92, 46, 0.92)");
    lg.addColorStop(1, "rgba(42, 92, 46, 0)");
    a.fillStyle = lg;
    a.fillRect(0, 0, 86, 512);
    const rg = a.createLinearGradient(426, 0, 512, 0);
    rg.addColorStop(0, "rgba(42, 92, 46, 0)");
    rg.addColorStop(1, "rgba(42, 92, 46, 0.92)");
    a.fillStyle = rg;
    a.fillRect(426, 0, 86, 512);
  } else {
    const isWet = style === "highway";
    a.fillStyle = isWet ? "#161922" : "#2b2f38";
    a.fillRect(0, 0, 512, 512);
    r.fillStyle = isWet ? "#888888" : "#cfcfcf";
    r.fillRect(0, 0, 512, 512);
    b.fillStyle = "#808080";
    b.fillRect(0, 0, 512, 512);

    // Asphalt micro-aggregate grain
    for (let i = 0; i < 11000; i++) {
      const x = rand() * 512;
      const y = rand() * 512;
      const v = (isWet ? 18 : 34) + Math.floor(rand() * 34);
      a.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      a.fillRect(x, y, 2, 2);
      const bv = 95 + Math.floor(rand() * 75);
      b.fillStyle = `rgb(${bv},${bv},${bv})`;
      b.fillRect(x, y, 2, 2);
    }

    // Polished tire wear tracks
    a.fillStyle = "rgba(8, 10, 14, 0.24)";
    r.fillStyle = isWet ? "#464646" : "#a0a0a0";
    for (const tx of [108, 186, 326, 404]) {
      a.fillRect(tx - 16, 0, 32, 512);
      r.fillRect(tx - 16, 0, 32, 512);
    }

    // Reflective rain puddles for nightdrive highway
    if (isWet) {
      for (let p = 0; p < 18; p++) {
        const px = 48 + rand() * 416;
        const py = rand() * 512;
        const rx = 22 + rand() * 44;
        const ry = 36 + rand() * 72;
        const pg = r.createRadialGradient(px, py, 4, px, py, Math.max(rx, ry));
        pg.addColorStop(0, "#101010");
        pg.addColorStop(0.65, "#282828");
        pg.addColorStop(1, "rgba(120,120,120,0)");
        r.fillStyle = pg;
        r.beginPath();
        r.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
        r.fill();
      }
    }

    // Concrete sidewalk / curb shoulders on edges
    a.fillStyle = style === "coastal-boulevard" ? "#d6cfc2" : "#3a3f4a";
    a.fillRect(0, 0, 26, 512);
    a.fillRect(486, 0, 26, 512);
    a.fillStyle = "#111318";
    a.fillRect(26, 0, 4, 512);
    a.fillRect(482, 0, 4, 512);

    // Crisp shoulder white lines
    a.fillStyle = "rgba(248, 250, 252, 0.85)";
    a.fillRect(38, 0, 6, 512);
    a.fillRect(468, 0, 6, 512);

    // Double golden centerline
    a.fillStyle = style === "coastal-boulevard" ? "#f59e0b" : "#fbbf24";
    a.fillRect(247, 0, 6, 512);
    a.fillRect(259, 0, 6, 512);

    // Subtle white lane dashes on left & right carriageways
    a.fillStyle = "rgba(241, 245, 249, 0.72)";
    for (let y = 18; y < 512; y += 96) {
      a.fillRect(142, y, 6, 46);
      a.fillRect(364, y, 6, 46);
    }
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 1, 16, true),
    roughnessMap: wrapCanvasTex(cR, 1, 16, false),
    bumpMap: wrapCanvasTex(cB, 1, 16, false),
  };
  pbrCache.set(key, result);
  return result;
}

/** Weathered corrugated steel shipping container (ribs, rust streaks, cargo stencils) */
export function getContainerMaps(colorHex = "#991b1b"): PbrMapTriplet | null {
  const key = `container:${colorHex}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const albedoPair = makeSafeCanvas(512, 256);
  const bumpPair = makeSafeCanvas(512, 256);
  const roughPair = makeSafeCanvas(512, 256);
  if (!albedoPair || !bumpPair || !roughPair) return null;

  const [cA, a] = albedoPair;
  const [cB, b] = bumpPair;
  const [cR, r] = roughPair;
  const rand = seededRand(colorHex.charCodeAt(1) * 53 + colorHex.charCodeAt(3) * 19);

  a.fillStyle = colorHex;
  a.fillRect(0, 0, 512, 256);
  r.fillStyle = "#9e9e9e";
  r.fillRect(0, 0, 512, 256);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, 512, 256);

  // Deep corrugated steel vertical ribs
  for (let x = 16; x < 496; x += 18) {
    const g = a.createLinearGradient(x, 0, x + 18, 0);
    g.addColorStop(0, "rgba(0,0,0,0.34)");
    g.addColorStop(0.28, "rgba(255,255,255,0.14)");
    g.addColorStop(0.65, "rgba(255,255,255,0.04)");
    g.addColorStop(1, "rgba(0,0,0,0.28)");
    a.fillStyle = g;
    a.fillRect(x, 18, 18, 220);

    const bg = b.createLinearGradient(x, 0, x + 18, 0);
    bg.addColorStop(0, "#303030");
    bg.addColorStop(0.35, "#e6e6e6");
    bg.addColorStop(0.7, "#d4d4d4");
    bg.addColorStop(1, "#303030");
    b.fillStyle = bg;
    b.fillRect(x, 18, 18, 220);
  }

  // Heavy top & bottom structural steel rail beams
  a.fillStyle = "rgba(15, 18, 24, 0.55)";
  a.fillRect(0, 0, 512, 18);
  a.fillRect(0, 238, 512, 18);
  a.fillRect(0, 0, 16, 256);
  a.fillRect(496, 0, 16, 256);

  // Weathering rain streaks & rust flecks
  for (let i = 0; i < 65; i++) {
    const rx = rand() * 512;
    const ry = rand() * 120;
    const rh = 30 + rand() * 110;
    a.fillStyle = rand() > 0.45 ? "rgba(88, 36, 18, 0.24)" : "rgba(12, 14, 18, 0.18)";
    a.fillRect(rx, ry, 2 + rand() * 4, rh);
    r.fillStyle = "#e0e0e0";
    r.fillRect(rx, ry, 4, rh);
  }

  // Crisp industrial shipping stencil markings
  a.fillStyle = "rgba(241, 245, 249, 0.72)";
  a.font = "bold 22px monospace";
  a.fillText("IRONHOLD-07", 36, 56);
  a.font = "bold 13px monospace";
  a.fillText("MAX GROSS 30,480 KG", 36, 76);

  // Caution diagonal stripe plate near bottom right
  for (let s = 0; s < 6; s++) {
    a.fillStyle = s % 2 === 0 ? "#f59e0b" : "#111318";
    a.fillRect(410 + s * 12, 206, 12, 18);
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 1, 1, true),
    bumpMap: wrapCanvasTex(cB, 1, 1, false),
    roughnessMap: wrapCanvasTex(cR, 1, 1, false),
  };
  pbrCache.set(key, result);
  return result;
}

/** Rain-slick shipyard concrete slabs with drainage seams, hazard stripes & mirror puddles */
export function getShipyardConcreteMaps(): PbrMapTriplet | null {
  const key = "shipyard:concrete";
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const albedoPair = makeSafeCanvas(512, 512);
  const roughPair = makeSafeCanvas(512, 512);
  const bumpPair = makeSafeCanvas(512, 512);
  if (!albedoPair || !roughPair || !bumpPair) return null;

  const [cA, a] = albedoPair;
  const [cR, r] = roughPair;
  const [cB, b] = bumpPair;
  const rand = seededRand(4411);

  a.fillStyle = "#222730";
  a.fillRect(0, 0, 512, 512);
  r.fillStyle = "#a8a8a8";
  r.fillRect(0, 0, 512, 512);
  b.fillStyle = "#888888";
  b.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const v = 26 + Math.floor(rand() * 28);
    a.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    a.fillRect(x, y, 2, 2);
    const bv = 90 + Math.floor(rand() * 70);
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(x, y, 2, 2);
  }

  // Poured concrete expansion joints
  a.strokeStyle = "rgba(8, 10, 14, 0.65)";
  a.lineWidth = 4;
  b.strokeStyle = "#202020";
  b.lineWidth = 5;
  for (let k = 0; k <= 512; k += 128) {
    a.beginPath();
    a.moveTo(k, 0);
    a.lineTo(k, 512);
    a.stroke();
    a.beginPath();
    a.moveTo(0, k);
    a.lineTo(512, k);
    a.stroke();
    b.beginPath();
    b.moveTo(k, 0);
    b.lineTo(k, 512);
    b.stroke();
    b.beginPath();
    b.moveTo(0, k);
    b.lineTo(512, k);
    b.stroke();
  }

  // Faded yellow industrial bay lane markings
  a.fillStyle = "rgba(245, 158, 11, 0.42)";
  a.fillRect(14, 0, 8, 512);
  a.fillRect(0, 14, 512, 8);

  // Mirror-smooth rain puddles across the concrete
  for (let p = 0; p < 16; p++) {
    const px = rand() * 512;
    const py = rand() * 512;
    const rad = 28 + rand() * 68;
    const g = r.createRadialGradient(px, py, 4, px, py, rad);
    g.addColorStop(0, "#0b0b0b");
    g.addColorStop(0.55, "#1f1f1f");
    g.addColorStop(1, "rgba(160,160,160,0)");
    r.fillStyle = g;
    r.beginPath();
    r.arc(px, py, rad, 0, Math.PI * 2);
    r.fill();

    const ag = a.createRadialGradient(px, py, 4, px, py, rad);
    ag.addColorStop(0, "rgba(10, 16, 26, 0.32)");
    ag.addColorStop(1, "rgba(10, 16, 26, 0)");
    a.fillStyle = ag;
    a.beginPath();
    a.arc(px, py, rad, 0, Math.PI * 2);
    a.fill();
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 9, 9, true),
    roughnessMap: wrapCanvasTex(cR, 9, 9, false),
    bumpMap: wrapCanvasTex(cB, 9, 9, false),
  };
  pbrCache.set(key, result);
  return result;
}

/** Varnished mahogany marine decking with crisp ivory caulking lines */
export function getMahoganyDeckMaps(): PbrMapTriplet | null {
  const key = "boat:mahogany";
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const albedoPair = makeSafeCanvas(256, 512);
  const bumpPair = makeSafeCanvas(256, 512);
  if (!albedoPair || !bumpPair) return null;
  const [cA, a] = albedoPair;
  const [cB, b] = bumpPair;
  const rand = seededRand(612);

  a.fillStyle = "#7c3f1d";
  a.fillRect(0, 0, 256, 512);
  b.fillStyle = "#c8c8c8";
  b.fillRect(0, 0, 256, 512);

  const plankW = 32;
  for (let px = 0; px < 256; px += plankW) {
    const shift = (rand() - 0.5) * 18;
    a.fillStyle = `rgb(${128 + shift},${68 + shift * 0.6},${34 + shift * 0.4})`;
    a.fillRect(px + 2, 0, plankW - 4, 512);
    for (let g = 0; g < 32; g++) {
      a.fillStyle = "rgba(48, 18, 6, 0.16)";
      a.fillRect(px + 2 + rand() * (plankW - 4), 0, 1.5, 512);
    }
    // White marine caulk seam
    a.fillStyle = "#e7e0d3";
    a.fillRect(px, 0, 2, 512);
    b.fillStyle = "#383838";
    b.fillRect(px, 0, 2, 512);
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 1, 2, true),
    bumpMap: wrapCanvasTex(cB, 1, 2, false),
  };
  pbrCache.set(key, result);
  return result;
}

/** Serrated tropical palm frond alpha-cutout texture */
export function getPalmFrondTexture(leafHex = "#2d8a4e"): THREE.CanvasTexture | null {
  const key = `palmfrond:${leafHex}`;
  const cached = pbrCache.get(key);
  if (cached) return cached.map;

  const pair = makeSafeCanvas(256, 512);
  if (!pair) return null;
  const [c, ctx] = pair;
  ctx.clearRect(0, 0, 256, 512);

  const baseColor = new THREE.Color(leafHex);
  const tipColor = baseColor.clone().offsetHSL(0.03, 0.08, 0.14);
  const darkColor = baseColor.clone().multiplyScalar(0.62);

  // Central tapered rachis stem
  ctx.strokeStyle = `#${darkColor.getHexString()}`;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, 505);
  ctx.lineTo(128, 16);
  ctx.stroke();

  // 22 pairs of arched tropical leaflets
  const pairs = 22;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = 486 - t * 450;
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 116 + 14;
    const col = darkColor.clone().lerp(tipColor, t * 0.85);
    ctx.fillStyle = `#${col.getHexString()}`;

    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(
        128 + side * span * 0.55,
        y - 16,
        128 + side * span,
        y - 34 + t * 14
      );
      ctx.quadraticCurveTo(
        128 + side * span * 0.45,
        y - 2,
        128,
        y + 10
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  pbrCache.set(key, { map: tex });
  return tex;
}

/** Ringed tropical palm trunk bark texture */
export function getPalmBarkMaps(trunkHex = "#78533a"): PbrMapTriplet | null {
  const key = `palmbark:${trunkHex}`;
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const aPair = makeSafeCanvas(256, 512);
  const bPair = makeSafeCanvas(256, 512);
  if (!aPair || !bPair) return null;
  const [cA, a] = aPair;
  const [cB, b] = bPair;
  const rand = seededRand(831);

  a.fillStyle = trunkHex;
  a.fillRect(0, 0, 256, 512);
  b.fillStyle = "#909090";
  b.fillRect(0, 0, 256, 512);

  // Horizontal palm leaf-scar rings
  for (let y = 0; y < 512; y += 22) {
    a.fillStyle = "rgba(28, 16, 8, 0.42)";
    a.fillRect(0, y, 256, 5);
    a.fillStyle = "rgba(235, 205, 170, 0.16)";
    a.fillRect(0, y + 5, 256, 3);
    b.fillStyle = "#262626";
    b.fillRect(0, y, 256, 5);
    b.fillStyle = "#e0e0e0";
    b.fillRect(0, y + 5, 256, 4);
  }
  for (let i = 0; i < 1800; i++) {
    a.fillStyle = rand() > 0.5 ? "rgba(0,0,0,0.12)" : "rgba(255,235,210,0.08)";
    a.fillRect(rand() * 256, rand() * 512, 3, 2);
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 1, 3, true),
    bumpMap: wrapCanvasTex(cB, 1, 3, false),
  };
  pbrCache.set(key, result);
  return result;
}

/** Sun-warmed rippled beach sand texture */
export function getBeachSandMaps(): PbrMapTriplet | null {
  const key = "beach:sand";
  const cached = pbrCache.get(key);
  if (cached) return cached;

  const aPair = makeSafeCanvas(512, 512);
  const bPair = makeSafeCanvas(512, 512);
  if (!aPair || !bPair) return null;
  const [cA, a] = aPair;
  const [cB, b] = bPair;
  const rand = seededRand(905);

  a.fillStyle = "#e2c496";
  a.fillRect(0, 0, 512, 512);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, 512, 512);

  // Subtle wind-carved sand ripples
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.14) * 0.5 + 0.5;
    const tone = Math.floor(wave * 18);
    a.fillStyle = `rgba(255, 240, 205, ${0.06 + wave * 0.08})`;
    a.fillRect(0, y, 512, 2);
    const bv = 104 + tone * 3;
    b.fillStyle = `rgb(${bv},${bv},${bv})`;
    b.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 6000; i++) {
    a.fillStyle = rand() > 0.5 ? "rgba(255,250,235,0.22)" : "rgba(140,104,64,0.16)";
    a.fillRect(rand() * 512, rand() * 512, 2, 2);
  }

  const result: PbrMapTriplet = {
    map: wrapCanvasTex(cA, 8, 28, true),
    bumpMap: wrapCanvasTex(cB, 8, 28, false),
  };
  pbrCache.set(key, result);
  return result;
}

