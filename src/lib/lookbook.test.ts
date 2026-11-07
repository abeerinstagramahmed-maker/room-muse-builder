import { describe, it, expect } from 'vitest';
import { deriveScenePalette, lookbookDimensionsLabel } from './lookbook';
import { PlacedFurniture, WallColors } from '@/types/studio';

const WALLS: WallColors = { north: '#e8e4dd', south: '#e8e4dd', east: '#E8E4DD', west: '#d9cbb4' };

const item = (finish?: string): PlacedFurniture => ({
  instanceId: 'i1',
  productId: 'p1',
  name: 'Sofa',
  modelUrl: null,
  size: [6, 2.5, 3],
  position: [0, 0, 0],
  rotationY: 0,
  scale: 1,
  finish,
});

describe('lookbookDimensionsLabel', () => {
  it('formats dimensions and square footage', () => {
    expect(lookbookDimensionsLabel({ width: 15, depth: 20, height: 9 })).toBe('15 × 20 ft · 300 sq ft');
  });

  it('rounds fractional dimensions', () => {
    expect(lookbookDimensionsLabel({ width: 12.4, depth: 10.6, height: 8 })).toBe('12 × 11 ft · 131 sq ft');
  });
});

describe('deriveScenePalette', () => {
  it('collects walls, floor, rugs and finishes without duplicates', () => {
    const palette = deriveScenePalette(
      WALLS,
      '#C49A6C',
      ['#B5694F', '#c49a6c'],
      [item('walnut'), item('WALNUT'), item('charcoal')],
    );
    const lowered = palette.map((c) => c.toLowerCase());
    expect(lowered).toEqual(
      expect.arrayContaining(['#e8e4dd', '#d9cbb4', '#c49a6c', '#b5694f', '#5a3a28', '#3b3b3f']),
    );
    // case-insensitive dedupe: '#E8E4DD' from east wall appears once
    expect(lowered.filter((c) => c === '#e8e4dd')).toHaveLength(1);
    expect(lowered.filter((c) => c === '#c49a6c')).toHaveLength(1);
  });

  it('caps the palette and skips unknown finishes', () => {
    expect(deriveScenePalette(WALLS, '#c49a6c', [], [item('not-a-finish')])).toHaveLength(3);
    expect(deriveScenePalette(WALLS, '#c49a6c', ['#111111', '#222222'], [], 4)).toHaveLength(4);
  });
});
