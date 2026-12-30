import type { ShapeToolId, ToolId } from '../types/studio';

export interface ShapeDefinition {
  id: ShapeToolId;
  label: string;
}

export const SHAPE_LIST: ShapeDefinition[] = [
  { id: 'line', label: 'Line' },
  { id: 'arrow', label: 'Arrow' },
  { id: 'rect', label: 'Rectangle' },
  { id: 'round-rect', label: 'Rounded Rect' },
  { id: 'circle', label: 'Circle' },
  { id: 'ellipse', label: 'Ellipse' },
  { id: 'triangle', label: 'Triangle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'pentagon', label: 'Pentagon' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'star', label: 'Star' },
  { id: 'heart', label: 'Heart' },
  { id: 'speech-bubble', label: 'Speech Bubble' },
];

export const SHAPE_ID_SET = new Set<string>(SHAPE_LIST.map((s) => s.id));

export function isShapeTool(tool: ToolId): tool is ShapeToolId {
  return SHAPE_ID_SET.has(tool);
}

// Compute regular polygon vertices inside a bounding box
function regularPolygonPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  sides: number,
  rotationOffset = -Math.PI / 2
): Array<{ x: number; y: number }> {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const rx = Math.max(0.5, Math.abs(x2 - x1) / 2);
  const ry = Math.max(0.5, Math.abs(y2 - y1) / 2);
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < sides; i++) {
    const a = rotationOffset + (i * Math.PI * 2) / sides;
    pts.push({ x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry });
  }
  return pts;
}

// Compute 5-point star vertices inside a bounding box
function starPoints(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pointsCount = 5
): Array<{ x: number; y: number }> {
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;
  const rx = Math.max(0.5, Math.abs(x2 - x1) / 2);
  const ry = Math.max(0.5, Math.abs(y2 - y1) / 2);
  const pts: Array<{ x: number; y: number }> = [];
  const total = pointsCount * 2;
  for (let i = 0; i < total; i++) {
    const factor = i % 2 === 0 ? 1 : 0.44;
    const a = -Math.PI / 2 + (i * Math.PI * 2) / total;
    pts.push({ x: cx + Math.cos(a) * rx * factor, y: cy + Math.sin(a) * ry * factor });
  }
  return pts;
}

// Draw any supported vector shape onto an HTML5 Canvas 2D context
export function drawShapeOnCanvas(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  shape: ShapeToolId,
  filled: boolean
): void {
  const rx = Math.min(x1, x2);
  const ry = Math.min(y1, y2);
  const rw = Math.abs(x2 - x1);
  const rh = Math.abs(y2 - y1);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;

  ctx.beginPath();

  switch (shape) {
    case 'line': {
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      return;
    }

    case 'arrow': {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = Math.max(12, Math.min(len * 0.34, Math.max(ctx.lineWidth * 3.6, 26)));
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.moveTo(x2 - head * Math.cos(ang - 0.48), y2 - head * Math.sin(ang - 0.48));
      ctx.lineTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(ang + 0.48), y2 - head * Math.sin(ang + 0.48));
      ctx.stroke();
      return;
    }

    case 'rect': {
      if (filled) ctx.fillRect(rx, ry, rw, rh);
      else ctx.strokeRect(rx, ry, rw, rh);
      return;
    }

    case 'round-rect': {
      const r = Math.min(rw, rh) * 0.22;
      ctx.moveTo(rx + r, ry);
      ctx.lineTo(rx + rw - r, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
      ctx.lineTo(rx + rw, ry + rh - r);
      ctx.quadraticCurveTo(rx + rw, ry + rh, rx + rw - r, ry + rh);
      ctx.lineTo(rx + r, ry + rh);
      ctx.quadraticCurveTo(rx, ry + rh, rx, ry + rh - r);
      ctx.lineTo(rx, ry + r);
      ctx.quadraticCurveTo(rx, ry, rx + r, ry);
      ctx.closePath();
      break;
    }

    case 'circle': {
      const rad = Math.max(0.5, Math.max(rw, rh) / 2);
      ctx.ellipse(cx, cy, rad, rad, 0, 0, Math.PI * 2);
      break;
    }

    case 'ellipse': {
      ctx.ellipse(cx, cy, Math.max(0.5, rw / 2), Math.max(0.5, rh / 2), 0, 0, Math.PI * 2);
      break;
    }

    case 'triangle': {
      ctx.moveTo(cx, ry);
      ctx.lineTo(rx + rw, ry + rh);
      ctx.lineTo(rx, ry + rh);
      ctx.closePath();
      break;
    }

    case 'diamond': {
      ctx.moveTo(cx, ry);
      ctx.lineTo(rx + rw, cy);
      ctx.lineTo(cx, ry + rh);
      ctx.lineTo(rx, cy);
      ctx.closePath();
      break;
    }

    case 'pentagon':
    case 'hexagon': {
      const pts = regularPolygonPoints(x1, y1, x2, y2, shape === 'pentagon' ? 5 : 6);
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      break;
    }

    case 'star': {
      const pts = starPoints(x1, y1, x2, y2, 5);
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      break;
    }

    case 'heart': {
      const top = ry + rh * 0.28;
      ctx.moveTo(cx, ry + rh * 0.96);
      ctx.bezierCurveTo(rx - rw * 0.04, ry + rh * 0.62, rx, ry + rh * 0.06, cx, top);
      ctx.bezierCurveTo(rx + rw, ry + rh * 0.06, rx + rw * 1.04, ry + rh * 0.62, cx, ry + rh * 0.96);
      ctx.closePath();
      break;
    }

    case 'speech-bubble': {
      const bodyH = rh * 0.78;
      const r = Math.min(rw, bodyH) * 0.24;
      ctx.moveTo(rx + r, ry);
      ctx.lineTo(rx + rw - r, ry);
      ctx.quadraticCurveTo(rx + rw, ry, rx + rw, ry + r);
      ctx.lineTo(rx + rw, ry + bodyH - r);
      ctx.quadraticCurveTo(rx + rw, ry + bodyH, rx + rw - r, ry + bodyH);
      ctx.lineTo(rx + rw * 0.44, ry + bodyH);
      ctx.lineTo(rx + rw * 0.22, ry + rh);
      ctx.lineTo(rx + rw * 0.26, ry + bodyH);
      ctx.lineTo(rx + r, ry + bodyH);
      ctx.quadraticCurveTo(rx, ry + bodyH, rx, ry + bodyH - r);
      ctx.lineTo(rx, ry + r);
      ctx.quadraticCurveTo(rx, ry, rx + r, ry);
      ctx.closePath();
      break;
    }
  }

  if (filled) ctx.fill();
  else ctx.stroke();
}

