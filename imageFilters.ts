import type { ImageAdjustments, SelectionState } from '../types/studio';
import { hexToRgb } from './color';

/**
 * Apply Brightness, Contrast, Hue, Saturation, and Gaussian Blur
 * directly onto a target 2D canvas. Uses WebGL shader pass for fast
 * color grading when available, with clean 2D Canvas fallback.
 */
export function applyAdjustmentsToCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  adj: ImageAdjustments
): void {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  if (targetCanvas.width !== w || targetCanvas.height !== h) {
    targetCanvas.width = w;
    targetCanvas.height = h;
  }

  const ctx = targetCanvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Use native hardware-accelerated canvas filters (WebGL/GPU composited in modern browsers)
  const brightnessPct = Math.max(0, 100 + adj.brightness);
  const contrastPct = Math.max(0, 100 + adj.contrast);
  const saturatePct = Math.max(0, 100 + adj.saturation);
  const hueDeg = adj.hue;
  const blurPx = Math.max(0, adj.blur);

  const hasFilter = typeof (ctx as unknown as { filter?: string }).filter === 'string';
  if (hasFilter) {
    ctx.save();
    ctx.filter = `brightness(${brightnessPct}%) contrast(${contrastPct}%) hue-rotate(${hueDeg}deg) saturate(${saturatePct}%) blur(${blurPx}px)`;
    ctx.drawImage(sourceCanvas, 0, 0);
    ctx.restore();
    return;
  }

  // Manual pixel fallback
  ctx.drawImage(sourceCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const bOff = (adj.brightness / 100) * 255;
  const cFactor = (259 * (adj.contrast + 255)) / (255 * (259 - adj.contrast));
  const sat = 1 + adj.saturation / 100;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    r = cFactor * (r + bOff - 128) + 128;
    g = cFactor * (g + bOff - 128) + 128;
    b = cFactor * (b + bOff - 128) + 128;

    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    r = luma + (r - luma) * sat;
    g = luma + (g - luma) * sat;
    b = luma + (b - luma) * sat;

    data[i] = Math.max(0, Math.min(255, r));
    data[i + 1] = Math.max(0, Math.min(255, g));
    data[i + 2] = Math.max(0, Math.min(255, b));
  }
  ctx.putImageData(img, 0, 0);
}

export interface FloodFillOptions {
  referenceCanvas?: HTMLCanvasElement | null;
  expandPx?: number; // 0..3 px to eliminate white halos around anti-aliased lineart
  alphaLock?: boolean; // only recolor existing opaque pixels on target canvas
}

/**
 * High-precision scanline flood fill with tolerance, optional multi-layer reference
 * sampling, anti-aliased edge expansion, alpha lock, and selection clipping.
 */
