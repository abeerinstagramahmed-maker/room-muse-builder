import { describe, expect, it } from 'vitest';
import { alignToNearestWall, isSurfaceAccessory, snapToNeighbors, surfacePlacementAt, wallPlacementForPoint, wallPlacementFromRay } from './placement';
import { PlacedFurniture } from '@/types/studio';

const room = { width: 10, depth: 10, height: 8 };
const item = (id: string, x: number, z: number): PlacedFurniture => ({
  instanceId: id, productId: id, name: id, modelUrl: null, size: [4, 3, 2], position: [x, 0, z], rotationY: 0.3, scale: 1,
});

describe('Align to nearest wall', () => {
  it('backs an item flush against the north wall', () => {
    const r = alignToNearestWall(item('a', 0, -3), room);
    expect(r.rotationY).toBe(0);
    expect(r.position[2]).toBeCloseTo(-5 + 1 + 0.05);
  });
  it('turns an item to face away from the east wall', () => {
    const r = alignToNearestWall(item('a', 4, 0), room);
    expect(r.rotationY).toBeCloseTo(-Math.PI / 2);
    expect(r.position[0]).toBeCloseTo(5 - 1 - 0.05);
  });
  it('uses the inner wall of an L-shaped cut-out', () => {
    const l = { ...room, notch: { width: 4, depth: 4 } };
    const r = alignToNearestWall(item('a', 3, 0), l);
    expect(r.rotationY).toBe(0);
    expect(r.position[2]).toBeCloseTo(-1 + 1 + 0.05);
  });
});

describe('Neighbor snapping', () => {
  it('aligns centers within 0.35 ft', () => {
    const r = snapToNeighbors(1.2, 3, 'a', [item('b', 1, -2)]);
    expect(r.x).toBe(1);
    expect(r.guideX).toBe(1);
    expect(r.z).toBe(3);
  });
  it('leaves distant items alone', () => {
    const r = snapToNeighbors(2, 3, 'a', [item('b', 1, -2)]);
    expect(r).toEqual({ x: 2, z: 3, guideX: null, guideZ: null });
  });
});

describe('Tabletop placement', () => {
  const table = { ...item('table', 0, 0), category: 'Coffee Table', size: [4, 1.5, 3] as [number, number, number] };
  const lamp = { ...item('lamp', 0, 0), category: 'Decor', name: 'Table Lamp', size: [1, 1.5, 1] as [number, number, number] };

  it('places a compact accessory on the top surface and records its support', () => {
    const result = surfacePlacementAt(0, 0, lamp, [table], 8);
    expect(result).toEqual({ position: [0, 1.5, 0], supportId: 'table' });
  });

  it('rejects a point where the full accessory footprint does not fit', () => {
    expect(surfacePlacementAt(1.7, 0, lamp, [table], 8)).toBeNull();
  });

  it('does not classify a floor-standing lamp as a tabletop accessory', () => {
    expect(isSurfaceAccessory({ ...lamp, name: 'Floor Standing Lamp', category: 'Lamp' })).toBe(false);
  });

  it('ignores objects already mounted on another tabletop as supports', () => {
    expect(surfacePlacementAt(0, 0, lamp, [{ ...table, mountType: 'surface' }], 8)).toBeNull();
  });
});

describe('Magnetic wall placement', () => {
  const wallItem = { size: [2, 1.5, 0.15] as [number, number, number], scale: 1 };

  it('snaps a cursor point to the nearest wall and sets the wall-facing rotation', () => {
    const placement = wallPlacementForPoint([0, 4, -4.7], wallItem, room);
    expect(placement?.face).toBe('north');
    expect(placement?.rotationY).toBe(0);
    expect(placement?.position[2]).toBeCloseTo(-5 + 0.075 + 0.04);
  });

  it('magnetically places a dragged item on the first wall hit by the camera ray', () => {
    const placement = wallPlacementFromRay([0, 4, 0], [0, 0, -1], wallItem, room);
    expect(placement?.face).toBe('north');
    expect(placement?.position[1]).toBe(4);
  });

  it('can snap to the inner north wall of an L-shaped room', () => {
    const lRoom = { ...room, notch: { width: 4, depth: 4 } };
    const placement = wallPlacementForPoint([2.5, 4, -0.9], wallItem, lRoom);
    expect(placement?.face).toBe('notch-z');
    expect(placement?.rotationY).toBe(0);
  });
});
