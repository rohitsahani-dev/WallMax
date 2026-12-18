import type { RoomExamplePreset, WallQuad } from "@/lib/room-presets";

export type RoomAnalysisMetrics = {
  avgBrightness: number;
  warmthScore: number;
  contrastScore: number;
  estimatedWallCoveragePct: number;
  medianWallLuminance: number;
  lightDirectionX: number; // -1 (left window) .. +1 (right window)
};

export type RoomAnalysisResult = {
  quad: WallQuad;
  metrics: RoomAnalysisMetrics;
  maskData: Uint8ClampedArray;
  maskWidth: number;
  maskHeight: number;
  recommendedWidthFt: number;
  recommendedHeightFt: number;
  recommendedTilesX: number;
  recommendedTilesY: number;
};

export function getSameOriginImageUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("/") || url.startsWith("data:") || url.startsWith("blob:")) {
    return url;
  }
  if (/^https?:\/\//i.test(url)) {
    return `/api/image-proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}

export function loadCorsImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = getSameOriginImageUrl(url);
  });
}

function clamp(v: number, min: number, max: number) {
  return v < min ? min : v > max ? max : v;
}

/**
 * Automatically segments any uploaded room or wall photo:
 * 1. Computes brightness, warmth, contrast, light direction, Sobel edges & local texture variance.
 * 2. Clusters multi-grid upper/mid samples to lock onto the true architectural wall color plane
 *    and seeds multiple regions (so objects dividing a wall leave both sides covered).
 * 3. Runs texture- & edge-guarded flood-fill + morphological opening/closing + row-wise chromatic
 *    object refinement so furniture, art frames, TVs, and plants stay cleanly in front.
 * 4. Derives perspective wall bounds and realistic roll repeat sizing automatically.
 */
export function analyzeRoomImage(img: HTMLImageElement): RoomAnalysisResult {
  const maxW = 420;
  const scale = Math.min(1, maxW / Math.max(1, img.naturalWidth));
  const w = Math.max(72, Math.round(img.naturalWidth * scale));
  const h = Math.max(72, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const total = w * h;
  const lum = new Float32Array(total);
  let sumLum = 0;
  let sumWarmth = 0;
  let leftLumSum = 0;
  let rightLumSum = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const yVal = 0.299 * r + 0.587 * g + 0.114 * b;
      lum[i] = yVal;
      sumLum += yVal;
      sumWarmth += r - b;
      if (y < h * 0.65) {
        if (x < w * 0.5) leftLumSum += yVal;
        else rightLumSum += yVal;
      }
    }
  }

  const avgBrightness = sumLum / total;
  const warmthScore = clamp((sumWarmth / total) * 1.2, -100, 100);
  const halfUpper = Math.max(1, (w * h * 0.65) / 2);
  const lightDirectionX = clamp((rightLumSum - leftLumSum) / halfUpper / 45, -1, 1);

  let sqDiff = 0;
  for (let i = 0; i < total; i++) {
    const d = lum[i] - avgBrightness;
    sqDiff += d * d;
  }
  const contrastScore = clamp((Math.sqrt(sqDiff / total) / 128) * 100, 0, 100);

  // Sobel edge magnitude + local 3x3 texture range
  const grad = new Float32Array(total);
  const localRange = new Float32Array(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx =
        -lum[i - w - 1] +
        lum[i - w + 1] -
        2 * lum[i - 1] +
        2 * lum[i + 1] -
        lum[i + w - 1] +
        lum[i + w + 1];
      const gy =
        -lum[i - w - 1] -
        2 * lum[i - w] -
        lum[i - w + 1] +
        lum[i + w - 1] +
        2 * lum[i + w] +
        lum[i + w + 1];
      grad[i] = Math.hypot(gx, gy);

      let minL = 255;
      let maxL = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const lv = lum[(y + dy) * w + (x + dx)];
          if (lv < minL) minL = lv;
          if (lv > maxL) maxL = lv;
        }
      }
      localRange[i] = maxL - minL;
    }
  }

  // Multi-grid candidate wall points (finds largest dominant flat wall plane, avoiding objects/windows)
  type SamplePt = {
    x: number;
    y: number;
    idx: number;
    r: number;
    g: number;
    b: number;
    lum: number;
    smoothScore: number;
  };
  const candidates: SamplePt[] = [];
  for (const ny of [0.12, 0.22, 0.32, 0.44, 0.54]) {
    for (const nx of [0.12, 0.24, 0.36, 0.5, 0.64, 0.76, 0.88]) {
      const sx = clamp(Math.floor(w * nx), 4, w - 5);
      const sy = clamp(Math.floor(h * ny), 4, h - 5);
      let patchGrad = 0;
      let patchRange = 0;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const k = (sy + dy) * w + (sx + dx);
          patchGrad += grad[k];
          patchRange += localRange[k];
        }
      }
      const avgG = patchGrad / 49;
      const avgR = patchRange / 49;
      const idx = sy * w + sx;
      const r = data[idx * 4];
      const g = data[idx * 4 + 1];
      const b = data[idx * 4 + 2];
      // Skip only extreme window sky/glass blowout on outer edges or high-contrast dark objects
      const likelyWindowSky = lum[idx] > 251 && (nx < 0.14 || nx > 0.86);
      if (avgG < 22 && avgR < 18 && !likelyWindowSky) {
        candidates.push({
          x: sx,
          y: sy,
          idx,
          r,
          g,
          b,
          lum: lum[idx],
          smoothScore: avgG + avgR
        });
      }
    }
  }

  // Fallback smoothest point if room has dark/high-texture finish
  if (candidates.length === 0) {
    for (const [nx, ny] of [
      [0.5, 0.24],
      [0.36, 0.24],
      [0.64, 0.24],
      [0.5, 0.36]
    ]) {
      const sx = clamp(Math.floor(w * nx), 3, w - 4);
      const sy = clamp(Math.floor(h * ny), 3, h - 4);
      const idx = sy * w + sx;
      candidates.push({
        x: sx,
        y: sy,
        idx,
        r: data[idx * 4],
        g: data[idx * 4 + 1],
        b: data[idx * 4 + 2],
        lum: lum[idx],
        smoothScore: grad[idx]
      });
    }
  }

  // Cluster candidate points by hue/chromaticity & saturation so sunlit + shaded wall halves unite
  const upperAnchors = candidates.filter((c) => c.y <= h * 0.44);
  const anchorPool = upperAnchors.length > 0 ? upperAnchors : candidates;
  const ptChroma = (p: SamplePt) => {
    const s = Math.max(1, p.r + p.g + p.b);
    return {
      cr: p.r / s,
      cg: p.g / s,
      sat: Math.max(p.r, p.g, p.b) - Math.min(p.r, p.g, p.b)
    };
  };

  let bestClusterMembers: SamplePt[] = [anchorPool[0]];
  for (const anchor of anchorPool) {
    const ac = ptChroma(anchor);
    const members = candidates.filter((c) => {
      const cc = ptChroma(c);
      const cDist = Math.abs(cc.cr - ac.cr) + Math.abs(cc.cg - ac.cg);
      const sDist = Math.abs(cc.sat - ac.sat);
      return cDist < 0.045 && sDist < 22 && Math.abs(c.lum - anchor.lum) < 120;
    });
    if (
      members.length > bestClusterMembers.length ||
      (members.length === bestClusterMembers.length && anchor.smoothScore < bestClusterMembers[0].smoothScore)
    ) {
      bestClusterMembers = members;
    }
  }

  let cR = 0;
  let cG = 0;
  let cB = 0;
  let cLum = 0;
  for (const m of bestClusterMembers) {
    cR += m.r;
    cG += m.g;
    cB += m.b;
    cLum += m.lum;
  }
  cR /= bestClusterMembers.length;
  cG /= bestClusterMembers.length;
  cB /= bestClusterMembers.length;
  cLum /= bestClusterMembers.length;

  const seedSum = Math.max(1, cR + cG + cB);
  const seedCr = cR / seedSum;
  const seedCg = cG / seedSum;
  const seedCb = cB / seedSum;
  const seedSat = Math.max(cR, cG, cB) - Math.min(cR, cG, cB);

  const visited = new Uint8Array(total);
  const mask = new Uint8ClampedArray(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  // Seed EVERY wall cluster member so split walls & sunlit pockets fill cleanly
  for (const m of bestClusterMembers) {
    if (!visited[m.idx]) {
      visited[m.idx] = 1;
      queue[tail++] = m.idx;
    }
  }

  const edgeBarrierUpper = 46;
  const edgeBarrierLower = 24;
  const wallLuminances: number[] = [];

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    if (cy > h * 0.88) continue;

    mask[cur] = 255;
    wallLuminances.push(lum[cur]);

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1
    ];

    const inLowerHalf = cy > h * 0.42;
    const activeBarrier = inLowerHalf ? edgeBarrierLower : edgeBarrierUpper;
    const activeTexBarrier = inLowerHalf ? 20 : 34;

    for (const next of neighbors) {
      if (next < 0 || visited[next]) continue;
      visited[next] = 1;
      if (grad[next] > activeBarrier || localRange[next] > activeTexBarrier) continue;

      const p = next * 4;
      const nr = data[p];
      const ng = data[p + 1];
      const nb = data[p + 2];
      const nSum = Math.max(1, nr + ng + nb);
      const chromaDiff =
        Math.abs(nr / nSum - seedCr) + Math.abs(ng / nSum - seedCg) + Math.abs(nb / nSum - seedCb);
      const nSat = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
      const satDiff = Math.abs(nSat - seedSat);
      const lumDiffFromSeed = Math.abs(lum[next] - cLum);

      const cp = cur * 4;
      const localStep =
        Math.abs(nr - data[cp]) + Math.abs(ng - data[cp + 1]) + Math.abs(nb - data[cp + 2]);

      const maxChroma = inLowerHalf ? 0.065 : 0.095;
      const maxSatDiff = inLowerHalf ? 22 : 30;
      const maxStep = inLowerHalf ? 22 : 34;

      if (
        chromaDiff <= maxChroma &&
        satDiff <= maxSatDiff &&
        lumDiffFromSeed <= 145 &&
        localStep <= maxStep
      ) {
        queue[tail++] = next;
      }
    }
  }

  // Morphological Opening (Erode 1px -> Dilate 1px) to sever thin bridges onto furniture,
  // followed by 1px Closing (Dilate -> Erode) to heal tiny glare pinholes.
  const eroded = new Uint8ClampedArray(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let minN = 255;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = mask[(y + dy) * w + (x + dx)];
          if (v < minN) minN = v;
        }
      }
      eroded[i] = minN;
    }
  }

  const opened = new Uint8ClampedArray(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let maxN = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = eroded[(y + dy) * w + (x + dx)];
          if (v > maxN) maxN = v;
        }
      }
      opened[i] = maxN;
    }
  }

  const dilated = new Uint8ClampedArray(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let maxN = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = opened[(y + dy) * w + (x + dx)];
          if (v > maxN) maxN = v;
        }
      }
      dilated[i] = maxN;
    }
  }

  const closed = new Uint8ClampedArray(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let minN = 255;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const v = dilated[(y + dy) * w + (x + dx)];
          if (v < minN) minN = v;
        }
      }
      closed[i] = minN;
    }
  }

  const smoothMask = new Uint8ClampedArray(total);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      let count = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (closed[(y + dy) * w + (x + dx)] > 128) count++;
        }
      }
      smoothMask[i] = count >= 5 ? 255 : closed[i] > 128 && count >= 3 ? 185 : 0;
    }
  }

  // Robust percentile-based perspective quad fitting (resistant to foliage tendrils)
  let wallCount = 0;
  const xCoords: number[] = [];
  const leftTops: number[] = [];
  const leftBots: number[] = [];
  const rightTops: number[] = [];
  const rightBots: number[] = [];

  for (let x = 0; x < w; x++) {
    let hasWall = false;
    for (let y = 0; y < h; y++) {
      if (smoothMask[y * w + x] > 128) {
        wallCount++;
        hasWall = true;
      }
    }
    if (hasWall) {
      xCoords.push(x);
    }
  }

  const validBounds = wallCount > total * 0.06 && xCoords.length > w * 0.18;
  const minX = validBounds ? xCoords[Math.floor(xCoords.length * 0.02)] : Math.floor(w * 0.06);
  const maxX = validBounds ? xCoords[Math.min(xCoords.length - 1, Math.floor(xCoords.length * 0.98))] : Math.floor(w * 0.94);
  const midX = (minX + maxX) * 0.5;

  if (validBounds) {
    for (let x = minX; x <= maxX; x++) {
      let colTop = -1;
      let colBot = -1;
      for (let y = 0; y < h; y++) {
        if (smoothMask[y * w + x] > 128) {
          if (colTop < 0) colTop = y;
          colBot = y;
        }
      }
      if (colTop >= 0) {
        if (x < midX) {
          leftTops.push(colTop);
          leftBots.push(colBot);
        } else {
          rightTops.push(colTop);
          rightBots.push(colBot);
        }
      }
    }
  }

  leftTops.sort((a, b) => a - b);
  leftBots.sort((a, b) => a - b);
  rightTops.sort((a, b) => a - b);
  rightBots.sort((a, b) => a - b);

  const pickPct = (arr: number[], p: number, fallback: number) =>
    arr.length > 0 ? arr[clamp(Math.floor(arr.length * p), 0, arr.length - 1)] / h : fallback;

  const left = validBounds ? clamp(minX / w, 0.01, 0.32) : 0.06;
  const right = validBounds ? clamp(maxX / w, 0.68, 0.99) : 0.94;
  const tlY = validBounds ? clamp(pickPct(leftTops, 0.1, 0.06), 0.01, 0.32) : 0.06;
  const blY = validBounds ? clamp(pickPct(leftBots, 0.92, 0.78), 0.45, 0.92) : 0.76;
  const trY = validBounds ? clamp(pickPct(rightTops, 0.1, tlY), 0.01, 0.32) : tlY;
  const brY = validBounds ? clamp(pickPct(rightBots, 0.92, blY), 0.45, 0.92) : blY;

  const coveragePct = clamp((wallCount / total) * 100, 10, 92);

  wallLuminances.sort((a, b) => a - b);
  const medianWallLuminance =
    wallLuminances.length > 0
      ? wallLuminances[Math.floor(wallLuminances.length / 2)]
      : avgBrightness || 165;

  if (!validBounds) {
    for (let y = Math.floor(tlY * h); y <= Math.floor(blY * h); y++) {
      for (let x = Math.floor(left * w); x <= Math.floor(right * w); x++) {
        smoothMask[y * w + x] = 255;
      }
    }
  }

  // Automatic real-world wall proportion & wallpaper strip repeat sizing
  const spanX = Math.max(0.25, right - left);
  const avgTopY = (tlY + trY) * 0.5;
  const avgBotY = (blY + brY) * 0.5;
  const spanY = Math.max(0.25, avgBotY - avgTopY);
  const pixelWallAspect =
    (spanX * Math.max(1, img.naturalWidth)) / Math.max(1, spanY * Math.max(1, img.naturalHeight));

  const recommendedHeightFt = clamp(Math.round((0.66 / spanY) * 9.5 * 2) / 2, 8, 12);
  const recommendedWidthFt = clamp(Math.round(recommendedHeightFt * pixelWallAspect * 2) / 2, 7, 22);
  const recommendedTilesY = clamp(recommendedHeightFt / 1.74, 2.8, 7.2);
  const recommendedTilesX = clamp(recommendedTilesY * pixelWallAspect, 2.8, 10.5);

  return {
    quad: {
      tl: { x: left, y: tlY },
      tr: { x: right, y: trY },
      br: { x: right, y: brY },
      bl: { x: left, y: blY }
    },
    metrics: {
      avgBrightness: Math.round(avgBrightness),
      warmthScore: Math.round(warmthScore),
      contrastScore: Math.round(contrastScore),
      estimatedWallCoveragePct: Math.round(coveragePct),
      medianWallLuminance: Math.round(medianWallLuminance),
      lightDirectionX: Number(lightDirectionX.toFixed(2))
    },
    maskData: smoothMask,
    maskWidth: w,
    maskHeight: h,
    recommendedWidthFt,
    recommendedHeightFt,
    recommendedTilesX,
    recommendedTilesY
  };
}

/**
 * Masks out calibrated foreground furniture zones (sofa, cushions, headboard, TV console, plants)
 * for curated room example presets so furniture stays crisp in front of the wallpaper.
 */
export function applyPresetExclusions(
  maskCanvas: HTMLCanvasElement,
  preset: RoomExamplePreset,
  roomImg?: HTMLImageElement
) {
  const ctx = maskCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  const w = maskCanvas.width;
  const h = maskCanvas.height;

  // Apply solid furniture masks first (sofa cushions, headboard, consoles, pots)
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "rgba(255,255,255,1)";

  for (const zone of preset.excludeZones) {
    if (zone.mode === "foreground_matte") continue;
    const x = zone.x * w;
    const y = zone.y * h;
    const zw = zone.w * w;
    const zh = zone.h * h;
    const r = Math.min((zone.radius ?? 0.008) * w, zw / 2, zh / 2);

    ctx.beginPath();
    ctx.roundRect(x, y, zw, zh, r);
    ctx.fill();
  }

  ctx.restore();

  // Apply pixel-level foreground matting for plants, stems, and lamps so wallpaper
  // shows naturally behind & between leaves without a rectangular halo.
  const matteZones = preset.excludeZones.filter((z) => z.mode === "foreground_matte");
  if (!roomImg || matteZones.length === 0) return;

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = w;
  sampleCanvas.height = h;
  const sCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!sCtx) return;
  sCtx.drawImage(roomImg, 0, 0, w, h);

  const imgData = sCtx.getImageData(0, 0, w, h).data;
  const maskFrame = ctx.getImageData(0, 0, w, h);
  const mData = maskFrame.data;

  for (const zone of matteZones) {
    const x0 = clamp(Math.floor(zone.x * w), 0, w - 1);
    const y0 = clamp(Math.floor(zone.y * h), 0, h - 1);
    const x1 = clamp(Math.ceil((zone.x + zone.w) * w), 0, w);
    const y1 = clamp(Math.ceil((zone.y + zone.h) * h), 0, h);

    // Sample bare wall right above the zone to establish wall RGB reference
    const topStart = Math.max(0, y0 - 14);
    const topEnd = Math.max(0, y0 - 3);
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;
    for (let sy = topStart; sy < topEnd; sy++) {
      for (let sx = x0; sx < x1; sx++) {
        const p = (sy * w + sx) * 4;
        sumR += imgData[p];
        sumG += imgData[p + 1];
        sumB += imgData[p + 2];
        count++;
      }
    }
    if (count === 0) continue;
    const baseR = sumR / count;
    const baseG = sumG / count;
    const baseB = sumB / count;

    const thresh = zone.threshold ?? 20;
    const low = thresh * 0.72;
    const high = thresh * 1.45;

    for (let py = y0; py < y1; py++) {
      // Optionally blend in same-row side wall pixel if close to base wall (tracks vertical shading)
      let rowR = baseR;
      let rowG = baseG;
      let rowB = baseB;
      const sideX = x0 >= 8 ? x0 - 6 : x1 + 5 < w ? x1 + 5 : -1;
      if (sideX >= 0) {
        const sp = (py * w + sideX) * 4;
        const sr = imgData[sp];
        const sg = imgData[sp + 1];
        const sb = imgData[sp + 2];
        const sideDelta = Math.hypot(sr - baseR, sg - baseG, sb - baseB);
        if (sideDelta < 26) {
          rowR = baseR * 0.45 + sr * 0.55;
          rowG = baseG * 0.45 + sg * 0.55;
          rowB = baseB * 0.45 + sb * 0.55;
        }
      }

      for (let px = x0; px < x1; px++) {
        const p = (py * w + px) * 4;
        const dist = Math.hypot(
          imgData[p] - rowR,
          imgData[p + 1] - rowG,
          imgData[p + 2] - rowB
        );
        if (dist > low) {
          const factor = dist >= high ? 0 : 1 - (dist - low) / (high - low);
          mData[p + 3] = Math.round(mData[p + 3] * factor);
        }
      }
    }
  }

  ctx.putImageData(maskFrame, 0, 0);
}

/**
 * Magic Wand click segmentation: floods from clicked normalized point (normX, normY)
 * within color & edge similarity to cleanly add a wall or exclude an object (TV, painting, sofa).
 */
export function applyMagicWandMask(
  roomImg: HTMLImageElement,
  maskCanvas: HTMLCanvasElement,
  normX: number,
  normY: number,
  mode: "add" | "erase"
): number {
  const w = maskCanvas.width;
  const h = maskCanvas.height;
  if (!w || !h) return 0;

  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = w;
  sampleCanvas.height = h;
  const sCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
  const mCtx = maskCanvas.getContext("2d", { willReadFrequently: true });
  if (!sCtx || !mCtx) return 0;

  sCtx.drawImage(roomImg, 0, 0, w, h);
  const imgData = sCtx.getImageData(0, 0, w, h).data;
  const maskFrame = mCtx.getImageData(0, 0, w, h);
  const mData = maskFrame.data;

  const sx = clamp(Math.floor(normX * w), 0, w - 1);
  const sy = clamp(Math.floor(normY * h), 0, h - 1);
  const seedIdx = sy * w + sx;
  const sr = imgData[seedIdx * 4];
  const sg = imgData[seedIdx * 4 + 1];
  const sb = imgData[seedIdx * 4 + 2];

  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  queue[tail++] = seedIdx;
  visited[seedIdx] = 1;

  let affected = 0;
  const tol = mode === "erase" ? 48 : 60;

  while (head < tail) {
    const cur = queue[head++];
    const cx = cur % w;
    const cy = (cur - cx) / w;
    const mp = cur * 4;

    if (mode === "add") {
      mData[mp] = 255;
      mData[mp + 1] = 255;
      mData[mp + 2] = 255;
      mData[mp + 3] = 255;
    } else {
      mData[mp + 3] = 0;
    }
    affected++;

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx < w - 1 ? cur + 1 : -1,
      cy > 0 ? cur - w : -1,
      cy < h - 1 ? cur + w : -1
    ];

    for (const next of neighbors) {
      if (next < 0 || visited[next]) continue;
      visited[next] = 1;
      const np = next * 4;
      const dr = imgData[np] - sr;
      const dg = imgData[np + 1] - sg;
      const db = imgData[np + 2] - sb;
      if (Math.sqrt(dr * dr + dg * dg + db * db) <= tol) {
        queue[tail++] = next;
      }
    }
  }

  mCtx.putImageData(maskFrame, 0, 0);
  return affected;
}

function computeInverseHomography(
  dst: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number }
  ]
): number[] | null {
  const src = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 }
  ];

  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
    }
    if (Math.abs(A[pivot][col]) < 1e-10) return null;
    [A[col], A[pivot]] = [A[pivot], A[col]];
    [b[col], b[pivot]] = [b[pivot], b[col]];

    const div = A[col][col];
    for (let j = col; j < n; j++) A[col][j] /= div;
    b[col] /= div;

    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      for (let j = col; j < n; j++) A[row][j] -= factor * A[col][j];
      b[row] -= factor * b[col];
    }
  }

  const H = [b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], 1];
  const det =
    H[0] * (H[4] * H[8] - H[5] * H[7]) -
    H[1] * (H[3] * H[8] - H[5] * H[6]) +
    H[2] * (H[3] * H[7] - H[4] * H[6]);
  if (Math.abs(det) < 1e-10) return null;

  const invDet = 1 / det;
  return [
    (H[4] * H[8] - H[5] * H[7]) * invDet,
    (H[2] * H[7] - H[1] * H[8]) * invDet,
    (H[1] * H[5] - H[2] * H[4]) * invDet,
    (H[5] * H[6] - H[3] * H[8]) * invDet,
    (H[0] * H[8] - H[2] * H[6]) * invDet,
    (H[2] * H[3] - H[0] * H[5]) * invDet,
    (H[3] * H[7] - H[4] * H[6]) * invDet,
    (H[1] * H[6] - H[0] * H[7]) * invDet,
    (H[0] * H[4] - H[1] * H[3]) * invDet
  ];
}

export type RenderCompositeParams = {
  targetCanvas: HTMLCanvasElement;
  roomImg: HTMLImageElement;
  wallpaperImg: HTMLImageElement;
  quad: WallQuad;
  maskCanvas: HTMLCanvasElement | null;
  useMask: boolean;
  tilesX: number;
  tilesY: number;
  blendStrength: number; // 0.3..1.0
  shadowStrength: number; // 0..1.0
  reliefStrength?: number; // 0..1.0 (3D bump lighting matched to room light)
  lightDirectionX?: number; // -1..1
  medianWallLuminance: number;
};

/**
 * Renders the selected wallpaper onto the customer's room photo using:
 * - Perspective homography + bilinear texture filtering (anti-aliased, sharp)
 * - Luminance-preserving shadow/highlight transfer from the real wall
 * - Directional 3D relief/emboss shading matched to the room's window light
 * - Soft feathered mask clipping so furniture/TVs remain cleanly in front
 */
export function renderWallpaperOnRoom({
  targetCanvas,
  roomImg,
  wallpaperImg,
  quad,
  maskCanvas,
  useMask,
  tilesX,
  tilesY,
  blendStrength,
  shadowStrength,
  reliefStrength = 0.45,
  lightDirectionX = -0.5,
  medianWallLuminance
}: RenderCompositeParams) {
  const maxWidth = 1024;
  const scale = Math.min(1, maxWidth / roomImg.naturalWidth);
  const w = Math.max(120, Math.round(roomImg.naturalWidth * scale));
  const h = Math.max(120, Math.round(roomImg.naturalHeight * scale));

  if (targetCanvas.width !== w || targetCanvas.height !== h) {
    targetCanvas.width = w;
    targetCanvas.height = h;
  }

  const ctx = targetCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  ctx.drawImage(roomImg, 0, 0, w, h);
  const roomFrame = ctx.getImageData(0, 0, w, h);
  const roomData = roomFrame.data;

  // High-res wallpaper texture sampling buffer + luminance map for 3D relief shading
  const texSize = 512;
  const texCanvas = document.createElement("canvas");
  texCanvas.width = texSize;
  texCanvas.height = texSize;
  const texCtx = texCanvas.getContext("2d", { willReadFrequently: true });
  if (!texCtx) return;
  texCtx.drawImage(wallpaperImg, 0, 0, texSize, texSize);
  const texData = texCtx.getImageData(0, 0, texSize, texSize).data;

  const texLum = new Float32Array(texSize * texSize);
  for (let i = 0; i < texSize * texSize; i++) {
    const p = i * 4;
    texLum[i] = 0.299 * texData[p] + 0.587 * texData[p + 1] + 0.114 * texData[p + 2];
  }

  let maskData: Uint8ClampedArray | null = null;
  if (useMask && maskCanvas) {
    const scaledMask = document.createElement("canvas");
    scaledMask.width = w;
    scaledMask.height = h;
    const mCtx = scaledMask.getContext("2d", { willReadFrequently: true });
    if (mCtx) {
      mCtx.filter = "blur(1px)";
      mCtx.drawImage(maskCanvas, 0, 0, w, h);
      maskData = mCtx.getImageData(0, 0, w, h).data;
    }
  }

  const dstCorners: [
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number },
    { x: number; y: number }
  ] = [
    { x: quad.tl.x * w, y: quad.tl.y * h },
    { x: quad.tr.x * w, y: quad.tr.y * h },
    { x: quad.br.x * w, y: quad.br.y * h },
    { x: quad.bl.x * w, y: quad.bl.y * h }
  ];

  const invH = computeInverseHomography(dstCorners);
  if (!invH) return;

  const minX = clamp(Math.floor(Math.min(...dstCorners.map((p) => p.x))), 0, w - 1);
  const maxX = clamp(Math.ceil(Math.max(...dstCorners.map((p) => p.x))), 0, w - 1);
  const minY = clamp(Math.floor(Math.min(...dstCorners.map((p) => p.y))), 0, h - 1);
  const maxY = clamp(Math.ceil(Math.max(...dstCorners.map((p) => p.y))), 0, h - 1);

  const safeMedianLum = Math.max(60, medianWallLuminance || 165);
  const lx = lightDirectionX;
  const ly = -0.6;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const denom = invH[6] * x + invH[7] * y + invH[8];
      if (Math.abs(denom) < 1e-6) continue;

      const u = (invH[0] * x + invH[1] * y + invH[2]) / denom;
      const v = (invH[3] * x + invH[4] * y + invH[5]) / denom;
      if (u < 0 || u > 1 || v < 0 || v > 1) continue;

      const p = (y * w + x) * 4;
      let maskAlpha = 1;
      if (maskData) {
        maskAlpha = maskData[p + 3] / 255;
        if (maskAlpha < 0.02) continue;
      }

      const edgeU = Math.min(u, 1 - u);
      const edgeV = Math.min(v, 1 - v);
      const edgeFeather = clamp(Math.min(edgeU, edgeV) / 0.012, 0, 1);

      // Bilinear texture lookup for crisp perspective accuracy
      const tu = (((u * tilesX) % 1) + 1) % 1;
      const tv = (((v * tilesY) % 1) + 1) % 1;
      const fx = tu * (texSize - 1);
      const fy = tv * (texSize - 1);
      const x0 = fx | 0;
      const y0 = fy | 0;
      const x1 = (x0 + 1) % texSize;
      const y1 = (y0 + 1) % texSize;
      const wx = fx - x0;
      const wy = fy - y0;

      const p00 = (y0 * texSize + x0) * 4;
      const p10 = (y0 * texSize + x1) * 4;
      const p01 = (y1 * texSize + x0) * 4;
      const p11 = (y1 * texSize + x1) * 4;

      const tr =
        (texData[p00] * (1 - wx) + texData[p10] * wx) * (1 - wy) +
        (texData[p01] * (1 - wx) + texData[p11] * wx) * wy;
      const tg =
        (texData[p00 + 1] * (1 - wx) + texData[p10 + 1] * wx) * (1 - wy) +
        (texData[p01 + 1] * (1 - wx) + texData[p11 + 1] * wx) * wy;
      const tb =
        (texData[p00 + 2] * (1 - wx) + texData[p10 + 2] * wx) * (1 - wy) +
        (texData[p01 + 2] * (1 - wx) + texData[p11 + 2] * wx) * wy;

      // 3D emboss relief shading matched to room's window light direction
      let reliefShade = 0;
      if (reliefStrength > 0.01) {
        const xm = (x0 - 1 + texSize) % texSize;
        const ym = (y0 - 1 + texSize) % texSize;
        const dHx = (texLum[y0 * texSize + x1] - texLum[y0 * texSize + xm]) / 255;
        const dHy = (texLum[y1 * texSize + x0] - texLum[ym * texSize + x0]) / 255;
        reliefShade = clamp((dHx * lx + dHy * ly) * reliefStrength * 45, -24, 24);
      }

      const rr = roomData[p];
      const rg = roomData[p + 1];
      const rb = roomData[p + 2];

      // Preserve wall lighting gradient & cast shadows
      const roomLum = 0.299 * rr + 0.587 * rg + 0.114 * rb;
      const rawLightRatio = roomLum / safeMedianLum;
      const lightFactor = 1 + (clamp(rawLightRatio, 0.38, 1.28) - 1) * shadowStrength;

      const litR = clamp(tr * lightFactor + reliefShade, 0, 255);
      const litG = clamp(tg * lightFactor + reliefShade, 0, 255);
      const litB = clamp(tb * lightFactor + reliefShade, 0, 255);

      const alpha = blendStrength * maskAlpha * edgeFeather;
      roomData[p] = Math.round(rr * (1 - alpha) + litR * alpha);
      roomData[p + 1] = Math.round(rg * (1 - alpha) + litG * alpha);
      roomData[p + 2] = Math.round(rb * (1 - alpha) + litB * alpha);
    }
  }

  ctx.putImageData(roomFrame, 0, 0);
}
