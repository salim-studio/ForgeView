import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface PbrTexSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

export function createGrassPbr(rx = 6, ry = 2): PbrTexSet {
  const [ac, actx] = makeCanvas(256);
  const [bc, bctx] = makeCanvas(256);
  actx.fillStyle = '#1f8a3e';
  actx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const h = 4 + Math.random() * 11;
    const shade = Math.random();
    actx.strokeStyle = shade > 0.72 ? '#86efac' : shade > 0.35 ? '#22c55e' : '#14532d';
    actx.lineWidth = 1.5;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (Math.random() - 0.5) * 4, y - h);
    actx.stroke();

    bctx.strokeStyle = shade > 0.5 ? '#d0d0d0' : '#4a4a4a';
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x, y - h);
    bctx.stroke();
  }
  // Tiny scattered meadow blossoms for Astra-7 surface richness
  for (let f = 0; f < 22; f++) {
    actx.fillStyle = f % 3 === 0 ? '#fef08a' : f % 3 === 1 ? '#ffffff' : '#bae6fd';
    actx.beginPath();
    actx.arc(Math.random() * 256, Math.random() * 256, 1.4, 0, Math.PI * 2);
    actx.fill();
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

export function createBrickPbr(baseHex = '#a84a20', mortarHex = '#3c1e12', rx = 2, ry = 2): PbrTexSet {
  const [ac, actx] = makeCanvas(256);
  const [bc, bctx] = makeCanvas(256);
  actx.fillStyle = mortarHex;
  actx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#202020';
  bctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw / 2);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + off + 3;
      const y = r * bh + 3;
      actx.fillStyle = baseHex;
      actx.globalAlpha = 0.8 + Math.random() * 0.25;
      actx.fillRect(x, y, bw - 6, bh - 6);
      actx.fillStyle = '#ffffff';
      actx.globalAlpha = 0.08;
      actx.fillRect(x + 2, y + 2, bw - 10, 3);
      actx.fillStyle = '#000000';
      actx.globalAlpha = 0.14;
      actx.fillRect(x + 2, y + bh - 10, bw - 10, 4);
      actx.globalAlpha = 1;

      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(x, y, bw - 6, bh - 6);
    }
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

export function createCobblePbr(rx = 6, ry = 3): PbrTexSet {
  const [ac, actx] = makeCanvas(256);
  const [bc, bctx] = makeCanvas(256);
  actx.fillStyle = '#14171f';
  actx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, 256, 256);

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const x = c * 32 + (r % 2 ? 12 : 0) + 2;
      const y = r * 32 + 2;
      const lum = 48 + Math.floor(Math.random() * 36);
      actx.fillStyle = `rgb(${lum},${lum + 5},${lum + 14})`;
      actx.beginPath();
      actx.roundRect((x % 256) - 2, y, 27, 26, 6);
      actx.fill();

      const bv = 175 + Math.floor(Math.random() * 60);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.roundRect((x % 256) - 2, y, 27, 26, 6);
      bctx.fill();
    }
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

export function createWoodPbr(rx = 4, ry = 2): PbrTexSet {
  const [ac, actx] = makeCanvas(256);
  const [bc, bctx] = makeCanvas(256);
  actx.fillStyle = '#6c3e1c';
  actx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  for (let p = 0; p < 6; p++) {
    const py = (p * 256) / 6;
    actx.fillStyle = p % 2 === 0 ? '#784421' : '#653818';
    actx.fillRect(0, py + 2, 256, 256 / 6 - 3);
    actx.fillStyle = '#2c1708';
    actx.fillRect(0, py, 256, 2);
    bctx.fillStyle = '#222222';
    bctx.fillRect(0, py, 256, 2);

    for (let g = 0; g < 18; g++) {
      const gy = py + 4 + Math.random() * 34;
      actx.strokeStyle = 'rgba(40,18,5,0.22)';
      actx.beginPath();
      actx.moveTo(0, gy);
      actx.bezierCurveTo(85, gy + (Math.random() - 0.5) * 4, 170, gy + (Math.random() - 0.5) * 4, 256, gy);
      actx.stroke();
    }
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

export function createLavaPbr(rx = 3, ry = 2): PbrTexSet {
  const [ac, actx] = makeCanvas(256);
  const [bc, bctx] = makeCanvas(256);
  const [ec, ectx] = makeCanvas(256);
  actx.fillStyle = '#191416';
  actx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#d0d0d0';
  bctx.fillRect(0, 0, 256, 256);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 24; i++) {
    const x1 = Math.random() * 256;
    const y1 = Math.random() * 256;
    const x2 = x1 + (Math.random() - 0.5) * 140;
    const y2 = y1 + (Math.random() - 0.5) * 140;
    const w = 6 + Math.random() * 14;
    actx.strokeStyle = '#ff5a00';
    actx.lineWidth = w;
    actx.beginPath();
    actx.moveTo(x1, y1);
    actx.lineTo(x2, y2);
    actx.stroke();

    ectx.strokeStyle = '#ff7b00';
    ectx.lineWidth = w;
    ectx.beginPath();
    ectx.moveTo(x1, y1);
    ectx.lineTo(x2, y2);
    ectx.stroke();

    ectx.strokeStyle = '#ffe55c';
    ectx.lineWidth = Math.max(2, w * 0.35);
    ectx.beginPath();
    ectx.moveTo(x1, y1);
    ectx.lineTo(x2, y2);
    ectx.stroke();

    bctx.strokeStyle = '#202020';
    bctx.lineWidth = w;
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x2, y2);
    bctx.stroke();
  }
  return {
    map: finalizeTex(ac, rx, ry, true),
    bumpMap: finalizeTex(bc, rx, ry, false),
    emissiveMap: finalizeTex(ec, rx, ry, true),
  };
}