// Generate an SVG path string for live vector drag previews
export function buildShapeSvgPath(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  shape: ShapeToolId,
  strokeWidth = 6
): string {
  const rx = Math.min(x1, x2);
  const ry = Math.min(y1, y2);
  const rw = Math.abs(x2 - x1);
  const rh = Math.abs(y2 - y1);
  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2;

  switch (shape) {
    case 'line':
      return `M ${x1} ${y1} L ${x2} ${y2}`;

    case 'arrow': {
      const len = Math.hypot(x2 - x1, y2 - y1);
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = Math.max(12, Math.min(len * 0.34, Math.max(strokeWidth * 3.6, 26)));
      const a1x = x2 - head * Math.cos(ang - 0.48);
      const a1y = y2 - head * Math.sin(ang - 0.48);
      const a2x = x2 - head * Math.cos(ang + 0.48);
      const a2y = y2 - head * Math.sin(ang + 0.48);
      return `M ${x1} ${y1} L ${x2} ${y2} M ${a1x} ${a1y} L ${x2} ${y2} L ${a2x} ${a2y}`;
    }

    case 'rect':
      return `M ${rx} ${ry} H ${rx + rw} V ${ry + rh} H ${rx} Z`;

    case 'round-rect': {
      const r = Math.min(rw, rh) * 0.22;
      return `M ${rx + r} ${ry} H ${rx + rw - r} Q ${rx + rw} ${ry} ${rx + rw} ${ry + r} V ${ry + rh - r} Q ${rx + rw} ${ry + rh} ${rx + rw - r} ${ry + rh} H ${rx + r} Q ${rx} ${ry + rh} ${rx} ${ry + rh - r} V ${ry + r} Q ${rx} ${ry} ${rx + r} ${ry} Z`;
    }

    case 'circle': {
      const rad = Math.max(0.5, Math.max(rw, rh) / 2);
      return `M ${cx - rad} ${cy} A ${rad} ${rad} 0 1 0 ${cx + rad} ${cy} A ${rad} ${rad} 0 1 0 ${cx - rad} ${cy} Z`;
    }

    case 'ellipse': {
      const erx = Math.max(0.5, rw / 2);
      const ery = Math.max(0.5, rh / 2);
      return `M ${cx - erx} ${cy} A ${erx} ${ery} 0 1 0 ${cx + erx} ${cy} A ${erx} ${ery} 0 1 0 ${cx - erx} ${cy} Z`;
    }

    case 'triangle':
      return `M ${cx} ${ry} L ${rx + rw} ${ry + rh} L ${rx} ${ry + rh} Z`;

    case 'diamond':
      return `M ${cx} ${ry} L ${rx + rw} ${cy} L ${cx} ${ry + rh} L ${rx} ${cy} Z`;

    case 'pentagon':
    case 'hexagon': {
      const pts = regularPolygonPoints(x1, y1, x2, y2, shape === 'pentagon' ? 5 : 6);
      return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
    }

    case 'star': {
      const pts = starPoints(x1, y1, x2, y2, 5);
      return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') + ' Z';
    }

    case 'heart': {
      const top = ry + rh * 0.28;
      return `M ${cx} ${ry + rh * 0.96} C ${rx - rw * 0.04} ${ry + rh * 0.62} ${rx} ${ry + rh * 0.06} ${cx} ${top} C ${rx + rw} ${ry + rh * 0.06} ${rx + rw * 1.04} ${ry + rh * 0.62} ${cx} ${ry + rh * 0.96} Z`;
    }

    case 'speech-bubble': {
      const bodyH = rh * 0.78;
      const r = Math.min(rw, bodyH) * 0.24;
      return `M ${rx + r} ${ry} H ${rx + rw - r} Q ${rx + rw} ${ry} ${rx + rw} ${ry + r} V ${ry + bodyH - r} Q ${rx + rw} ${ry + bodyH} ${rx + rw - r} ${ry + bodyH} H ${rx + rw * 0.44} L ${rx + rw * 0.22} ${ry + rh} L ${rx + rw * 0.26} ${ry + bodyH} H ${rx + r} Q ${rx} ${ry + bodyH} ${rx} ${ry + bodyH - r} V ${ry + r} Q ${rx} ${ry} ${rx + r} ${ry} Z`;
    }
  }
}

