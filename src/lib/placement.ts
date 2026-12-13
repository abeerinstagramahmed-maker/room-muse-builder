import { PlacedFurniture, RoomDimensions } from '@/types/studio';
import { clampToFloor, notchRect } from './roomLayout';

const GAP = 0.05;
const SURFACE_EDGE_GAP = 0.08;
const WALL_FACE_GAP = 0.04;

type Axis = 'x' | 'z';

interface WallSegment {
  face: string;
  axis: Axis;
  coordinate: number;
  alongAxis: Axis;
  min: number;
  max: number;
  rotationY: number;
  inward: -1 | 1;
}

export interface WallPlacement {
  position: [number, number, number];
  rotationY: number;
  face: string;
}

function wallSegments(room: RoomDimensions): WallSegment[] {
  const W = room.width / 2;
  const D = room.depth / 2;
  const notch = notchRect(room);
  const segments: WallSegment[] = [
    { face: 'north', axis: 'z', coordinate: -D, alongAxis: 'x', min: -W, max: notch?.x0 ?? W, rotationY: 0, inward: 1 },
    { face: 'south', axis: 'z', coordinate: D, alongAxis: 'x', min: -W, max: W, rotationY: Math.PI, inward: -1 },
    { face: 'west', axis: 'x', coordinate: -W, alongAxis: 'z', min: -D, max: D, rotationY: Math.PI / 2, inward: 1 },
    { face: 'east', axis: 'x', coordinate: W, alongAxis: 'z', min: notch?.z1 ?? -D, max: D, rotationY: -Math.PI / 2, inward: -1 },
  ];
  if (notch) {
    segments.push(
      { face: 'notch-x', axis: 'x', coordinate: notch.x0, alongAxis: 'z', min: notch.z0, max: notch.z1, rotationY: -Math.PI / 2, inward: -1 },
      { face: 'notch-z', axis: 'z', coordinate: notch.z1, alongAxis: 'x', min: notch.x0, max: notch.x1, rotationY: 0, inward: 1 },
    );
  }
  return segments;
}

function axisValue(point: [number, number, number], axis: Axis): number {
  return axis === 'x' ? point[0] : point[2];
}

function placementOnSegment(
  point: [number, number, number],
  item: Pick<PlacedFurniture, 'size' | 'scale'>,
  room: RoomDimensions,
  segment: WallSegment,
): WallPlacement | null {
  const widthHalf = (item.size[0] * item.scale) / 2;
  const halfAlong = widthHalf;
  const min = segment.min + halfAlong;
  const max = segment.max - halfAlong;
  if (max < min) return null;
  const yHalf = (item.size[1] * item.scale) / 2;
  if (room.height < yHalf * 2) return null;
  const along = Math.max(min, Math.min(max, axisValue(point, segment.alongAxis)));
  const position: [number, number, number] = [
    along,
    Math.max(yHalf, Math.min(room.height - yHalf, point[1])),
    along,
  ];
  if (segment.axis === 'x') {
    position[0] = segment.coordinate + segment.inward * ((item.size[2] * item.scale) / 2 + WALL_FACE_GAP);
  } else {
    position[2] = segment.coordinate + segment.inward * ((item.size[2] * item.scale) / 2 + WALL_FACE_GAP);
  }
  return { position, rotationY: segment.rotationY, face: segment.face };
}

/** Snaps a wall-mounted item to the nearest wall face within the given distance. */
export function wallPlacementForPoint(
  point: [number, number, number],
  item: Pick<PlacedFurniture, 'size' | 'scale'>,
  room: RoomDimensions,
  maxDistance = 1.5,
): WallPlacement | null {
  let best: { distance: number; placement: WallPlacement } | null = null;
  for (const segment of wallSegments(room)) {
    const distance = Math.abs(axisValue(point, segment.axis) - segment.coordinate);
    if (distance > maxDistance) continue;
    const along = axisValue(point, segment.alongAxis);
    const halfAlong = (item.size[0] * item.scale) / 2;
    if (along < segment.min - halfAlong || along > segment.max + halfAlong) continue;
    const placement = placementOnSegment(point, item, room, segment);
    if (placement && (!best || distance < best.distance)) best = { distance, placement };
  }
  return best?.placement ?? null;
}

/** Picks the first room wall hit by a catalog drag ray, including L-room inner walls. */
export function wallPlacementFromRay(
  origin: [number, number, number],
  direction: [number, number, number],
  item: Pick<PlacedFurniture, 'size' | 'scale'>,
  room: RoomDimensions,
): WallPlacement | null {
  let best: { distance: number; placement: WallPlacement } | null = null;
  for (const segment of wallSegments(room)) {
    const axisIndex = segment.axis === 'x' ? 0 : 2;
    const alongIndex = segment.alongAxis === 'x' ? 0 : 2;
    const component = direction[axisIndex];
    if (Math.abs(component) < 1e-6) continue;
    const distance = (segment.coordinate - origin[axisIndex]) / component;
    if (distance < 0 || (best && distance >= best.distance)) continue;
    const point: [number, number, number] = [
      origin[0] + direction[0] * distance,
      origin[1] + direction[1] * distance,
      origin[2] + direction[2] * distance,
    ];
    const halfAlong = (item.size[0] * item.scale) / 2;
    if (point[alongIndex] < segment.min + halfAlong || point[alongIndex] > segment.max - halfAlong) continue;
    if (point[1] < (item.size[1] * item.scale) / 2 || point[1] > room.height - (item.size[1] * item.scale) / 2) continue;
    const placement = placementOnSegment(point, item, room, segment);
    if (placement) best = { distance, placement };
  }
  return best?.placement ?? null;
}

