import { describe, it, expect } from 'vitest';
import {
  auditLayout,
  footprintBox,
  gapBetween,
  nudgeFix,
  openingRect,
  MIN_WALKWAY_FT,
  itemsIntersect3D,
} from './clearanceAudit';
import { PlacedFurniture, RoomDimensions, WallOpening } from '@/types/studio';

const ROOM: RoomDimensions = { width: 12, depth: 12, height: 9 };

let n = 0;
function item(over: Partial<PlacedFurniture> = {}): PlacedFurniture {
  n += 1;
  return {
    instanceId: `i${n}`,
    productId: `p${n}`,
    name: `Item ${n}`,
    modelUrl: null,
    size: [3, 2, 3],
    position: [0, 0, 0],
    rotationY: 0,
    scale: 1,
    ...over,
  };
}

describe('footprintBox', () => {
  it('is the axis-aligned box for an unrotated item', () => {
    const b = footprintBox(item({ position: [1, 0, -2], size: [4, 2, 2], scale: 1 }));
    expect(b).toEqual({ x0: -1, x1: 3, z0: -3, z1: -1 });
  });

  it('swaps extents for a 90° rotation', () => {
    const b = footprintBox(item({ position: [0, 0, 0], size: [4, 2, 2], rotationY: Math.PI / 2 }));
    expect(b.x1 - b.x0).toBeCloseTo(2);
    expect(b.z1 - b.z0).toBeCloseTo(4);
  });
});

describe('3D collision checks', () => {
  it('does not treat a tabletop item touching its support as a collision', () => {
    const table = item({ name: 'Coffee Table', category: 'Coffee Table', size: [4, 1.5, 3] });
    const decor = item({ name: 'Table Lamp', category: 'Decor', mountType: 'surface', supportId: table.instanceId, position: [0, 1.5, 0], size: [1, 1.5, 1] });
    expect(itemsIntersect3D(table, decor)).toBe(false);
  });

  it('still detects furniture that overlaps in all three dimensions', () => {
    const a = item({ position: [0, 0, 0] });
    const b = item({ position: [0.5, 0, 0.5] });
    expect(itemsIntersect3D(a, b)).toBe(true);
  });
});

describe('gapBetween', () => {
  it('returns the edge gap when boxes are separated on one axis', () => {
    const a = { x0: -1, x1: 1, z0: -1, z1: 1 };
    const b = { x0: -1, x1: 1, z0: 2, z1: 4 };
    expect(gapBetween(a, b)).toBe(1);
  });

  it('returns 0 for overlapping boxes', () => {
    const a = { x0: -1, x1: 1, z0: -1, z1: 1 };
    const b = { x0: 0, x1: 2, z0: 0, z1: 2 };
    expect(gapBetween(a, b)).toBe(0);
  });
});

describe('auditLayout', () => {
  it('flags a tight seating-to-table walkway under 2.5 ft', () => {
    const sofa = item({ name: 'Sofa', category: 'Sofa', position: [0, 0, -3], size: [6, 2.5, 3] });
    const table = item({ name: 'Coffee Table', category: 'Coffee Table', position: [0, 0, 0.9], size: [4, 1.5, 2] });
    const issues = auditLayout([sofa, table], [], ROOM);
    const walk = issues.filter((i) => i.kind === 'walkway');
    expect(walk).toHaveLength(1);
    expect(walk[0].message).toContain('Sofa');
    expect(walk[0].message).toContain('Coffee Table');
    expect(walk[0].instanceIds).toEqual([sofa.instanceId, table.instanceId]);
  });

  it('does not flag a walkway of 2.5 ft or more', () => {
    const sofa = item({ name: 'Sofa', category: 'Sofa', position: [0, 0, -4], size: [6, 2.5, 3] });
    const table = item({ name: 'Coffee Table', category: 'Coffee Table', position: [0, 0, 1.5], size: [4, 1.5, 2] });
    // sofa z1 = -2.5, table z0 = 0.5 → gap 3 ft
    expect(gapBetween(footprintBox(sofa), footprintBox(table))).toBeGreaterThanOrEqual(MIN_WALKWAY_FT);
    expect(auditLayout([sofa, table], [], ROOM).filter((i) => i.kind === 'walkway')).toHaveLength(0);
  });

  it('flags overlapping furniture as a collision, not a walkway', () => {
    const a = item({ name: 'Sofa', category: 'Sofa' });
    const b = item({ name: 'Coffee Table', category: 'Coffee Table', position: [0.5, 0, 0.5] });
    const issues = auditLayout([a, b], [], ROOM);
    expect(issues.filter((i) => i.kind === 'collision')).toHaveLength(1);
    expect(issues.filter((i) => i.kind === 'walkway')).toHaveLength(0);
  });

  it('flags floor furniture blocking a door swing', () => {
    const door: WallOpening = { id: 'd1', type: 'door', wall: 'north', offset: 0, width: 3, height: 7, sill: 0 };
    const blocker = item({ name: 'Bookcase', category: 'Storage', position: [0, 0, -4.5], size: [3, 6, 1.5] });
    const clear = item({ name: 'Lamp', category: 'Lamp', position: [-5, 0, -4.5], size: [1.5, 5, 1.5] });
    const issues = auditLayout([blocker, clear], [door], ROOM);
    expect(issues.filter((i) => i.kind === 'door')).toHaveLength(1);
    expect(issues[0].instanceIds).toEqual([blocker.instanceId]);
  });

  it('only flags tall furniture blocking a window above the sill', () => {
    const win: WallOpening = { id: 'w1', type: 'window', wall: 'north', offset: 0, width: 4, height: 4, sill: 3 };
    const tall = item({ name: 'Bookcase', category: 'Storage', position: [0, 0, -5.2], size: [3, 6, 1.5] });
    const low = item({ name: 'Sofa', category: 'Sofa', position: [0, 0, -5.2], size: [4, 2.5, 3] });
    expect(auditLayout([tall], [win], ROOM).filter((i) => i.kind === 'window')).toHaveLength(1);
    expect(auditLayout([low], [win], ROOM).filter((i) => i.kind === 'window')).toHaveLength(0);
  });

  it('ignores wall-mounted items for walkways and openings', () => {
    const art = item({ name: 'Wall Art', category: 'Art', mountType: 'wall', position: [0, 4, -5.9], size: [3, 2, 0.2] });
    const door: WallOpening = { id: 'd1', type: 'door', wall: 'north', offset: 0, width: 3, height: 7, sill: 0 };
    expect(auditLayout([art], [door], ROOM)).toHaveLength(0);
  });
});

