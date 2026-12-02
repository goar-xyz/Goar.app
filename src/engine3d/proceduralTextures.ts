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
