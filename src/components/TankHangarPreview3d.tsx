import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { TankClassSpec } from '../types/tankWar3d';
import { buildCompositeTankMesh } from '../data/tankWar3dAssets';

interface TankHangarPreview3dProps {
  tankClass: TankClassSpec;
}

export const TankHangarPreview3d: React.FC<TankHangarPreview3dProps> = ({ tankClass }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = Math.max(300, container.clientWidth || 560);
    const h = Math.max(240, container.clientHeight || 340);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c111d);
    scene.fog = new THREE.FogExp2(0x0c111d, 0.022);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTex.texture;
    pmrem.dispose();

    // Garage Studio 3-Point Lighting + RectAreaLight Softboxes (on GPU)
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e1b18, 0.7);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe7b3, 2.4);
    key.position.set(8, 12, 8);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 8;
    key.shadow.camera.bottom = -8;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rim.position.set(-9, 6, -9);
    scene.add(rim);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xfef3c7, 3.2, 8, 3);
      softbox.position.set(0, 7.5, -4);
      softbox.lookAt(0, 1, 0);
      scene.add(softbox);
    }

    // Garage Turntable Plinth + Floor
    const floorGeo = new THREE.PlaneGeometry(80, 80);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.42,
      metalness: 0.65,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = !isSoftwareGl;
    scene.add(floor);

    const plinthGeo = new THREE.CylinderGeometry(4.6, 5.1, 0.35, 36);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.35,
      metalness: 0.8,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.175;
    plinth.receiveShadow = !isSoftwareGl;
    scene.add(plinth);

    const ringGeo = new THREE.RingGeometry(4.35, 4.55, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: tankClass.accentColor, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.36;
    scene.add(ring);

    const scale = tankClass.id === 'titan_heavy' ? 1.12 : tankClass.id === 'phantom_recon' ? 0.94 : 1.02;
    const tankRig = buildCompositeTankMesh({
      hullColor: tankClass.hullColor,
      accentColor: tankClass.accentColor,
      scale,
      role: 'player',
      isSoftwareGl,
      maxAniso,
    });
    tankRig.root.position.y = 0.35;
    scene.add(tankRig.root);

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 100);
    camera.position.set(6.4, 3.6, 6.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.45, 0);
    controls.enablePan = false;
    controls.minDistance = 5.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.enableDamping = !isSoftwareGl;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 1.25;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      if (!container) return;
      const nw = Math.max(300, container.clientWidth);
      const nh = Math.max(240, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      tankRig.turretPivot.rotation.y = Math.sin(elapsed * 0.45) * 0.25;
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTex.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, [tankClass]);

  return (
    <div
      ref={mountRef}
      className="w-full h-[280px] sm:h-[320px] rounded-xl overflow-hidden border border-[#1E293B] bg-[#0C111D]"
    />
  );
};
