// Pure client-side animated GIF89a encoder (zero dependencies, works fully offline)

function writeUint16(out: number[], v: number) {
  out.push(v & 0xff, (v >> 8) & 0xff);
}

function writeAscii(out: number[], str: string) {
  for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i));
}

// Build a uniform 256-color RGB332 palette (exact 3-3-2 bit quantization)
function buildRgb332Palette(): number[] {
  const pal: number[] = [];
  for (let i = 0; i < 256; i++) {
    const r = Math.round(((i >> 5) & 0x07) * (255 / 7));
    const g = Math.round(((i >> 2) & 0x07) * (255 / 7));
    const b = Math.round((i & 0x03) * (255 / 3));
    pal.push(r, g, b);
  }
  return pal;
}

function rgbaToRgb332(r: number, g: number, b: number): number {
  return ((r & 0xe0) | ((g & 0xe0) >> 3) | ((b & 0xc0) >> 6)) & 0xff;
}

// Standard GIF LZW encoder using variable code size starting at minCodeSize = 8
function lzwEncode(indices: Uint8Array, minCodeSize = 8): number[] {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  const outBytes: number[] = [];

  let curByte = 0;
  let curBits = 0;
  let codeSize = minCodeSize + 1;
  let nextCode = endCode + 1;

  const emit = (code: number) => {
    curByte |= code << curBits;
    curBits += codeSize;
    while (curBits >= 8) {
      outBytes.push(curByte & 0xff);
      curByte >>= 8;
      curBits -= 8;
    }
  };

  let dict = new Map<number, number>();
  const resetDict = () => {
    dict = new Map<number, number>();
    codeSize = minCodeSize + 1;
    nextCode = endCode + 1;
  };

  emit(clearCode);
  let prefix = indices[0] ?? 0;

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
    } else {
      emit(prefix);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        emit(clearCode);
        resetDict();
      }
      prefix = k;
    }
  }
  emit(prefix);
  emit(endCode);
  if (curBits > 0) outBytes.push(curByte & 0xff);

  // Split into GIF sub-blocks (max 255 bytes each)
  const blocks: number[] = [minCodeSize];
  for (let i = 0; i < outBytes.length; i += 255) {
    const chunk = outBytes.slice(i, i + 255);
    blocks.push(chunk.length, ...chunk);
  }
  blocks.push(0); // block terminator
  return blocks;
}

export interface GifFrameInput {
  canvas: HTMLCanvasElement;
  delayCs?: number; // centiseconds (1/100s)
}

/**
 * Encodes an array of canvases into a looping animated GIF89a Blob.
 * Downscales large canvases cleanly so exports finish rapidly in-browser.
 */
export function encodeAnimatedGif(
  frames: GifFrameInput[],
  fps: number,
  maxDim = 640
): Blob {
  if (frames.length === 0) throw new Error('No frames to export');

  const srcW = frames[0].canvas.width;
  const srcH = frames[0].canvas.height;
  const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
  const width = Math.max(1, Math.round(srcW * scale));
  const height = Math.max(1, Math.round(srcH * scale));
  const defaultDelayCs = Math.max(2, Math.round(100 / Math.max(1, fps)));

  const tmp = document.createElement('canvas');
  tmp.width = width;
  tmp.height = height;
  const tctx = tmp.getContext('2d', { willReadFrequently: true });
  if (!tctx) throw new Error('2D context unavailable');

  const out: number[] = [];
  // Header
  writeAscii(out, 'GIF89a');
  // Logical Screen Descriptor
  writeUint16(out, width);
  writeUint16(out, height);
  // Global Color Table Flag (1), Color Res (7), Sort (0), Size (7 -> 256 colors)
  out.push(0xf7, 0x00, 0x00);
  // Global Color Table
  out.push(...buildRgb332Palette());

  // Netscape 2.0 Application Extension for infinite looping
  out.push(0x21, 0xff, 0x0b);
  writeAscii(out, 'NETSCAPE2.0');
  out.push(0x03, 0x01);
  writeUint16(out, 0); // loop forever
  out.push(0x00);

  for (const frame of frames) {
    tctx.fillStyle = '#FFFFFF';
    tctx.fillRect(0, 0, width, height);
    tctx.drawImage(frame.canvas, 0, 0, width, height);
    const img = tctx.getImageData(0, 0, width, height).data;
    const indices = new Uint8Array(width * height);
    for (let i = 0, p = 0; i < img.length; i += 4, p++) {
      indices[p] = rgbaToRgb332(img[i], img[i + 1], img[i + 2]);
    }

    const delayCs = Math.max(2, frame.delayCs ?? defaultDelayCs);
    // Graphic Control Extension
    out.push(0x21, 0xf9, 0x04, 0x04);
    writeUint16(out, delayCs);
    out.push(0x00, 0x00);

    // Image Descriptor
    out.push(0x2c);
    writeUint16(out, 0);
    writeUint16(out, 0);
    writeUint16(out, width);
    writeUint16(out, height);
    out.push(0x00);

    // LZW Image Data
    out.push(...lzwEncode(indices, 8));
  }

  // GIF Trailer
  out.push(0x3b);
  return new Blob([new Uint8Array(out)], { type: 'image/gif' });
}