export function createQuestionBlockTex(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0, '#fde047');
  g.addColorStop(0.5, '#f59e0b');
  g.addColorStop(1, '#d97706');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, 232, 232);
  ctx.fillStyle = '#fef08a';
  for (const [rx, ry] of [
    [34, 34],
    [222, 34],
    [34, 222],
    [222, 222],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#451a03';
  ctx.font = '900 165px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 134, 140);
  ctx.fillStyle = '#fffbeb';
  ctx.fillText('?', 126, 132);
  return finalizeTex(c, 1, 1, true);
}

/** Animated RDR2-inspired procedural sky dome with Rayleigh/Mie atmospheric scattering, dual-layer volumetric clouds, crepuscular god-rays & twilight stars */
export function createSkyDome(topHex: string, midHex: string, botHex: string, sunColorHex = '#ffd28a'): THREE.Mesh {
  const geo = new THREE.SphereGeometry(95, 36, 24);
  const topC = new THREE.Color(topHex);
  const lumTop = topC.r * 0.299 + topC.g * 0.587 + topC.b * 0.114;
  const starOpacity = lumTop < 0.24 ? 0.94 : 0.08;

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: topC },
      midColor: { value: new THREE.Color(midHex) },
      botColor: { value: new THREE.Color(botHex) },
      sunDir: { value: new THREE.Vector3(0.46, 0.24, -0.85).normalize() },
      sunColor: { value: new THREE.Color(sunColorHex) },
      uTime: { value: 0 },
      uStarStrength: { value: starOpacity },
    },
    vertexShader: `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 botColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      uniform float uTime;
      uniform float uStarStrength;
      varying vec3 vLocalDir;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash2(i);
        float b = hash2(i + vec2(1.0, 0.0));
        float c = hash2(i + vec2(0.0, 1.0));
        float d = hash2(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 5; i++) {
          v += a * noise2(p);
          p = rot * p * 2.03 + vec2(11.7, 6.3);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vLocalDir);
        float h = clamp(d.y, 0.0, 1.0);

        // Deep atmospheric Rayleigh zenith -> mid -> warm horizon gradient
        vec3 col = mix(botColor, midColor, smoothstep(0.0, 0.26, h));
        col = mix(col, topColor, smoothstep(0.22, 0.82, h));

        // Warm RDR2 Mie forward-scattering golden glow near the sun & low horizon band
        float sunAmt = max(dot(d, normalize(sunDir)), 0.0);
        float horizonBand = exp(-abs(d.y) * 9.5);
        col += mix(botColor, sunColor, 0.65) * horizonBand * (0.14 + 0.16 * pow(sunAmt, 3.0));

        // Crisp solar disc + warm layered corona (clamped cleanly under bloom blowout!)
        col += sunColor * smoothstep(0.9968, 0.9994, sunAmt) * 0.82;
        col += sunColor * pow(sunAmt, 72.0) * 0.36;
        col += sunColor * pow(sunAmt, 10.0) * 0.16;

        // Subtle sunlit crepuscular rays fanning across the sky above the sun
        if (d.y > 0.0 && sunAmt > 0.3) {
          vec3 rightVec = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(sunDir)));
          vec3 upVec = cross(normalize(sunDir), rightVec);
          float rayAng = atan(dot(d, upVec), dot(d, rightVec));
          float rays = pow(max(0.0, sin(rayAng * 12.0 + uTime * 0.08) * 0.5 + 0.5), 4.0);
          col += sunColor * rays * pow(sunAmt, 5.0) * (1.0 - smoothstep(0.15, 0.72, h)) * 0.09;
        }

        // Dual-layer RDR2 volumetric clouds: high wispy cirrus + sculpted lit cumulus decks
        if (d.y > 0.025) {
          vec2 cirrusUv = (d.xz / (d.y + 0.22)) * 2.1 + vec2(uTime * 0.009, -uTime * 0.004);
          float cir = fbm(cirrusUv * vec2(1.4, 0.65));
          float cirMask = smoothstep(0.56, 0.86, cir) * smoothstep(0.05, 0.3, d.y) * 0.32;
          vec3 cirCol = mix(midColor * 0.65 + vec3(0.32), sunColor * 0.52 + vec3(0.45), pow(sunAmt, 3.0) * 0.65 + 0.25);
          col = mix(col, cirCol, cirMask);

          vec2 cloudUv = (d.xz / (d.y + 0.18)) * 1.12 + vec2(uTime * 0.012, uTime * 0.006);
          float c = fbm(cloudUv);
          float cLit = fbm(cloudUv + normalize(sunDir).xz * 0.085);
          float edgeLit = clamp((c - cLit) * 3.8 + 0.55, 0.0, 1.0);
          float cloudMask = smoothstep(0.48, 0.76, c) * smoothstep(0.025, 0.24, d.y) * (1.0 - smoothstep(0.75, 0.99, d.y) * 0.45);
          vec3 cloudShadow = mix(topColor * 0.48 + vec3(0.14, 0.17, 0.23), midColor * 0.62, 0.35);
          vec3 cloudHighlight = mix(vec3(0.86, 0.84, 0.80), sunColor * 0.95, 0.42 + pow(sunAmt, 4.0) * 0.45);
          vec3 cloudCol = mix(cloudShadow, cloudHighlight, edgeLit * 0.82 + pow(sunAmt, 4.0) * 0.25);
          col = mix(col, cloudCol, cloudMask * 0.74);
        }

        // Crisp twinkling celestial stars for dusk/night biomes
        if (d.y > 0.08 && uStarStrength > 0.05) {
          vec2 starGrid = floor((d.xz / (d.y + 0.38)) * 105.0);
          float starSeed = hash2(starGrid);
          if (starSeed > 0.991) {
            float twinkle = 0.62 + 0.38 * sin(uTime * 2.8 + starSeed * 95.0);
            col += vec3(0.92, 0.95, 1.0) * uStarStrength * twinkle * smoothstep(0.08, 0.35, d.y);
          }
        }

        gl_FragColor = vec4(clamp(col, 0.0, 0.96), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.isSkyDome = true;
  mesh.userData.skipOutline = true;
  return mesh;
}

/** Creates an animated reflective PBR water/energy surface with moving specular wave glints */
export function createAnimatedWaterMaterial(
  colorHex = '#0ea5e9',
  emissiveHex = '#0369a1',
  emissiveIntensity = 0.22,
  opacity = 0.84
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    emissive: emissiveHex,
    emissiveIntensity,
    roughness: 0.11,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: opacity < 1,
    opacity,
  });
  const uTime = { value: 0 };
  mat.userData.uTime = uTime;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterTime = uTime;
    shader.vertexShader =
      `uniform float uWaterTime;\nvarying vec3 vWaterPos;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWaterPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        transformed.y += sin(transformed.x * 0.35 + uWaterTime * 2.1) * 0.09 + cos(transformed.z * 0.42 - uWaterTime * 1.7) * 0.07;`
      );
    shader.fragmentShader =
      `uniform float uWaterTime;\nvarying vec3 vWaterPos;\n` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float waveA = sin(vWaterPos.x * 0.55 + uWaterTime * 2.4) * cos(vWaterPos.z * 0.48 - uWaterTime * 1.9);
        float waveB = sin((vWaterPos.x + vWaterPos.z) * 0.85 - uWaterTime * 3.1);
        float crest = smoothstep(0.64, 0.96, abs(waveA * 0.65 + waveB * 0.35));
        totalEmissiveRadiance += vec3(0.45, 0.82, 1.0) * crest * 0.45;`
      );
  };
  return mat;
}

