import { PlacedFurniture, RoomDimensions, WallOpening } from '@/types/studio';
import { clampToFloor } from './roomLayout';

/** Minimum comfortable walkway between seating and tables, in feet. */
export const MIN_WALKWAY_FT = 2.5;
/** Clearance a "nudge away" fix aims for, in feet. */
export const NUDGE_CLEARANCE_FT = 0.5;

export type AuditIssueKind = 'collision' | 'walkway' | 'door' | 'window';

export interface AuditIssue {
  id: string;
  kind: AuditIssueKind;
  /** Placed furniture instanceIds involved in the issue. */
  instanceIds: string[];
  message: string;
  /** Floor anchor [x, z] for the 3D indicator circle. */
  anchor: [number, number];
}

interface Box { x0: number; x1: number; z0: number; z1: number }

const SEATING = /sofa|couch|loveseat|armchair|chair|recliner|bench|stool|sectional/i;
const TABLE = /table|desk/i;

/** Rotation-aware axis-aligned footprint of a floor item (feet, world coords). */
export function footprintBox(item: PlacedFurniture): Box {
  const hx0 = (item.size[0] * item.scale) / 2;
  const hz0 = (item.size[2] * item.scale) / 2;
  const c = Math.abs(Math.cos(item.rotationY));
  const s = Math.abs(Math.sin(item.rotationY));
  const hx = c * hx0 + s * hz0;
  const hz = s * hx0 + c * hz0;
  const [x, , z] = item.position;
  return { x0: x - hx, x1: x + hx, z0: z - hz, z1: z + hz };
}

/** Shortest edge-to-edge distance between two boxes (0 when they overlap). */
export function gapBetween(a: Box, b: Box): number {
  const dx = Math.max(0, Math.max(a.x0 - b.x1, b.x0 - a.x1));
  const dz = Math.max(0, Math.max(a.z0 - b.z1, b.z0 - a.z1));
  if (dx > 0 && dz > 0) return Math.hypot(dx, dz);
  return Math.max(dx, dz);
}

function overlaps(a: Box, b: Box): boolean {
  const tol = 0.02;
  return a.x0 < b.x1 - tol && b.x0 < a.x1 - tol && a.z0 < b.z1 - tol && b.z0 < a.z1 - tol;
}

/** True when two non-wall items overlap in all three world-space dimensions. */
export function itemsIntersect3D(a: PlacedFurniture, b: PlacedFurniture): boolean {
  if (!overlaps(footprintBox(a), footprintBox(b))) return false;
  const aBottom = a.position[1] ?? 0;
  const bBottom = b.position[1] ?? 0;
  const aTop = aBottom + a.size[1] * a.scale;
  const bTop = bBottom + b.size[1] * b.scale;
  const tolerance = 0.02;
  return aBottom < bTop - tolerance && bBottom < aTop - tolerance;
}

/** World-space clearance rectangle a door swings through or a window sits in. */
export function openingRect(opening: WallOpening, room: RoomDimensions): Box {
  const W = room.width / 2;
  const D = room.depth / 2;
  // Doors need their full leaf width as swing clearance; windows need less.
  const depth = opening.type === 'window' || opening.type === 'wide-window' ? 0.75 : opening.width;
  const halfW = opening.width / 2;
  switch (opening.wall) {
    case 'north':
      return { x0: opening.offset - halfW, x1: opening.offset + halfW, z0: -D, z1: -D + depth };
    case 'south':
      return { x0: opening.offset - halfW, x1: opening.offset + halfW, z0: D - depth, z1: D };
    case 'east':
      return { x0: W - depth, x1: W, z0: opening.offset - halfW, z1: opening.offset + halfW };
    case 'west':
      return { x0: -W, x1: -W + depth, z0: opening.offset - halfW, z1: opening.offset + halfW };
  }
}

function midpoint(a: Box, b: Box): [number, number] {
  return [(a.x0 + a.x1 + b.x0 + b.x1) / 4, (a.z0 + a.z1 + b.z0 + b.z1) / 4];
}

/**
 * Full layout audit: furniture collisions, walkway clearances between seating
 * and tables, and furniture blocking doors or windows. Pure — no React.
 */
