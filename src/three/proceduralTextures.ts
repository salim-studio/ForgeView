import * as THREE from 'three';

function setupTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createArchitecturalGridTexture(
  maxAnisotropy: number,
  isDark = false
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = isDark ? '#232A38' : '#E2E6EC';
  ctx.fillRect(0, 0, size, size);

  // Subtle surface grain
  for (let i = 0; i < 2400; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.03;
    ctx.fillStyle = isDark ? `rgba(255,255,255,${alpha})` : `rgba(17,24,39,${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Minor grid lines
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(17,24,39,0.06)';
  ctx.lineWidth = 1;
  const step = size / 8;
  for (let i = 0; i <= 8; i += 1) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Major tile seam
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(17,24,39,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, size, size);

  return setupTexture(canvas, 10, 10, maxAnisotropy, true);
}

export function createConcreteTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EAECEF';
  ctx.fillRect(0, 0, size, size);

  // Horizontal board formwork subtle bands
  for (let y = 0; y < size; y += 64) {
    const shade = 228 + Math.floor(Math.random() * 14);
    ctx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 3})`;
    ctx.fillRect(0, y, size, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    ctx.fillRect(0, y, size, 2);
  }

  // Fine mineral speckles
  for (let i = 0; i < 4500; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const a = Math.random() * 0.045;
    ctx.fillStyle = i % 2 === 0 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Tie holes
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let x = 64; x < size; x += 128) {
    for (let y = 96; y < size; y += 192) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return setupTexture(canvas, 2, 1, maxAnisotropy, true);
}

export function createTimberSlatTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#B89574';
  ctx.fillRect(0, 0, size, size);

  const slats = 16;
  const h = size / slats;
  for (let i = 0; i < slats; i += 1) {
    const y = i * h;
    const lum = 170 + Math.floor(Math.random() * 24);
    ctx.fillStyle = `rgb(${lum}, ${Math.floor(lum * 0.8)}, ${Math.floor(lum * 0.6)})`;
    ctx.fillRect(0, y + 2, size, h - 4);
    ctx.fillStyle = 'rgba(40, 24, 12, 0.35)';
    ctx.fillRect(0, y, size, 3);
  }

  return setupTexture(canvas, 2, 2, maxAnisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.49);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.50)');
  grad.addColorStop(0.35, 'rgba(15, 23, 42, 0.24)');
  grad.addColorStop(0.72, 'rgba(15, 23, 42, 0.07)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const albedoCache = new Map<string, THREE.CanvasTexture>();
const normalCache = new Map<string, THREE.CanvasTexture>();

export function getUnityAlbedoTexture(
  preset: 'checker' | 'brick' | 'concrete' | 'timber' | 'grid' | 'carbon' | 'marble' | 'cutout_grille',
  tiling: [number, number] = [1, 1],
  offset: [number, number] = [0, 0]
): THREE.CanvasTexture {
  let base = albedoCache.get(preset);
  if (!base) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;

    if (preset === 'checker') {
      const cells = 8;
      const cell = size / cells;
      for (let y = 0; y < cells; y += 1) {
        for (let x = 0; x < cells; x += 1) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#F3F4F6' : '#4B5563';
          ctx.fillRect(x * cell, y * cell, cell, cell);
        }
      }
    } else if (preset === 'brick') {
      ctx.fillStyle = '#D6D3D1';
      ctx.fillRect(0, 0, size, size);
      const rows = 8;
      const cols = 4;
      const rh = size / rows;
      const cw = size / cols;
      for (let r = 0; r < rows; r += 1) {
        const shift = r % 2 === 1 ? cw / 2 : 0;
        for (let c = -1; c <= cols; c += 1) {
          const shade = 198 + ((r * 13 + c * 29) % 36);
          ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.62)})`;
          ctx.fillRect(c * cw + shift + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    } else if (preset === 'carbon') {
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 16) {
        for (let x = 0; x < size; x += 16) {
          ctx.fillStyle = (x + y) % 32 === 0 ? '#374151' : '#111827';
          ctx.fillRect(x, y, 14, 7);
          ctx.fillStyle = '#4B5563';
          ctx.fillRect(x + 2, y + 8, 12, 6);
        }
      }
    } else if (preset === 'grid') {
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = '#9CA3AF';
      ctx.lineWidth = 2;
      for (let i = 0; i <= 4; i += 1) {
        const p = (i * size) / 4;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
      ctx.strokeStyle = '#6B7280';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, size - 4, size - 4);
    } else if (preset === 'marble') {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(100,116,139,0.28)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(0, i * 22);
        ctx.bezierCurveTo(85, i * 22 + 18, 170, i * 22 - 18, size, i * 22 + 6);
        ctx.stroke();
      }
    } else if (preset === 'cutout_grille') {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#E5E7EB';
      const step = 32;
      for (let i = 0; i <= size; i += step) {
        ctx.fillRect(i - 4, 0, 8, size);
        ctx.fillRect(0, i - 4, size, 8);
      }
    } else if (preset === 'concrete') {
      ctx.fillStyle = '#E5E7EB';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1800; i += 1) {
        const x = (i * 73) % size;
        const y = (i * 139) % size;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.12)';
        ctx.fillRect(x, y, 3, 3);
      }
    } else {
      // timber
      ctx.fillStyle = '#D6B692';
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 32) {
        ctx.fillStyle = 'rgba(85,50,20,0.15)';
        ctx.fillRect(0, y, size, 2);
      }
    }

    base = new THREE.CanvasTexture(canvas);
    base.wrapS = THREE.RepeatWrapping;
    base.wrapT = THREE.RepeatWrapping;
    base.colorSpace = THREE.SRGBColorSpace;
    albedoCache.set(preset, base);
  }
  const tex = base.clone();
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(tiling[0] || 1, tiling[1] || 1);
  tex.offset.set(offset[0] || 0, offset[1] || 0);
  tex.needsUpdate = true;
  return tex;
}

export function getUnityNormalTexture(
  preset: 'brick' | 'panel' | 'grain' | 'waves',
  tiling: [number, number] = [1, 1],
  offset: [number, number] = [0, 0]
): THREE.CanvasTexture {
  let base = normalCache.get(preset);
  if (!base) {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(size, size);

    const heightAt = (x: number, y: number): number => {
      if (preset === 'brick') {
        const rx = (x + (Math.floor(y / 16) % 2) * 16) % 32;
        const ry = y % 16;
        return rx < 2 || ry < 2 ? 0.1 : 1.0;
      }
      if (preset === 'panel') {
        const rx = x % 32;
        const ry = y % 32;
        return rx < 2 || ry < 2 ? 0.0 : rx > 28 || ry > 28 ? 0.4 : 1.0;
      }
      if (preset === 'waves') {
        return 0.5 + 0.5 * Math.sin(x * 0.25) * Math.cos(y * 0.25);
      }
      // grain
      return ((Math.sin(x * 1.7) * Math.cos(y * 2.3) + 1) * 0.5);
    };

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const hL = heightAt((x - 1 + size) % size, y);
        const hR = heightAt((x + 1) % size, y);
        const hD = heightAt(x, (y - 1 + size) % size);
        const hU = heightAt(x, (y + 1) % size);
        const dx = (hL - hR) * 2.2;
        const dy = (hD - hU) * 2.2;
        const nz = 1.0;
        const len = Math.hypot(dx, dy, nz);
        const idx = (y * size + x) * 4;
        img.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
        img.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
        img.data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    base = new THREE.CanvasTexture(canvas);
    base.wrapS = THREE.RepeatWrapping;
    base.wrapT = THREE.RepeatWrapping;
    base.colorSpace = THREE.NoColorSpace;
    normalCache.set(preset, base);
  }
  const tex = base.clone();
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(tiling[0] || 1, tiling[1] || 1);
  tex.offset.set(offset[0] || 0, offset[1] || 0);
  tex.needsUpdate = true;
  return tex;
}