let cachedSoftParticle: THREE.CanvasTexture | null = null;
/** Soft radial circular sprite texture so particles look lush & organic instead of flat squares */
export function createSoftParticleTex(): THREE.CanvasTexture {
  if (cachedSoftParticle) return cachedSoftParticle;
  const [c, ctx] = makeCanvas(64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.75, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSoftParticle = tex;
  return tex;
}

export interface PbrTexSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
  alphaMap?: THREE.CanvasTexture;
}

/** Deeply furrowed realistic oak/pine bark albedo + bump PBR texture */
export function createBarkPbr(rx = 2, ry = 3): PbrTexSet {
  const S = 512;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#472c1a';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#747474';
  bctx.fillRect(0, 0, S, S);

  // Interlocking vertical bark plates & deep shadowed crevices
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * S;
    const w = 4 + Math.random() * 14;
    const bright = Math.random() > 0.44;
    actx.fillStyle = bright ? (Math.random() > 0.5 ? '#664329' : '#583721') : '#2e1a0d';
    actx.fillRect(x, 0, w, S);
    bctx.fillStyle = bright ? '#c8c8c8' : '#262626';
    bctx.fillRect(x, 0, w, S);
  }
  // Organic wavy bark fissures, burl knots, and subtle lichen/moss flecks
  for (let i = 0; i < 340; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const h = 18 + Math.random() * 68;
    const isMoss = i % 11 === 0;
    actx.strokeStyle = isMoss ? 'rgba(77,114,24,0.44)' : 'rgba(18,9,3,0.5)';
    actx.lineWidth = isMoss ? 3 + Math.random() * 3 : 1.5 + Math.random() * 3;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.quadraticCurveTo(x + (Math.random() - 0.5) * 14, y + h * 0.5, x + (Math.random() - 0.5) * 8, y + h);
    actx.stroke();

    if (!isMoss) {
      bctx.strokeStyle = '#141414';
      bctx.lineWidth = actx.lineWidth;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x + (Math.random() - 0.5) * 8, y + h);
      bctx.stroke();
    }
  }
  // Horizontal birch/oak lenticel cracks for micro realism
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const w = 8 + Math.random() * 20;
    actx.fillStyle = 'rgba(26,14,7,0.38)';
    actx.fillRect(x, y, w, 2);
    bctx.fillStyle = '#383838';
    bctx.fillRect(x, y, w, 2);
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Crisp botanical leaf-cluster PBR albedo + bump map (neutral-light base tinted cleanly by vertex & instance colors) */
export function createLeafFoliagePbr(rx = 2, ry = 2): PbrTexSet {
  const S = 512;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#8d9989';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#4e4e4e';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 960; i++) {
    const cx = Math.random() * S;
    const cy = Math.random() * S;
    const ang = Math.random() * Math.PI * 2;
    const len = 10 + Math.random() * 18;
    const wid = len * (0.46 + Math.random() * 0.22);
    const tone = Math.floor(150 + Math.random() * 105);
    const warm = Math.floor(tone * (0.94 + Math.random() * 0.08));

    for (const ox of [-S, 0, S]) {
      for (const oy of [-S, 0, S]) {
        if (cx + ox < -30 || cx + ox > S + 30 || cy + oy < -30 || cy + oy > S + 30) continue;
        actx.save();
        actx.translate(cx + ox, cy + oy);
        actx.rotate(ang);
        actx.fillStyle = `rgb(${warm},${tone},${Math.floor(tone * 0.9)})`;
        actx.beginPath();
        actx.moveTo(-len, 0);
        actx.quadraticCurveTo(0, -wid * 1.15, len, 0);
        actx.quadraticCurveTo(0, wid * 1.15, -len, 0);
        actx.fill();
        actx.strokeStyle = 'rgba(20,30,18,0.28)';
        actx.lineWidth = 1.2;
        actx.beginPath();
        actx.moveTo(-len * 0.78, 0);
        actx.lineTo(len * 0.78, 0);
        actx.stroke();
        actx.restore();

        bctx.save();
        bctx.translate(cx + ox, cy + oy);
        bctx.rotate(ang);
        const bv = Math.floor(125 + Math.random() * 125);
        bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bctx.beginPath();
        bctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();
      }
    }
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Alpha-cutout botanical leaf-spray tuft card so tree crowns break into crisp individual foliage silhouettes */
export function createLeafSprigCardPbr(): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  const [mc, mctx] = makeCanvas(S);

  actx.fillStyle = '#a3ae9f';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, S, S);
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, S, S);

  // Subtle woody twig ribs radiating from bottom center
  actx.strokeStyle = '#5c4632';
  actx.lineWidth = 3;
  for (const ang of [-0.55, 0, 0.55]) {
    actx.beginPath();
    actx.moveTo(S * 0.5, S * 0.92);
    actx.lineTo(S * 0.5 + Math.sin(ang) * 90, S * 0.92 - Math.cos(ang) * 115);
    actx.stroke();
    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(S * 0.5, S * 0.92);
    mctx.lineTo(S * 0.5 + Math.sin(ang) * 90, S * 0.92 - Math.cos(ang) * 115);
    mctx.stroke();
  }

  // Dense overlapping pointed botanical leaves clustered inside circular silhouette with ragged outer leaf tips
  for (let i = 0; i < 95; i++) {
    const r = Math.pow(Math.random(), 0.58) * 102;
    const th = Math.random() * Math.PI * 2;
    const x = S * 0.5 + Math.cos(th) * r;
    const y = S * 0.48 + Math.sin(th) * r * 0.92;
    const ang = th + (Math.random() - 0.5) * 0.8;
    const len = 14 + Math.random() * 14;
    const wid = len * (0.44 + Math.random() * 0.18);
    const tone = Math.floor(175 + (1 - r / 110) * 55 + (Math.random() - 0.5) * 45);
    const clamped = Math.max(125, Math.min(255, tone));

    actx.save();
    actx.translate(x, y);
    actx.rotate(ang);
    actx.fillStyle = `rgb(${Math.floor(clamped * 0.96)},${clamped},${Math.floor(clamped * 0.91)})`;
    actx.beginPath();
    actx.moveTo(-len, 0);
    actx.quadraticCurveTo(0, -wid * 1.15, len, 0);
    actx.quadraticCurveTo(0, wid * 1.15, -len, 0);
    actx.fill();
    actx.strokeStyle = 'rgba(22,32,18,0.28)';
    actx.lineWidth = 1;
    actx.beginPath();
    actx.moveTo(-len * 0.72, 0);
    actx.lineTo(len * 0.75, 0);
    actx.stroke();
    actx.restore();

    bctx.save();
    bctx.translate(x, y);
    bctx.rotate(ang);
    const bv = Math.floor(140 + Math.random() * 110);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.beginPath();
    bctx.moveTo(-len, 0);
    bctx.quadraticCurveTo(0, -wid * 1.15, len, 0);
    bctx.quadraticCurveTo(0, wid * 1.15, -len, 0);
    bctx.fill();
    bctx.restore();

    mctx.save();
    mctx.translate(x, y);
    mctx.rotate(ang);
    mctx.fillStyle = '#ffffff';
    mctx.beginPath();
    mctx.moveTo(-len, 0);
    mctx.quadraticCurveTo(0, -wid * 1.15, len, 0);
    mctx.quadraticCurveTo(0, wid * 1.15, -len, 0);
    mctx.fill();
    mctx.restore();
  }

  return {
    map: finalizeTex(ac, 1, 1, true),
    bumpMap: finalizeTex(bc, 1, 1, false),
    alphaMap: finalizeTex(mc, 1, 1, false),
  };
}

