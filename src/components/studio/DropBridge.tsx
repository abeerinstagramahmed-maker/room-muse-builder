import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStudioStore } from '@/stores/studioStore';
import { getDraggedProduct } from '@/lib/catalogDrag';
import { productSize } from '@/hooks/useStudioProducts';
import { mountTypeForCategory } from '@/lib/studioConstants';
import { clampToFloor } from '@/lib/roomLayout';
import { surfacePlacementAt, wallPlacementFromRay } from '@/lib/placement';

const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
interface DropGhost {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotationY: number;
  wall: boolean;
}

/** Drops catalog products onto the floor, tabletops, or the nearest wall under the cursor. */
export function DropBridge() {
  const { gl, camera } = useThree();
  const [ghost, setGhost] = useState<DropGhost | null>(null);

  useEffect(() => {
    const el = gl.domElement;
    const ray = new THREE.Raycaster();
    const hit = new THREE.Vector3();
    const toFloor = (e: DragEvent) => {
      const r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
      return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
    };
    const over = (e: DragEvent) => {
      const p = getDraggedProduct();
      if (!p) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      const pt = toFloor(e);
      const size = productSize(p);
      if (mountTypeForCategory(p.category) === 'wall') {
        const wallSize: [number, number, number] = [size[0], size[1], 0.15];
        const placement = wallPlacementFromRay(
          [ray.ray.origin.x, ray.ray.origin.y, ray.ray.origin.z],
          [ray.ray.direction.x, ray.ray.direction.y, ray.ray.direction.z],
          { size: wallSize, scale: 1 },
          useStudioStore.getState().room,
        );
        if (placement) setGhost({ x: placement.position[0], y: placement.position[1], z: placement.position[2], w: size[0], h: size[1], d: 0.04, rotationY: placement.rotationY, wall: true });
        else setGhost(null);
        return;
      }
      if (!pt) {
        setGhost(null);
        return;
      }
      const [w, , d] = size;
      const [x, z] = clampToFloor(pt.x, pt.z, useStudioStore.getState().room, [w / 2, d / 2]);
      const { furniture, room } = useStudioStore.getState();
      const candidate = { name: p.name, category: p.category, size, scale: 1, rotationY: 0, mountType: 'floor' as const };
      const surface = surfacePlacementAt(x, z, candidate, furniture, room.height);
      setGhost({ x, y: surface?.position[1] ?? 0, z, w, h: size[1], d, rotationY: 0, wall: false });
    };
    const leave = () => setGhost(null);
    const drop = (e: DragEvent) => {
      const p = getDraggedProduct();
      setGhost(null);
      if (!p) return;
      e.preventDefault();
      const pt = toFloor(e);
      const { room, addFurniture } = useStudioStore.getState();
      const size = productSize(p);
      const base = { productId: p.id, name: p.name, category: p.category, modelUrl: p.modelUrl, rotationY: 0, scale: 1 };
      if (mountTypeForCategory(p.category) === 'wall') {
        const placement = wallPlacementFromRay(
          [ray.ray.origin.x, ray.ray.origin.y, ray.ray.origin.z],
          [ray.ray.direction.x, ray.ray.direction.y, ray.ray.direction.z],
          { size: [size[0], size[1], 0.15], scale: 1 },
          room,
        );
        if (placement) addFurniture({ ...base, size: [size[0], size[1], 0.15], position: placement.position, rotationY: placement.rotationY, mountType: 'wall' });
        return;
      }
      if (!pt) return;
      const [x, z] = clampToFloor(pt?.x ?? 0, pt?.z ?? 0, room, [size[0] / 2, size[2] / 2]);
      const item = { ...base, size, position: [x, 0, z] as [number, number, number], rotationY: 0, scale: 1, mountType: 'floor' as const };
      const surface = surfacePlacementAt(x, z, item, useStudioStore.getState().furniture, room.height);
      addFurniture({ ...item, position: surface?.position ?? item.position, mountType: surface ? 'surface' : 'floor', supportId: surface?.supportId });
    };
    el.addEventListener('dragover', over);
    el.addEventListener('dragleave', leave);
    el.addEventListener('drop', drop);
    return () => {
      el.removeEventListener('dragover', over);
      el.removeEventListener('dragleave', leave);
      el.removeEventListener('drop', drop);
    };
  }, [gl, camera]);

  if (!ghost) return null;
  if (ghost.wall) {
    return (
      <mesh position={[ghost.x, ghost.y, ghost.z]} rotation={[0, ghost.rotationY, 0]}>
        <planeGeometry args={[ghost.w, ghost.h]} />
        <meshBasicMaterial color="#f59e0b" transparent opacity={0.45} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    );
  }
  return (
    <mesh position={[ghost.x, ghost.y + 0.03, ghost.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[ghost.w, ghost.d]} />
      <meshBasicMaterial color="#f59e0b" transparent opacity={0.45} depthWrite={false} />
    </mesh>
  );
}