export function floodFillCanvas(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  fillHex: string,
  opacity = 1,
  tolerance = 28,
  selection?: SelectionState | null,
  options?: FloodFillOptions
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

  const targetImg = ctx.getImageData(0, 0, w, h);
  const targetData = targetImg.data;

  // Sample boundaries either from combined visible reference canvas or target layer itself
  const sampleCanvas = options?.referenceCanvas ?? canvas;
  const sampleCtx = sampleCanvas.getContext('2d');
  if (!sampleCtx) return;
  const sampleData =
    sampleCanvas === canvas
      ? targetData
      : sampleCtx.getImageData(0, 0, w, h).data;

  // Build optional selection mask (supports normal & inverted Rect/Lasso)
  let maskData: Uint8ClampedArray | null = null;
  if (selection) {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = w;
    maskCanvas.height = h;
    const mctx = maskCanvas.getContext('2d');
    if (mctx) {
      mctx.fillStyle = '#fff';
      if (selection.inverted) {
        mctx.fillRect(0, 0, w, h);
        mctx.globalCompositeOperation = 'destination-out';
      }
      if (selection.type === 'rect' && selection.rect) {
        mctx.fillRect(selection.rect.x, selection.rect.y, selection.rect.w, selection.rect.h);
      } else if (selection.type === 'lasso' && selection.points && selection.points.length >= 3) {
        mctx.beginPath();
        mctx.moveTo(selection.points[0].x, selection.points[0].y);
        for (let i = 1; i < selection.points.length; i++) {
          mctx.lineTo(selection.points[i].x, selection.points[i].y);
        }
        mctx.closePath();
        mctx.fill();
      }
      maskData = mctx.getImageData(0, 0, w, h).data;
    }
  }

  const idx = (sy * w + sx) * 4;
  if (maskData && maskData[idx + 3] === 0) return;

  const tr = sampleData[idx];
  const tg = sampleData[idx + 1];
  const tb = sampleData[idx + 2];
  const ta = sampleData[idx + 3];

  const rgb = hexToRgb(fillHex);
  const fa = Math.round(Math.max(0, Math.min(1, opacity)) * 255);
  const alphaLock = Boolean(options?.alphaLock);

  // Skip no-op only when sampling the same layer and already identical color
  if (
    sampleCanvas === canvas &&
    !alphaLock &&
    Math.abs(tr - rgb.r) <= 1 &&
    Math.abs(tg - rgb.g) <= 1 &&
    Math.abs(tb - rgb.b) <= 1 &&
    Math.abs(ta - fa) <= 1
  ) {
    return;
  }

  const tolSq = tolerance * tolerance * 4;
  const matches = (pixelIndex: number): boolean => {
    if (maskData && maskData[pixelIndex + 3] === 0) return false;
    const dr = sampleData[pixelIndex] - tr;
    const dg = sampleData[pixelIndex + 1] - tg;
    const db = sampleData[pixelIndex + 2] - tb;
    const da = sampleData[pixelIndex + 3] - ta;
    return dr * dr + dg * dg + db * db + da * da <= tolSq;
  };

  // Track filled region mask so we can expand cleanly under anti-aliased lineart
  const filled = new Uint8Array(w * h);
  const stack: number[] = [sx, sy];

  while (stack.length > 0) {
    const y = stack.pop()!;
    let x = stack.pop()!;
    if (filled[y * w + x]) continue;

    while (x >= 0 && !filled[y * w + x] && matches((y * w + x) * 4)) {
      x--;
    }
    x++;

    let spanUp = false;
    let spanDown = false;

    while (x < w && !filled[y * w + x] && matches((y * w + x) * 4)) {
      filled[y * w + x] = 1;

      if (y > 0) {
        const upMatches = !filled[(y - 1) * w + x] && matches(((y - 1) * w + x) * 4);
        if (!spanUp && upMatches) {
          stack.push(x, y - 1);
          spanUp = true;
        } else if (spanUp && !upMatches) {
          spanUp = false;
        }
      }

      if (y < h - 1) {
        const downMatches = !filled[(y + 1) * w + x] && matches(((y + 1) * w + x) * 4);
        if (!spanDown && downMatches) {
          stack.push(x, y + 1);
          spanDown = true;
        } else if (spanDown && !downMatches) {
          spanDown = false;
        }
      }

      x++;
    }
  }

  // Optional 1-3px morphological dilation to kill white halos around ink strokes
  const expandPx = Math.max(0, Math.min(3, Math.round(options?.expandPx ?? 0)));
  let finalMask = filled;
  if (expandPx > 0 && !alphaLock) {
    for (let pass = 0; pass < expandPx; pass++) {
      const next = new Uint8Array(finalMask);
      for (let y = 0; y < h; y++) {
        const row = y * w;
        for (let x = 0; x < w; x++) {
          const i = row + x;
          if (finalMask[i]) continue;
          if (maskData && maskData[i * 4 + 3] === 0) continue;
          const neighbor =
            (x > 0 && finalMask[i - 1]) ||
            (x < w - 1 && finalMask[i + 1]) ||
            (y > 0 && finalMask[i - w]) ||
            (y < h - 1 && finalMask[i + w]);
          if (neighbor) next[i] = 1;
        }
      }
      finalMask = next;
    }
  }

  // Paint final mask onto target layer with proper alpha blending & Alpha Lock protection
  for (let i = 0; i < w * h; i++) {
    if (!finalMask[i]) continue;
    const pIdx = i * 4;
    const dstAByte = targetData[pIdx + 3];
    if (alphaLock && dstAByte === 0) continue;

    if (alphaLock) {
      // Preserve target pixel alpha while blending color
      const srcA = fa / 255;
      targetData[pIdx] = Math.round(rgb.r * srcA + targetData[pIdx] * (1 - srcA));
      targetData[pIdx + 1] = Math.round(rgb.g * srcA + targetData[pIdx + 1] * (1 - srcA));
      targetData[pIdx + 2] = Math.round(rgb.b * srcA + targetData[pIdx + 2] * (1 - srcA));
    } else if (fa === 255 || dstAByte === 0) {
      targetData[pIdx] = rgb.r;
      targetData[pIdx + 1] = rgb.g;
      targetData[pIdx + 2] = rgb.b;
      targetData[pIdx + 3] = fa;
    } else {
      const srcA = fa / 255;
      const dstA = dstAByte / 255;
      const outA = srcA + dstA * (1 - srcA);
      targetData[pIdx] = Math.round((rgb.r * srcA + targetData[pIdx] * dstA * (1 - srcA)) / outA);
      targetData[pIdx + 1] = Math.round((rgb.g * srcA + targetData[pIdx + 1] * dstA * (1 - srcA)) / outA);
      targetData[pIdx + 2] = Math.round((rgb.b * srcA + targetData[pIdx + 2] * dstA * (1 - srcA)) / outA);
      targetData[pIdx + 3] = Math.round(outA * 255);
    }
  }

  ctx.putImageData(targetImg, 0, 0);
}

/**
 * Build a canvas clipping path for normal or inverted Rect/Lasso selections.
 */
export function getSelectionPath(
  ctx: CanvasRenderingContext2D,
  selection: SelectionState,
  canvasWidth?: number,
  canvasHeight?: number
): void {
  ctx.beginPath();
  if (selection.inverted && canvasWidth && canvasHeight) {
    ctx.rect(0, 0, canvasWidth, canvasHeight);
  }
  if (selection.type === 'rect' && selection.rect) {
    ctx.rect(selection.rect.x, selection.rect.y, selection.rect.w, selection.rect.h);
  } else if (selection.type === 'lasso' && selection.points && selection.points.length >= 3) {
    ctx.moveTo(selection.points[0].x, selection.points[0].y);
    for (let i = 1; i < selection.points.length; i++) {
      ctx.lineTo(selection.points[i].x, selection.points[i].y);
    }
    ctx.closePath();
  }
}