/** Alpha-cutout conifer pine needle bough card so pine trees have sharp natural spruce silhouettes */
export function createPineSprigCardPbr(): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  const [mc, mctx] = makeCanvas(S);

  actx.fillStyle = '#738274';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, S, S);
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, S, S);

  // Woody central twigs fanning out
  for (const ang of [-0.55, -0.2, 0.2, 0.55]) {
    actx.strokeStyle = '#523a28';
    actx.lineWidth = 3;
    actx.beginPath();
    actx.moveTo(S * 0.5, S * 0.94);
    actx.lineTo(S * 0.5 + Math.sin(ang) * 105, S * 0.94 - Math.cos(ang) * 140);
    actx.stroke();

    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 3;
    mctx.beginPath();
    mctx.moveTo(S * 0.5, S * 0.94);
    mctx.lineTo(S * 0.5 + Math.sin(ang) * 105, S * 0.94 - Math.cos(ang) * 140);
    mctx.stroke();
  }

  // Hundreds of fine spruce/pine needles radiating in jagged clusters
  for (let i = 0; i < 420; i++) {
    const t = Math.random();
    const fan = (Math.random() - 0.5) * 1.35;
    const dist = 20 + t * 145;
    const bx = S * 0.5 + Math.sin(fan) * dist * 0.72;
    const by = S * 0.9 - Math.cos(fan) * dist * 0.65 - Math.random() * 26;
    const nAng = fan + (Math.random() > 0.5 ? 0.55 : -0.55) - Math.PI * 0.5;
    const len = 12 + Math.random() * 14;
    const tone = Math.floor(165 + t * 65 + (Math.random() - 0.5) * 35);
    const cl = Math.max(120, Math.min(255, tone));

    actx.strokeStyle = `rgb(${Math.floor(cl * 0.88)},${cl},${Math.floor(cl * 0.9)})`;
    actx.lineWidth = 2.1;
    actx.beginPath();
    actx.moveTo(bx, by);
    actx.lineTo(bx + Math.cos(nAng) * len, by + Math.sin(nAng) * len);
    actx.stroke();

    const bv = Math.floor(150 + Math.random() * 100);
    bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bctx.lineWidth = 2.1;
    bctx.beginPath();
    bctx.moveTo(bx, by);
    bctx.lineTo(bx + Math.cos(nAng) * len, by + Math.sin(nAng) * len);
    bctx.stroke();

    mctx.strokeStyle = '#ffffff';
    mctx.lineWidth = 2.2;
    mctx.beginPath();
    mctx.moveTo(bx, by);
    mctx.lineTo(bx + Math.cos(nAng) * len, by + Math.sin(nAng) * len);
    mctx.stroke();
  }

  return {
    map: finalizeTex(ac, 1, 1, true),
    bumpMap: finalizeTex(bc, 1, 1, false),
    alphaMap: finalizeTex(mc, 1, 1, false),
  };
}