// =========================================================================
// HOLD-TO-SNAP QUICKSHAPE RECOGNIZER (Procreate / ibis Paint X style)
// =========================================================================
export interface DetectedQuickShape {
  kind: ShapeToolId;
  label: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function simplifyRDP(pts: Array<{ x: number; y: number }>, epsilon: number): Array<{ x: number; y: number }> {
  if (pts.length <= 2) return pts;
  let maxDist = 0;
  let idx = 0;
  const start = pts[0];
  const end = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = pointToSegmentDist(pts[i].x, pts[i].y, start.x, start.y, end.x, end.y);
    if (d > maxDist) {
      maxDist = d;
      idx = i;
    }
  }
  if (maxDist > epsilon) {
    const left = simplifyRDP(pts.slice(0, idx + 1), epsilon);
    const right = simplifyRDP(pts.slice(idx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [start, end];
}

export function detectQuickShape(
  rawPoints: Array<{ x: number; y: number }>
): DetectedQuickShape | null {
  if (rawPoints.length < 4) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let totalLen = 0;

  for (let i = 0; i < rawPoints.length; i++) {
    const p = rawPoints[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
    if (i > 0) {
      totalLen += Math.hypot(p.x - rawPoints[i - 1].x, p.y - rawPoints[i - 1].y);
    }
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h);
  if (diag < 22 || totalLen < 24) return null;

  const start = rawPoints[0];
  const end = rawPoints[rawPoints.length - 1];
  const endDist = Math.hypot(end.x - start.x, end.y - start.y);

  // 1) Check Straight Line (open stroke with low deviation)
  if (endDist > diag * 0.65) {
    let maxDev = 0;
    for (let i = 1; i < rawPoints.length - 1; i++) {
      const d = pointToSegmentDist(rawPoints[i].x, rawPoints[i].y, start.x, start.y, end.x, end.y);
      if (d > maxDev) maxDev = d;
    }
    if (maxDev / endDist < 0.1) {
      let lx2 = end.x;
      let ly2 = end.y;
      // Snap gently to horizontal / vertical when within 6°
      const ang = Math.abs(Math.atan2(end.y - start.y, end.x - start.x) * (180 / Math.PI));
      if (ang < 6 || ang > 174) ly2 = start.y;
      else if (Math.abs(ang - 90) < 6) lx2 = start.x;
      return { kind: 'line', label: 'Line', x1: start.x, y1: start.y, x2: lx2, y2: ly2 };
    }
  }

  // Only detect closed geometric shapes if start & end meet reasonably closely
  const isClosed = endDist < Math.max(48, diag * 0.42);
  if (!isClosed) {
    // Fallback: if mostly straight despite slight hook, still snap to line
    let maxDev = 0;
    for (const p of rawPoints) {
      const d = pointToSegmentDist(p.x, p.y, start.x, start.y, end.x, end.y);
      if (d > maxDev) maxDev = d;
    }
    if (endDist > 30 && maxDev / endDist < 0.14) {
      return { kind: 'line', label: 'Line', x1: start.x, y1: start.y, x2: end.x, y2: end.y };
    }
    return null;
  }

  // Center & aspect ratio
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const rx = Math.max(1, w / 2);
  const ry = Math.max(1, h / 2);

  // Measure fit to normalized ellipse (x-cx)/rx, (y-cy)/ry
  let ellipseErrSum = 0;
  for (const p of rawPoints) {
    const nr = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
    ellipseErrSum += Math.abs(nr - 1);
  }
  const ellipseErr = ellipseErrSum / rawPoints.length;

  // Measure corner count with RDP simplification
  const closed = [...rawPoints, rawPoints[0]];
  const simplified = simplifyRDP(closed, Math.max(8, diag * 0.085));
  const corners = simplified.length > 1 ? simplified.slice(0, -1) : simplified;

  // Filter out near-duplicate corners near closure seam
  const cleanCorners: Array<{ x: number; y: number }> = [];
  for (const c of corners) {
    if (
      cleanCorners.length === 0 ||
      Math.hypot(c.x - cleanCorners[cleanCorners.length - 1].x, c.y - cleanCorners[cleanCorners.length - 1].y) >
        diag * 0.11
    ) {
      cleanCorners.push(c);
    }
  }
  if (
    cleanCorners.length > 2 &&
    Math.hypot(
      cleanCorners[0].x - cleanCorners[cleanCorners.length - 1].x,
      cleanCorners[0].y - cleanCorners[cleanCorners.length - 1].y
    ) <
      diag * 0.12
  ) {
    cleanCorners.pop();
  }

  // Check if ellipse/circle is a better fit than polygon corners
  const aspect = Math.min(w, h) / Math.max(1, Math.max(w, h));
  const boxArea = Math.max(1, w * h);
  let polyArea = 0;
  for (let i = 0; i < rawPoints.length; i++) {
    const p1 = rawPoints[i];
    const p2 = rawPoints[(i + 1) % rawPoints.length];
    polyArea += p1.x * p2.y - p2.x * p1.y;
  }
  polyArea = Math.abs(polyArea) / 2;
  const fillRatio = polyArea / boxArea;

  // 2) Rectangle / Square (4 corners filling most of bbox)
  if (cleanCorners.length === 4 && fillRatio > 0.72) {
    return {
      kind: 'rect',
      label: aspect > 0.82 ? 'Square' : 'Rectangle',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }

  // 3) Diamond (4 corners near edge midpoints -> fillRatio around 0.4–0.62)
  if (cleanCorners.length === 4 && fillRatio > 0.34 && fillRatio <= 0.65 && ellipseErr > 0.1) {
    return {
      kind: 'diamond',
      label: 'Diamond',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }

  // 4) Triangle
  if (cleanCorners.length === 3 && fillRatio > 0.25) {
    return {
      kind: 'triangle',
      label: 'Triangle',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }

  // 5) Circle / Ellipse
  if (ellipseErr < 0.16) {
    if (aspect > 0.82) {
      const size = (w + h) / 2;
      return {
        kind: 'circle',
        label: 'Circle',
        x1: cx - size / 2,
        y1: cy - size / 2,
        x2: cx + size / 2,
        y2: cy + size / 2,
      };
    }
    return {
      kind: 'ellipse',
      label: 'Ellipse',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }

  // 6) Pentagon / Hexagon
  if (cleanCorners.length === 5 && fillRatio > 0.45) {
    return {
      kind: 'pentagon',
      label: 'Pentagon',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }
  if (cleanCorners.length === 6 && fillRatio > 0.5) {
    return {
      kind: 'hexagon',
      label: 'Hexagon',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }

  // Final generous fallback to Circle / Ellipse for hand-drawn loops
  if (ellipseErr < 0.25) {
    return {
      kind: aspect > 0.82 ? 'circle' : 'ellipse',
      label: aspect > 0.82 ? 'Circle' : 'Ellipse',
      x1: minX,
      y1: minY,
      x2: maxX,
      y2: maxY,
    };
  }

  return null;
}