describe('nudgeFix', () => {
  it('pushes an overlapping item to at least the clearance gap', () => {
    const sofa = item({ name: 'Sofa', category: 'Sofa', position: [0, 0, 0], size: [6, 2.5, 3] });
    const table = item({ name: 'Coffee Table', category: 'Coffee Table', position: [0.5, 0, 1.2], size: [4, 1.5, 2] });
    const before = footprintBox(table);
    const result = nudgeFix(table, [sofa, table], ROOM);
    expect(result.moved).toBe(true);
    const after = footprintBox({ ...table, position: result.position });
    expect(gapBetween(footprintBox(sofa), after)).toBeGreaterThanOrEqual(0.49);
    expect(Math.abs(result.position[2] - table.position[2])).toBeGreaterThan(0);
    // Sanity: the fix moved the item, not teleported it across the room.
    expect(Math.abs(after.z1 - before.z1)).toBeLessThan(4);
  });

  it('stays inside the room when pushed toward a wall', () => {
    const sofa = item({ name: 'Sofa', category: 'Sofa', position: [0, 0, 0], size: [6, 2.5, 3] });
    const table = item({ name: 'Coffee Table', category: 'Coffee Table', position: [0, 0, -1.4], size: [4, 1.5, 2] });
    const result = nudgeFix(table, [sofa, table], ROOM);
    const box = footprintBox({ ...table, position: result.position });
    expect(box.z0).toBeGreaterThanOrEqual(-ROOM.depth / 2 - 0.001);
    expect(box.z1).toBeLessThanOrEqual(ROOM.depth / 2 + 0.001);
  });

  it('returns moved=false when there is nothing to avoid', () => {
    const lone = item({ position: [2, 0, 2] });
    const result = nudgeFix(lone, [lone], ROOM);
    expect(result.moved).toBe(false);
    expect(result.position).toEqual(lone.position);
  });
});

describe('openingRect', () => {
  it('extends a door swing into the room by its width', () => {
    const door: WallOpening = { id: 'd', type: 'door', wall: 'north', offset: 1, width: 3, height: 7, sill: 0 };
    const r = openingRect(door, ROOM);
    expect(r.z0).toBe(-6);
    expect(r.z1).toBe(-3);
    expect(r.x0).toBeCloseTo(-0.5);
    expect(r.x1).toBeCloseTo(2.5);
  });

  it('gives windows a shallow sill strip', () => {
    const win: WallOpening = { id: 'w', type: 'window', wall: 'east', offset: -2, width: 4, height: 4, sill: 3 };
    const r = openingRect(win, ROOM);
    expect(r.x1).toBe(6);
    expect(r.x0).toBeCloseTo(5.25);
    expect(r.z0).toBeCloseTo(-4);
    expect(r.z1).toBeCloseTo(0);
  });
});