/** High-detail neutral botanical micro-grain map multiplied cleanly by terrain elevation vertexColors */
export function createTerrainMicroPbr(rx = 32, ry = 32): PbrTexSet {
  const S = 512;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#e5e8e2';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const h = 4 + Math.random() * 11;
    const tone = Math.floor(195 + Math.random() * 58);
    actx.strokeStyle = `rgba(${Math.floor(tone * 0.96)},${tone},${Math.floor(tone * 0.92)},0.55)`;
    actx.lineWidth = 1.6;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (Math.random() - 0.5) * 4, y - h);
    actx.stroke();

    const bv = Math.floor(95 + Math.random() * 145);
    bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x, y - h);
    bctx.stroke();
  }
  for (let p = 0; p < 340; p++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    actx.fillStyle = p % 2 === 0 ? 'rgba(130,126,118,0.22)' : 'rgba(255,255,255,0.2)';
    actx.beginPath();
    actx.arc(x, y, 2 + Math.random() * 4, 0, Math.PI * 2);
    actx.fill();
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Crisp conifer pine-needle bough PBR albedo + bump map */
export function createPineNeedlePbr(rx = 2, ry = 2): PbrTexSet {
  const S = 512;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#6f8072';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.25;
    const len = 14 + Math.random() * 20;
    const shade = Math.floor(148 + Math.random() * 107);
    actx.strokeStyle = `rgb(${Math.floor(shade * 0.88)},${shade},${Math.floor(shade * 0.9)})`;
    actx.lineWidth = 1.8 + Math.random() * 1.4;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    actx.stroke();

    const bv = Math.floor(140 + Math.random() * 115);
    bctx.strokeStyle = `rgb(${bv},${bv},${bv})`;
    bctx.lineWidth = actx.lineWidth;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    bctx.stroke();
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Realistic weathered granite/basalt cliff & boulder PBR albedo + bump map */
export function createRockPbr(rx = 2, ry = 2): PbrTexSet {
  const S = 512;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#8b8a85';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  // Layered sedimentary mineral strata & rough stone grain
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const rw = 16 + Math.random() * 54;
    const rh = 6 + Math.random() * 22;
    const ang = (Math.random() - 0.5) * 0.35;
    const v = Math.floor(108 + Math.random() * 88);
    const warm = Math.floor(v * (0.97 + Math.random() * 0.08));

    actx.save();
    actx.translate(x, y);
    actx.rotate(ang);
    actx.fillStyle = `rgba(${warm},${v},${Math.floor(v * 0.94)},0.45)`;
    actx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
    actx.restore();

    const bv = Math.floor(90 + Math.random() * 145);
    bctx.save();
    bctx.translate(x, y);
    bctx.rotate(ang);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.48)`;
    bctx.fillRect(-rw * 0.5, -rh * 0.5, rw, rh);
    bctx.restore();
  }
  // Sharp jagged mineral fracture cracks
  for (let i = 0; i < 75; i++) {
    let x = Math.random() * S;
    let y = Math.random() * S;
    actx.strokeStyle = 'rgba(28,26,24,0.52)';
    actx.lineWidth = 1.2 + Math.random() * 2.2;
    bctx.strokeStyle = '#1b1b1b';
    bctx.lineWidth = actx.lineWidth + 0.6;
    actx.beginPath();
    bctx.beginPath();
    actx.moveTo(x, y);
    bctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (Math.random() - 0.5) * 42;
      y += (Math.random() - 0.3) * 32;
      actx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    actx.stroke();
    bctx.stroke();
  }
  // Quartz sparkles + subtle alpine lichen spots
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    if (i % 7 === 0) {
      actx.fillStyle = 'rgba(101,134,54,0.34)';
      actx.beginPath();
      actx.arc(x, y, 3 + Math.random() * 6, 0, Math.PI * 2);
      actx.fill();
    } else {
      actx.fillStyle = i % 2 === 0 ? 'rgba(245,245,244,0.28)' : 'rgba(41,37,36,0.32)';
      actx.fillRect(x, y, 2.2, 2.2);
    }
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Woven linen/cotton fabric PBR texture for Link's Hero Tunic & villagers */
export function createClothPbr(baseHex = '#15803d', rx = 2, ry = 2): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let y = 0; y < S; y += 4) {
    actx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
    actx.fillRect(0, y, S, 2);
    bctx.fillStyle = y % 8 === 0 ? '#a8a8a8' : '#5e5e5e';
    bctx.fillRect(0, y, S, 2);
  }
  for (let x = 0; x < S; x += 4) {
    actx.fillStyle = x % 8 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
    actx.fillRect(x, 0, 2, S);
    bctx.fillStyle = x % 8 === 0 ? '#a4a4a4' : '#646464';
    bctx.fillRect(x, 0, 2, S);
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Oiled pebbled saddle leather PBR texture for boots, belts, straps & bracers */
export function createLeatherPbr(baseHex = '#6b3410', rx = 2, ry = 2): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 650; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 1.5 + Math.random() * 3.5;
    actx.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.09)' : 'rgba(20,10,4,0.16)';
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
    bctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#525252';
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Overlapping curved roof shingle tiles PBR texture for Hyrule village cottages */
export function createRoofTilePbr(roofHex = '#b91c1c', rx = 3, ry = 3): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = roofHex;
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#505050';
  bctx.fillRect(0, 0, S, S);

  const rows = 8;
  const cols = 6;
  const rh = S / rows;
  const rw = S / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (rw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * rw + off;
      const y = r * rh;
      actx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.14)';
      actx.beginPath();
      actx.roundRect(x + 2, y + 2, rw - 4, rh - 4, [0, 0, 8, 8]);
      actx.fill();
      actx.strokeStyle = 'rgba(15,10,8,0.45)';
      actx.lineWidth = 2;
      actx.beginPath();
      actx.moveTo(x, y + rh);
      actx.lineTo(x + rw, y + rh);
      actx.stroke();

      const bv = Math.floor(155 + Math.random() * 65);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.beginPath();
      bctx.roundRect(x + 2, y + 2, rw - 4, rh - 4, [0, 0, 8, 8]);
      bctx.fill();
    }
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Warm hand-troweled lime stucco plaster PBR texture for cottages */
export function createPlasterPbr(rx = 2, ry = 2): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#efe5d0';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, S, S);

  for (let i = 0; i < 360; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 6 + Math.random() * 18;
    actx.fillStyle = i % 2 === 0 ? 'rgba(255,252,244,0.16)' : 'rgba(168,150,122,0.14)';
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();
    bctx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(85,85,85,0.22)';
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Iconic RDR2 white-bark Quaking Aspen / Silver Birch bark PBR texture with dark horizontal lenticel bands */
export function createBirchBarkPbr(rx = 1, ry = 3): PbrTexSet {
  const S = 512;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  actx.fillStyle = '#ddd7c9';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#a8a8a8';
  bctx.fillRect(0, 0, S, S);

  // Subtle vertical papery sheen streaks
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * S;
    actx.fillStyle = i % 2 === 0 ? 'rgba(248,244,234,0.35)' : 'rgba(165,156,142,0.22)';
    actx.fillRect(x, 0, 3 + Math.random() * 8, S);
  }
  // Dark gnarled knots & horizontal lenticel eyes
  for (let i = 0; i < 160; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const w = 16 + Math.random() * 58;
    const h = 2 + Math.random() * 6;
    actx.fillStyle = i % 5 === 0 ? '#2b241d' : '#4a4035';
    actx.beginPath();
    actx.ellipse(x, y, w * 0.5, h * 0.5, (Math.random() - 0.5) * 0.08, 0, Math.PI * 2);
    actx.fill();
    bctx.fillStyle = '#282828';
    bctx.beginPath();
    bctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    bctx.fill();
  }
  return { map: finalizeTex(ac, rx, ry, true), bumpMap: finalizeTex(bc, rx, ry, false) };
}

/** Alpha-cutout frontier fern / sagebrush understory card for dense RDR2 forest floors */
export function createWildShrubCardPbr(): PbrTexSet {
  const S = 256;
  const [ac, actx] = makeCanvas(S);
  const [bc, bctx] = makeCanvas(S);
  const [mc, mctx] = makeCanvas(S);
  actx.fillStyle = '#4d5c3a';
  actx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#606060';
  bctx.fillRect(0, 0, S, S);
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, S, S);

  // Fanning fern fronds rising from bottom center
  for (let f = 0; f < 9; f++) {
    const fanAng = -1.05 + (f / 8) * 2.1;
    const len = 135 + Math.random() * 80;
    const steps = 16;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const sx = S * 0.5 + Math.sin(fanAng) * len * t;
      const sy = S * 0.96 - Math.cos(fanAng) * len * t * 0.94 + t * t * 28;
      const leafLen = (1 - t * 0.65) * 28;
      const shade = Math.floor(150 + t * 80 + (Math.random() - 0.5) * 25);
      for (const side of [-1, 1]) {
        const la = fanAng + side * 1.1 - Math.PI * 0.5;
        actx.save();
        actx.translate(sx, sy);
        actx.rotate(la);
        actx.fillStyle = `rgb(${Math.floor(shade * 0.85)},${shade},${Math.floor(shade * 0.68)})`;
        actx.beginPath();
        actx.ellipse(leafLen * 0.5, 0, leafLen * 0.52, 4.8, 0, 0, Math.PI * 2);
        actx.fill();
        actx.restore();

        bctx.save();
        bctx.translate(sx, sy);
        bctx.rotate(la);
        bctx.fillStyle = '#dcdcdc';
        bctx.beginPath();
        bctx.ellipse(leafLen * 0.5, 0, leafLen * 0.52, 4.8, 0, 0, Math.PI * 2);
        bctx.fill();
        bctx.restore();

        mctx.save();
        mctx.translate(sx, sy);
        mctx.rotate(la);
        mctx.fillStyle = '#ffffff';
        mctx.beginPath();
        mctx.ellipse(leafLen * 0.5, 0, leafLen * 0.54, 5.2, 0, 0, Math.PI * 2);
        mctx.fill();
        mctx.restore();
      }
    }
  }
  return {
    map: finalizeTex(ac, 1, 1, true),
    bumpMap: finalizeTex(bc, 1, 1, false),
    alphaMap: finalizeTex(mc, 1, 1, false),
  };
}

let cachedSmokeTex: THREE.CanvasTexture | null = null;
/** Soft billowing smoke wisp texture for RDR2 campfires & village cottage chimneys */
export function createSmokePuffTex(): THREE.CanvasTexture {
  if (cachedSmokeTex) return cachedSmokeTex;
  const [c, ctx] = makeCanvas(128);
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(226,222,214,0.85)');
  g.addColorStop(0.5, 'rgba(180,176,170,0.42)');
  g.addColorStop(1, 'rgba(140,136,130,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedSmokeTex = tex;
  return tex;
}

/**
 * Injects gentle GPU vertex wind-sway into any MeshStandardMaterial via onBeforeCompile.
 * Keeps full PBR shadows, bump maps, vertex colors & instancing intact at zero CPU cost.
 */
export function attachWindSway(
  mat: THREE.MeshStandardMaterial,
  amplitude = 0.22,
  speed = 1.65,
  heightStart = 0.08
): { uTime: { value: number } } {
  const uTime = { value: 0 };
  mat.userData.uWindTime = uTime;
  mat.userData.preserveShader = true;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = uTime;
    shader.uniforms.uWindAmp = { value: amplitude };
    shader.uniforms.uWindSpd = { value: speed };
    shader.uniforms.uWindStart = { value: heightStart };
    shader.vertexShader =
      `uniform float uWindTime;\nuniform float uWindAmp;\nuniform float uWindSpd;\nuniform float uWindStart;\n` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float _wH = max(0.0, transformed.y - uWindStart);
        #ifdef USE_INSTANCING
          vec3 _wOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 _wOrigin = vec3(modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2]);
        #endif
        float _wPhase = _wOrigin.x * 0.17 + _wOrigin.z * 0.13;
        float _gust = 0.65 + 0.35 * sin(uWindTime * 0.6 + _wOrigin.x * 0.04);
        transformed.x += sin(uWindTime * uWindSpd + _wPhase + transformed.y * 0.6) * _wH * uWindAmp * _gust;
        transformed.z += cos(uWindTime * uWindSpd * 0.78 + _wPhase * 1.3) * _wH * uWindAmp * 0.55 * _gust;`
      );
  };
  mat.customProgramCacheKey = () => `wind_sway_${amplitude.toFixed(2)}_${speed.toFixed(2)}`;
  return { uTime };
}

