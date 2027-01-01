import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  CameraEntity,
  CharacterEntity,
  GizmoMode,
  LightEntity,
  MaterialAsset,
  PropEntity,
  TransformData,
} from '../types/forge';
import { OverlayObject } from '../types/sceneOverlay';
import {
  buildEntityHandle,
  createThreeMaterial,
  EntityHandle,
} from './entityFactory';

export interface OverlayControllerCallbacks {
  onSelect: (id: string | null) => void;
  onTransformCommit: (id: string, transform: TransformData) => void;
}

export class SceneOverlayController {
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private orbit: OrbitControls;
  private domElement: HTMLElement;
  private gizmo: TransformControls;
  private callbacks: OverlayControllerCallbacks;
  private handles = new Map<string, EntityHandle>();
  private signatures = new Map<string, string>();
  private materialsMap = new Map<string, THREE.MeshPhysicalMaterial>();
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private selectedId: string | null = null;
  private gizmoDragging = false;
  private downX = 0;
  private downY = 0;
  private enabled = true;

  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;

  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    orbit: OrbitControls,
    domElement: HTMLElement,
    callbacks: OverlayControllerCallbacks
  ) {
    this.scene = scene;
    this.camera = camera;
    this.orbit = orbit;
    this.domElement = domElement;
    this.callbacks = callbacks;

    this.gizmo = new TransformControls(camera, domElement);
    this.gizmo.setSize(0.85);
    this.scene.add(this.gizmo.getHelper());

    this.gizmo.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean(ev.value);
      this.gizmoDragging = dragging;
      this.orbit.enabled = !dragging;
      if (!dragging && this.gizmo.object && this.selectedId) {
        const obj = this.gizmo.object;
        this.callbacks.onTransformCommit(this.selectedId, {
          position: [
            Number(obj.position.x.toFixed(2)),
            Number(obj.position.y.toFixed(2)),
            Number(obj.position.z.toFixed(2)),
          ],
          rotation: [
            Number(THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1)),
            Number(THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1)),
            Number(THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1)),
          ],
          scale: [
            Number(obj.scale.x.toFixed(2)),
            Number(obj.scale.y.toFixed(2)),
            Number(obj.scale.z.toFixed(2)),
          ],
        });
      }
    });

    this.onPointerDownBound = (e: PointerEvent) => {
      this.downX = e.clientX;
      this.downY = e.clientY;
    };
    this.onPointerUpBound = (e: PointerEvent) => {
      if (!this.enabled || this.gizmoDragging) return;
      if (Math.hypot(e.clientX - this.downX, e.clientY - this.downY) > 6) return;
      const rect = this.domElement.getBoundingClientRect();
      this.ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.ndc, this.camera);
      const roots: THREE.Object3D[] = [];
      this.handles.forEach((h) => {
        if (h.root.visible) roots.push(h.root);
      });
      if (roots.length === 0) return;
      const hits = this.raycaster.intersectObjects(roots, true);
      if (hits.length > 0) {
        const id = hits[0].object.userData.overlayItemId as string | undefined;
        if (id) this.callbacks.onSelect(id);
      }
    };

    domElement.addEventListener('pointerdown', this.onPointerDownBound);
    domElement.addEventListener('pointerup', this.onPointerUpBound);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.gizmo.detach();
  }

  public setGizmoMode(mode: GizmoMode): void {
    this.gizmo.setMode(mode);
  }

  public sync(
    items: OverlayObject[],
    projectMaterials: MaterialAsset[],
    selectedId: string | null
  ): void {
    this.selectedId = selectedId;

    // 1. Sync shared PBR materials
    const validMatIds = new Set(projectMaterials.map((m) => m.id));
    this.materialsMap.forEach((mat, id) => {
      if (!validMatIds.has(id)) {
        mat.dispose();
        this.materialsMap.delete(id);
      }
    });
    for (const asset of projectMaterials) {
      const existing = this.materialsMap.get(asset.id);
      if (existing) {
        existing.color.set(asset.baseColor);
        existing.emissive.set(asset.emissive);
        existing.emissiveIntensity = asset.emissiveIntensity;
        existing.roughness = asset.roughness;
        existing.metalness = asset.metalness;
        existing.clearcoat = asset.clearcoat;
        existing.transparent = asset.opacity < 0.99;
        existing.opacity = asset.opacity;
        existing.wireframe = asset.wireframe;
        existing.needsUpdate = true;
      } else {
        this.materialsMap.set(asset.id, createThreeMaterial(asset));
      }
    }

    // 2. Remove deleted items
    const validIds = new Set(items.map((i) => i.id));
    this.handles.forEach((handle, id) => {
      if (!validIds.has(id)) {
        if (this.gizmo.object === handle.root) this.gizmo.detach();
        this.scene.remove(handle.root);
        handle.dispose();
        this.handles.delete(id);
        this.signatures.delete(id);
      }
    });

    // 3. Create or update handles
    for (const item of items) {
      const sig = JSON.stringify({
        kind: item.kind,
        materialId: item.materialId || '',
        propKind: item.propKind || '',
        archetype: item.archetype || '',
        accentColor: item.accentColor || '',
        lightKind: item.lightKind || '',
        lightColor: item.lightColor || '',
        lightIntensity: item.lightIntensity ?? 0,
        lightDistance: item.lightDistance ?? 0,
        lightEnabled: item.lightEnabled ?? true,
        castShadow: item.castShadow ?? false,
      });
      const prevSig = this.signatures.get(item.id);
      let handle = this.handles.get(item.id);

      if (!handle || prevSig !== sig) {
        if (handle) {
          if (this.gizmo.object === handle.root) this.gizmo.detach();
          this.scene.remove(handle.root);
          handle.dispose();
        }
        handle = this.buildHandle(item, projectMaterials);
        handle.root.traverse((obj) => {
          obj.userData.overlayItemId = item.id;
        });
        this.scene.add(handle.root);
        this.handles.set(item.id, handle);
        this.signatures.set(item.id, sig);
      } else if (!this.gizmoDragging) {
        handle.root.position.set(...item.transform.position);
        handle.root.rotation.set(
          THREE.MathUtils.degToRad(item.transform.rotation[0]),
          THREE.MathUtils.degToRad(item.transform.rotation[1]),
          THREE.MathUtils.degToRad(item.transform.rotation[2])
        );
        handle.root.scale.set(...item.transform.scale);
      }
      handle.root.visible = item.visible;
    }

    // 4. Attach gizmo
    if (!this.enabled || !selectedId) {
      this.gizmo.detach();
    } else {
      const target = this.handles.get(selectedId);
      if (target && target.root.visible) {
        this.gizmo.attach(target.root);
      } else {
        this.gizmo.detach();
      }
    }
  }

  private buildHandle(
    item: OverlayObject,
    projectMaterials: MaterialAsset[]
  ): EntityHandle {
    const fallbackMatId = item.materialId || projectMaterials[0]?.id || 'mat-concrete';
    if (item.kind === 'prop') {
      const e: PropEntity = {
        id: item.id,
        name: item.name,
        kind: 'prop',
        visible: item.visible,
        propKind: item.propKind || 'crate',
        materialId: fallbackMatId,
        collectible: false,
        scoreValue: 0,
        transform: item.transform,
      };
      return buildEntityHandle(e, this.materialsMap);
    }
    if (item.kind === 'character') {
      const e: CharacterEntity = {
        id: item.id,
        name: item.name,
        kind: 'character',
        visible: item.visible,
        role: 'npc',
        archetype: item.archetype || 'robot',
        materialId: fallbackMatId,
        accentColor: item.accentColor || '#1E293B',
        moveSpeed: 4,
        jumpForce: 6,
        patrol: false,
        patrolRadius: 0,
        transform: item.transform,
      };
      return buildEntityHandle(e, this.materialsMap);
    }
    if (item.kind === 'light') {
      const e: LightEntity = {
        id: item.id,
        name: item.name,
        kind: 'light',
        visible: item.visible,
        lightKind: item.lightKind || 'point',
        color: item.lightColor || '#FDE68A',
        intensity: item.lightIntensity ?? 22,
        distance: item.lightDistance ?? 20,
        castShadow: item.castShadow ?? false,
        enabled: item.lightEnabled ?? true,
        transform: item.transform,
      };
      return buildEntityHandle(e, this.materialsMap);
    }
    const cam: CameraEntity = {
      id: item.id,
      name: item.name,
      kind: 'camera',
      visible: item.visible,
      cameraMode: item.cameraMode || 'perspective',
      fov: item.fov ?? 48,
      target: [0, 1.2, 0],
      transform: item.transform,
    };
    return buildEntityHandle(cam, this.materialsMap);
  }

  public focusItem(id: string): void {
    const h = this.handles.get(id);
    if (!h) return;
    const t = h.root.position.clone();
    t.y += 1.0;
    this.orbit.target.copy(t);
    this.camera.position.set(t.x + 7, t.y + 4.5, t.z + 7.5);
    this.orbit.update();
  }

  public useCamera(item: OverlayObject): void {
    if (item.kind !== 'camera') return;
    this.camera.fov = item.fov ?? 48;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(...item.transform.position);
    this.orbit.target.set(0, 1.2, 0);
    this.orbit.update();
  }

  public dispose(): void {
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.domElement.removeEventListener('pointerup', this.onPointerUpBound);
    this.handles.forEach((h) => {
      this.scene.remove(h.root);
      h.dispose();
    });
    this.handles.clear();
    this.materialsMap.forEach((m) => m.dispose());
    this.materialsMap.clear();
    this.scene.remove(this.gizmo.getHelper());
    this.gizmo.dispose();
  }
}