export function auditLayout(
  furniture: PlacedFurniture[],
  openings: WallOpening[],
  room: RoomDimensions,
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const placedItems = furniture.filter((f) => f.mountType !== 'wall');
  const floorItems = furniture.filter((f) => f.mountType === 'floor' || f.mountType == null);
  const boxes = new Map<string, Box>();
  for (const f of placedItems) boxes.set(f.instanceId, footprintBox(f));

  let n = 0;
  const id = () => `audit_${++n}`;

  for (let i = 0; i < placedItems.length; i++) {
    for (let j = i + 1; j < placedItems.length; j++) {
      const a = placedItems[i];
      const b = placedItems[j];
      const ba = boxes.get(a.instanceId)!;
      const bb = boxes.get(b.instanceId)!;
      if (itemsIntersect3D(a, b)) {
        issues.push({
          id: id(),
          kind: 'collision',
          instanceIds: [a.instanceId, b.instanceId],
          message: `${a.name} overlaps ${b.name}`,
          anchor: midpoint(ba, bb),
        });
        continue;
      }
    }
  }

  for (let i = 0; i < floorItems.length; i++) {
    for (let j = i + 1; j < floorItems.length; j++) {
      const a = floorItems[i];
      const b = floorItems[j];
      const ba = boxes.get(a.instanceId)!;
      const bb = boxes.get(b.instanceId)!;
      if (itemsIntersect3D(a, b)) continue;
      const seatTable = (SEATING.test(a.category ?? a.name) && TABLE.test(b.category ?? b.name)) ||
        (SEATING.test(b.category ?? b.name) && TABLE.test(a.category ?? a.name));
      if (!seatTable) continue;
      const gap = gapBetween(ba, bb);
      if (gap > 0 && gap < MIN_WALKWAY_FT) {
        issues.push({
          id: id(),
          kind: 'walkway',
          instanceIds: [a.instanceId, b.instanceId],
          message: `Only ${gap.toFixed(1)} ft between ${a.name} and ${b.name} — needs ${MIN_WALKWAY_FT} ft`,
          anchor: midpoint(ba, bb),
        });
      }
    }
  }

  for (const o of openings) {
    const rect = openingRect(o, room);
    for (const f of placedItems) {
      const b = boxes.get(f.instanceId)!;
      if (!overlaps(b, rect)) continue;
      const isWindow = o.type === 'window' || o.type === 'wide-window';
      if (isWindow) {
        const bottom = f.position[1] ?? 0;
        const top = (f.position[1] ?? 0) + f.size[1] * f.scale;
        if (top <= o.sill || bottom >= o.sill + o.height) continue;
        issues.push({
          id: id(),
          kind: 'window',
          instanceIds: [f.instanceId],
          message: `${f.name} blocks the ${o.type === 'window' ? 'window' : 'wide window'}`,
          anchor: [f.position[0], f.position[2]],
        });
      } else {
        if (f.mountType === 'surface') continue;
        issues.push({
          id: id(),
          kind: 'door',
          instanceIds: [f.instanceId],
          message: `${f.name} blocks the door swing`,
          anchor: [f.position[0], f.position[2]],
        });
      }
    }
  }

  return issues;
}

export interface NudgeResult {
  position: [number, number, number];
  moved: boolean;
}

/**
 * Pure fix helper: pushes a floor item away from its nearest neighbour so the
 * boxes have NUDGE_CLEARANCE_FT of edge clearance, staying inside the room.
 */
export function nudgeFix(
  item: PlacedFurniture,
  others: PlacedFurniture[],
  room: RoomDimensions,
): NudgeResult {
  const box = footprintBox(item);
  const hx = (box.x1 - box.x0) / 2;
  const hz = (box.z1 - box.z0) / 2;
  const [x, y, z] = item.position;

  let best: { other: Box; axis: 'x' | 'z'; target: number; dist: number } | null = null;
  for (const o of others) {
    if (o.instanceId === item.instanceId || o.mountType === 'wall') continue;
    const b = footprintBox(o);
    // Try pushing along each axis; pick the axis whose required move is smaller.
    for (const axis of ['x', 'z'] as const) {
      const forward = item.position[axis === 'x' ? 0 : 2] >= (axis === 'x' ? (b.x0 + b.x1) / 2 : (b.z0 + b.z1) / 2);
      const edge = axis === 'x' ? (forward ? b.x1 : b.x0) : (forward ? b.z1 : b.z0);
      const half = axis === 'x' ? hx : hz;
      const target = edge + (forward ? NUDGE_CLEARANCE_FT + half : -(NUDGE_CLEARANCE_FT + half));
      const dist = Math.abs(target - (axis === 'x' ? x : z));
      if (!best || dist < best.dist) best = { other: b, axis, target, dist };
    }
  }
  if (!best) return { position: item.position, moved: false };

  const nx = best.axis === 'x' ? best.target : x;
  const nz = best.axis === 'z' ? best.target : z;
  const [cx, cz] = clampToFloor(nx, nz, room, [hx, hz]);
  const moved = Math.abs(cx - x) > 0.001 || Math.abs(cz - z) > 0.001;
  return { position: [cx, y, cz], moved };
}