const SURFACE_ACCESSORY = /decor|plant|lamp|lighting|vase|bowl|tray|candle|clock|sculpture|ornament|accessor|bookend/i;
const SURFACE_SUPPORT = /table|desk|nightstand|side table|end table|dresser|console|sideboard|credenza|cabinet|shelf/i;

type SurfaceShape = Pick<PlacedFurniture, 'name' | 'category' | 'size' | 'scale' | 'rotationY' | 'mountType'> &
  Partial<Pick<PlacedFurniture, 'instanceId'>>;

/** Identifies compact catalog items that can realistically sit on a tabletop. */
export function isSurfaceAccessory(item: SurfaceShape): boolean {
  const text = `${item.name} ${item.category ?? ''}`;
  if (item.mountType === 'wall' || /floor|standing/i.test(text) || !SURFACE_ACCESSORY.test(text)) return false;
  return item.size[0] * item.scale <= 3.5 && item.size[1] * item.scale <= 3.5 && item.size[2] * item.scale <= 3.5;
}

function footprintHalfExtents(item: Pick<PlacedFurniture, 'size' | 'scale' | 'rotationY'>): [number, number] {
  const halfW = (item.size[0] * item.scale) / 2;
  const halfD = (item.size[2] * item.scale) / 2;
  const cos = Math.abs(Math.cos(item.rotationY));
  const sin = Math.abs(Math.sin(item.rotationY));
  return [cos * halfW + sin * halfD, sin * halfW + cos * halfD];
}

export interface SurfacePlacement {
  position: [number, number, number];
  supportId: string;
}

/** Returns the top surface beneath an accessory when its full footprint fits. */
export function surfacePlacementAt(
  x: number,
  z: number,
  item: SurfaceShape,
  others: PlacedFurniture[],
  roomHeight: number,
): SurfacePlacement | null {
  if (!isSurfaceAccessory(item)) return null;
  const [itemHalfX, itemHalfZ] = footprintHalfExtents(item);
  const candidates = others
    .filter((other) => {
      if (other.instanceId === item.instanceId || other.mountType === 'wall' || other.mountType === 'surface') return false;
      const text = `${other.name} ${other.category ?? ''}`;
      if (!SURFACE_SUPPORT.test(text)) return false;
      const top = other.position[1] + other.size[1] * other.scale;
      if (top <= 0 || top + item.size[1] * item.scale > roomHeight) return false;
      const [supportHalfX, supportHalfZ] = footprintHalfExtents(other);
      return (
        Math.abs(x - other.position[0]) + itemHalfX <= supportHalfX - SURFACE_EDGE_GAP &&
        Math.abs(z - other.position[2]) + itemHalfZ <= supportHalfZ - SURFACE_EDGE_GAP
      );
    })
    .sort((a, b) => b.position[1] + b.size[1] * b.scale - (a.position[1] + a.size[1] * a.scale));
  const support = candidates[0];
  if (!support) return null;
  return {
    position: [x, support.position[1] + support.size[1] * support.scale, z],
    supportId: support.instanceId,
  };
}

interface WallCandidate { distance: number; position: [number, number]; rotationY: number }

/** Rotates an item so its back faces the nearest wall and pushes it flush against it. */
export function alignToNearestWall(item: PlacedFurniture, room: RoomDimensions): { position: [number, number, number]; rotationY: number } {
  const [x, , z] = item.position;
  const halfD = (item.size[2] * item.scale) / 2;
  const halfW = (item.size[0] * item.scale) / 2;
  const W = room.width / 2;
  const D = room.depth / 2;
  const candidates: WallCandidate[] = [
    { distance: z + D, position: [x, -D + halfD + GAP], rotationY: 0 },
    { distance: D - z, position: [x, D - halfD - GAP], rotationY: Math.PI },
    { distance: W - x, position: [W - halfD - GAP, z], rotationY: -Math.PI / 2 },
    { distance: x + W, position: [-W + halfD + GAP, z], rotationY: Math.PI / 2 },
  ];
  const n = notchRect(room);
  if (n) {
    if (z >= n.z0 && z <= n.z1 && x < n.x0) candidates.push({ distance: n.x0 - x, position: [n.x0 - halfD - GAP, z], rotationY: -Math.PI / 2 });
    if (x >= n.x0 && x <= n.x1 && z > n.z1) candidates.push({ distance: z - n.z1, position: [x, n.z1 + halfD + GAP], rotationY: 0 });
  }
  const best = candidates.reduce((a, b) => (b.distance < a.distance ? b : a));
  const sideways = Math.abs(Math.sin(best.rotationY)) > 0.5;
  const half: [number, number] = sideways ? [halfD, halfW] : [halfW, halfD];
  const [cx, cz] = clampToFloor(best.position[0], best.position[1], room, half);
  return { position: [cx, item.position[1], cz], rotationY: best.rotationY };
}

export interface SnapResult { x: number; z: number; guideX: number | null; guideZ: number | null }

/** Magnetically aligns an item's center with nearby floor items' centers on either axis. */
export function snapToNeighbors(x: number, z: number, selfId: string, others: PlacedFurniture[], threshold = 0.35): SnapResult {
  let bestX: number | null = null;
  let bestZ: number | null = null;
  let dx = threshold;
  let dz = threshold;
  for (const o of others) {
    if (o.instanceId === selfId || o.mountType === 'wall' || o.mountType === 'surface') continue;
    const ex = Math.abs(o.position[0] - x);
    const ez = Math.abs(o.position[2] - z);
    if (ex < dx) { dx = ex; bestX = o.position[0]; }
    if (ez < dz) { dz = ez; bestZ = o.position[2]; }
  }
  return { x: bestX ?? x, z: bestZ ?? z, guideX: bestX, guideZ: bestZ };
}
