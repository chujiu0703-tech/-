import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../game/audio';
import type { ChapterData } from '../game/types';

type LightingMode = 'safelight' | 'studio' | 'silver';
type CameraPreset = 'overview' | 'enlarger' | 'camera' | 'tray';

interface ThreeEnlargerSceneProps {
  chapter: ChapterData;
  onJumpToDarkroom: () => void;
}

const CAMERA_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [4.2, 3.0, 4.6], target: [0.0, 0.85, 0.0] },
  enlarger: { pos: [2.1, 2.3, 2.4], target: [-0.45, 1.35, -0.2] },
  camera: { pos: [2.4, 1.35, 2.3], target: [1.35, 0.42, 0.75] },
  tray: { pos: [0.25, 1.45, 1.85], target: [0.25, 0.14, 1.08] },
};

const PROP_LORE: Record<string, { title: string; detail: string }> = {
  enlarger: {
    title: '老式黄铜聚光放大机',
    detail:
      '外婆 1979 年留下的光学放大机。每当调动风箱与聚光罩，底片里被时间模糊的颗粒就会重新对齐。',
  },
  camera: {
    title: '海鸥 4A 双反相机',
    detail:
      '上镜头取景、下镜头成像。1988 年立秋那天，外婆把它架在三脚架上，却自己站到了取景框外。',
  },
  tray: {
    title: '恒温瓷质显影药盘',
    detail:
      '二十度的药水漫过相纸时，未曾说出口的那句话会先于人脸浮现出来。',
  },
  safelight: {
    title: '深红暗房安全灯',
    detail:
      '银盐相纸对红光迟钝，却足够照亮修片师指尖的温度。',
  },
};

function createWoodTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4A3122';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const y = (i / 140) * 512;
    ctx.strokeStyle =
      i % 3 === 0 ? 'rgba(28,16,10,0.28)' : 'rgba(116,78,52,0.18)';
    ctx.lineWidth = 1 + (i % 4);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.02 + i * 0.35) * 4);
    }
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(c);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;
  return { map, bumpMap };
}

function createPhotoPlateTexture(
  photoUrl: string | undefined,
  motif: ChapterData['photoMotif'],
  isCyan: boolean,
  maxAniso: number,
  onLoaded?: () => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const drawFrameAndStamp = () => {
    ctx.strokeStyle = isCyan ? '#9BD0F5' : '#2D221B';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, 476, 348);

    ctx.fillStyle = isCyan ? 'rgba(14, 36, 57, 0.82)' : 'rgba(239, 229, 213, 0.88)';
    ctx.fillRect(20, 322, 472, 42);
    ctx.fillStyle = isCyan ? '#9BD0F5' : '#4A392C';
    ctx.font = '16px monospace';
    ctx.fillText(
      isCyan ? 'CYANOTYPE · 18.8C · 1998' : 'LUCKY SHD 100 · LINSHUIXIANG',
      34,
      349
    );
  };

  // Immediate fallback plate while photo image decodes
  ctx.fillStyle = isCyan ? '#143352' : '#EFE5D5';
  ctx.fillRect(0, 0, 512, 384);
  ctx.fillStyle = isCyan ? '#244F7A' : '#D5C3AA';
  ctx.fillRect(28, 28, 456, 290);
  drawFrameAndStamp();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;

  if (photoUrl) {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      ctx.fillStyle = isCyan ? '#0E2439' : '#EFE5D5';
      ctx.fillRect(0, 0, 512, 384);

      ctx.drawImage(img, 24, 24, 464, 298);
      if (isCyan) {
        ctx.fillStyle = 'rgba(14, 58, 108, 0.48)';
        ctx.fillRect(24, 24, 464, 298);
      } else {
        ctx.fillStyle = 'rgba(130, 88, 42, 0.12)';
        ctx.fillRect(24, 24, 464, 298);
      }

      drawFrameAndStamp();
      tex.needsUpdate = true;
      onLoaded?.();
    };
    img.src = photoUrl;
  } else {
    ctx.fillStyle = isCyan ? '#8AC5EE' : '#6A5342';
    ctx.font = '20px sans-serif';
    ctx.fillText(`SILVER SALT PLATE · ${motif.toUpperCase()}`, 90, 175);
  }

  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// Pre-allocated scratch objects outside render loop
const _pointer = new THREE.Vector2();
const _targetVec = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export const ThreeEnlargerScene: React.FC<ThreeEnlargerSceneProps> = ({
  chapter,
  onJumpToDarkroom,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [explodeFactor, setExplodeFactor] = useState(0);
  const [lightingMode, setLightingMode] = useState<LightingMode>('safelight');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [inspectedProp, setInspectedProp] = useState<string>('enlarger');
  const [webglError, setWebglError] = useState(false);

  const explodeRef = useRef(0);
  const lightingRef = useRef<LightingMode>('safelight');
  const presetTargetRef = useRef<CameraPreset | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const chapterRef = useRef(chapter);
  const updatePhotoTextureRef = useRef<((ch: ChapterData) => void) | null>(null);

  useEffect(() => {
    explodeRef.current = explodeFactor;
    requestRenderRef.current();
  }, [explodeFactor]);

  useEffect(() => {
    lightingRef.current = lightingMode;
    requestRenderRef.current();
  }, [lightingMode]);

  useEffect(() => {
    chapterRef.current = chapter;
    updatePhotoTextureRef.current?.(chapter);
    requestRenderRef.current();
  }, [chapter]);

  // Keyboard [H] to toggle collapsible bottom dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL guard
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x130c0d);
    scene.fog = new THREE.FogExp2(0x130c0d, 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    camera.position.set(...CAMERA_TARGETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_TARGETS.overview.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.8;
    controls.maxDistance = 9.0;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.update();

    // Studio Environment Reflection (mandatory for brass, chrome, and glass)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Balanced 3-point + Safelight Studio Rig
    const hemiLight = new THREE.HemisphereLight(0x8aa2c8, 0x2c1b12, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffd7a8, 2.0);
    keyLight.position.set(3.5, 5.2, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x9dc0e6, 0.9);
    rimLight.position.set(-4.0, 3.2, -3.5);
    scene.add(rimLight);

    const safelightPoint = new THREE.PointLight(0xd93829, 4.5, 8, 2);
    safelightPoint.position.set(0.35, 2.5, 0.55);
    scene.add(safelightPoint);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const { map: woodMap, bumpMap: woodBump } = createWoodTexture(maxAniso);
    const contactTex = createContactShadowTexture();
    const photoTex = createPhotoPlateTexture(
      chapterRef.current.photoUrl,
      chapterRef.current.photoMotif,
      chapterRef.current.developMethod === 'cyanotype',
      maxAniso,
      () => requestRenderRef.current()
    );

    const disposables: Array<{ dispose: () => void }> = [
      envTex,
      woodMap,
      woodBump,
      contactTex,
      photoTex,
    ];

    // Darkroom Workbench Floor
    const benchGeo = new THREE.CylinderGeometry(5.5, 5.8, 0.25, 48);
    const benchMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: woodMap,
      bumpMap: woodBump,
      bumpScale: 0.015,
      roughness: 0.72,
      metalness: 0.05,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.position.y = -0.125;
    benchMesh.receiveShadow = true;
    scene.add(benchMesh);
    disposables.push(benchGeo, benchMat);

    // Materials with calibrated PBR roughness/metalness contrast
    const castIronMat = new THREE.MeshStandardMaterial({
      color: 0x22252a,
      roughness: 0.68,
      metalness: 0.45,
    });
    const brushedBrassMat = new THREE.MeshPhysicalMaterial({
      color: 0xc99a4b,
      roughness: 0.22,
      metalness: 0.92,
      anisotropy: 0.75,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd9dee4,
      roughness: 0.16,
      metalness: 0.94,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x1e1917,
      roughness: 0.84,
      metalness: 0.04,
      bumpMap: woodBump,
      bumpScale: 0.008,
    });
    const glassLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      roughness: 0.05,
      metalness: 0.0,
      ior: 1.54,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.88,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 1,
    });
    const redFilterMat = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c,
      emissive: 0x5c0909,
      emissiveIntensity: 0.6,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.78,
    });
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0ebe2,
      roughness: 0.14,
      metalness: 0.02,
      clearcoat: 0.85,
    });
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: contactTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    });
    disposables.push(
      castIronMat,
      brushedBrassMat,
      chromeMat,
      leatherMat,
      glassLensMat,
      redFilterMat,
      ceramicMat,
      shadowPlaneMat
    );

    const addContactShadow = (x: number, z: number, radius: number) => {
      const geo = new THREE.CircleGeometry(radius, 32);
      const m = new THREE.Mesh(geo, shadowPlaneMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.015, z);
      scene.add(m);
      disposables.push(geo);
    };

    const interactables: THREE.Object3D[] = [];

    // --------------------------------------------------------
    // 1. COMPOSITE HERO MODEL: Vintage Brass & Cast-Iron Enlarger (9 parts)
    // --------------------------------------------------------
    const enlargerGroup = new THREE.Group();
    enlargerGroup.position.set(-0.55, 0, -0.25);
    enlargerGroup.userData.propId = 'enlarger';

    // Baseboard (beveled ExtrudeGeometry)
    const boardShape = new THREE.Shape();
    boardShape.moveTo(-0.85, -0.68);
    boardShape.lineTo(0.85, -0.68);
    boardShape.lineTo(0.85, 0.68);
    boardShape.lineTo(-0.85, 0.68);
    boardShape.closePath();
    const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelSize: 0.025,
      bevelThickness: 0.025,
      bevelSegments: 2,
    });
    boardGeo.rotateX(-Math.PI / 2);
    const baseboard = new THREE.Mesh(boardGeo, benchMat);
    baseboard.position.y = 0.02;
    baseboard.castShadow = true;
    baseboard.receiveShadow = true;
    enlargerGroup.add(baseboard);
    disposables.push(boardGeo);

    // Cast-iron mounting flange
    const flangeGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.14, 24);
    const flange = new THREE.Mesh(flangeGeo, castIronMat);
    flange.position.set(0, 0.18, -0.45);
    flange.castShadow = true;
    enlargerGroup.add(flange);
    disposables.push(flangeGeo);

    // Chrome vertical rack column
    const colGeo = new THREE.CylinderGeometry(0.055, 0.055, 2.35, 20);
    const col = new THREE.Mesh(colGeo, chromeMat);
    col.position.set(0, 1.38, -0.45);
    col.castShadow = true;
    enlargerGroup.add(col);
    disposables.push(colGeo);

    // Elevation arm carriage (animates in Exploded View)
    const carriageGroup = new THREE.Group();
    carriageGroup.position.set(0, 1.35, 0.04);
    const armGeo = new THREE.BoxGeometry(0.24, 0.14, 0.56);
    const arm = new THREE.Mesh(armGeo, castIronMat);
    arm.position.set(0, 0, -0.24);
    carriageGroup.add(arm);
    disposables.push(armGeo);

    // Brass condenser head (LatheGeometry)
    const domePoints = [
      new THREE.Vector2(0.01, 0.42),
      new THREE.Vector2(0.18, 0.36),
      new THREE.Vector2(0.27, 0.2),
      new THREE.Vector2(0.27, 0.0),
      new THREE.Vector2(0.22, 0.0),
    ];
    const domeGeo = new THREE.LatheGeometry(domePoints, 28);
    const condenserDome = new THREE.Mesh(domeGeo, brushedBrassMat);
    condenserDome.position.set(0, 0.24, 0.05);
    condenserDome.castShadow = true;
    carriageGroup.add(condenserDome);
    disposables.push(domeGeo);

    // Negative carrier plate stage + protruding 35mm film strip
    const carrierGeo = new THREE.BoxGeometry(0.54, 0.045, 0.44);
    const carrierMesh = new THREE.Mesh(carrierGeo, castIronMat);
    carrierMesh.position.set(0, 0.21, 0.05);
    carriageGroup.add(carrierMesh);
    const filmStripGeo = new THREE.BoxGeometry(0.84, 0.008, 0.14);
    const filmStripMat = new THREE.MeshStandardMaterial({
      color: 0x3b2416,
      roughness: 0.25,
      metalness: 0.15,
    });
    const filmStripMesh = new THREE.Mesh(filmStripGeo, filmStripMat);
    filmStripMesh.position.set(0, 0.025, 0);
    carrierMesh.add(filmStripMesh);
    disposables.push(carrierGeo, filmStripGeo, filmStripMat);

    // Accordion leather bellows (LatheGeometry stepped pleats)
    const bellowPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const y = (i / 8) * 0.32;
      const r = 0.18 - (1 - i / 8) * 0.06 + (i % 2 === 0 ? 0.025 : 0);
      bellowPts.push(new THREE.Vector2(r, y));
    }
    const bellowsGeo = new THREE.LatheGeometry(bellowPts, 16);
    const bellowsMesh = new THREE.Mesh(bellowsGeo, leatherMat);
    bellowsMesh.position.set(0, -0.13, 0.05);
    carriageGroup.add(bellowsMesh);
    disposables.push(bellowsGeo);

    // Multi-element optical projection lens assembly
    const lensAssembly = new THREE.Group();
    lensAssembly.position.set(0, -0.2, 0.05);
    const barrelGeo = new THREE.CylinderGeometry(0.1, 0.085, 0.16, 24);
    const barrel = new THREE.Mesh(barrelGeo, brushedBrassMat);
    lensAssembly.add(barrel);
    const glassGeo = new THREE.SphereGeometry(0.078, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.45);
    const frontElement = new THREE.Mesh(glassGeo, glassLensMat);
    frontElement.rotation.x = Math.PI;
    frontElement.position.y = -0.06;
    lensAssembly.add(frontElement);
    carriageGroup.add(lensAssembly);
    disposables.push(barrelGeo, glassGeo);

    // Swing-arm crimson safelight filter beneath lens
    const filterPivot = new THREE.Group();
    filterPivot.position.set(0.16, -0.34, 0.05);
    const filterDiscGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.015, 24);
    const filterDisc = new THREE.Mesh(filterDiscGeo, redFilterMat);
    filterDisc.position.set(-0.16, 0, 0);
    filterPivot.add(filterDisc);
    carriageGroup.add(filterPivot);
    disposables.push(filterDiscGeo);

    enlargerGroup.add(carriageGroup);
    scene.add(enlargerGroup);
    addContactShadow(-0.55, -0.25, 1.05);
    interactables.push(enlargerGroup);

    // --------------------------------------------------------
    // 2. COMPOSITE MODEL: Grandma's Twin-Lens Reflex Camera (7 parts)
    // --------------------------------------------------------
    const tlrGroup = new THREE.Group();
    tlrGroup.position.set(1.38, 0, 0.65);
    tlrGroup.rotation.y = -0.48;
    tlrGroup.userData.propId = 'camera';

    const bodyGeo = new THREE.BoxGeometry(0.42, 0.56, 0.36);
    const tlrBody = new THREE.Mesh(bodyGeo, leatherMat);
    tlrBody.position.y = 0.28;
    tlrBody.castShadow = true;
    tlrGroup.add(tlrBody);

    const plateGeo = new THREE.BoxGeometry(0.38, 0.48, 0.03);
    const frontPlate = new THREE.Mesh(plateGeo, chromeMat);
    frontPlate.position.set(0, 0.28, 0.19);
    tlrGroup.add(frontPlate);

    const lensRingGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.07, 24);
    lensRingGeo.rotateX(Math.PI / 2);
    const upperRing = new THREE.Mesh(lensRingGeo, chromeMat);
    upperRing.position.set(0, 0.39, 0.22);
    const lowerRing = new THREE.Mesh(lensRingGeo, chromeMat);
    lowerRing.position.set(0, 0.19, 0.22);
    tlrGroup.add(upperRing, lowerRing);

    const tlrGlassGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.02, 20);
    tlrGlassGeo.rotateX(Math.PI / 2);
    const upperGlass = new THREE.Mesh(tlrGlassGeo, glassLensMat);
    upperGlass.position.set(0, 0.39, 0.25);
    const lowerGlass = new THREE.Mesh(tlrGlassGeo, glassLensMat);
    lowerGlass.position.set(0, 0.19, 0.25);
    tlrGroup.add(upperGlass, lowerGlass);

    const hoodGeo = new THREE.BoxGeometry(0.36, 0.12, 0.32);
    const finderHood = new THREE.Mesh(hoodGeo, castIronMat);
    finderHood.position.set(0, 0.62, 0);
    tlrGroup.add(finderHood);

    const crankGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.16, 12);
    crankGeo.rotateZ(Math.PI / 2);
    const crank = new THREE.Mesh(crankGeo, brushedBrassMat);
    crank.position.set(0.25, 0.26, 0);
    tlrGroup.add(crank);

    disposables.push(bodyGeo, plateGeo, lensRingGeo, tlrGlassGeo, hoodGeo, crankGeo);
    scene.add(tlrGroup);
    addContactShadow(1.38, 0.65, 0.45);
    interactables.push(tlrGroup);

    // --------------------------------------------------------
    // 3. COMPOSITE MODEL: Porcelain Developing Tray & Photo Plate
    // --------------------------------------------------------
    const trayGroup = new THREE.Group();
    trayGroup.position.set(0.25, 0, 1.1);
    trayGroup.rotation.y = 0.16;
    trayGroup.userData.propId = 'tray';

    const outerShape = new THREE.Shape();
    outerShape.moveTo(-0.64, -0.48);
    outerShape.lineTo(0.64, -0.48);
    outerShape.lineTo(0.64, 0.48);
    outerShape.lineTo(-0.64, 0.48);
    outerShape.closePath();
    const trayGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.02,
      bevelSegments: 2,
    });
    trayGeo.rotateX(-Math.PI / 2);
    const trayMesh = new THREE.Mesh(trayGeo, ceramicMat);
    trayMesh.position.y = 0.02;
    trayMesh.castShadow = true;
    trayMesh.receiveShadow = true;
    trayGroup.add(trayMesh);

    // Sculpted recessed porcelain rim walls around the basin
    const rimH = 0.13;
    const rimThick = 0.055;
    const wallLongGeo = new THREE.BoxGeometry(1.3, rimH, rimThick);
    const wallShortGeo = new THREE.BoxGeometry(rimThick, rimH, 0.96);
    const frontWall = new THREE.Mesh(wallLongGeo, ceramicMat);
    frontWall.position.set(0, 0.11, 0.47);
    const backWall = new THREE.Mesh(wallLongGeo, ceramicMat);
    backWall.position.set(0, 0.11, -0.47);
    const leftWall = new THREE.Mesh(wallShortGeo, ceramicMat);
    leftWall.position.set(-0.625, 0.11, 0);
    const rightWall = new THREE.Mesh(wallShortGeo, ceramicMat);
    rightWall.position.set(0.625, 0.11, 0);
    [frontWall, backWall, leftWall, rightWall].forEach((w) => {
      w.castShadow = true;
      w.receiveShadow = true;
      trayGroup.add(w);
    });

    const photoPlaneGeo = new THREE.PlaneGeometry(1.02, 0.76);
    const photoPlaneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: photoTex,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.08,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const photoMesh = new THREE.Mesh(photoPlaneGeo, photoPlaneMat);
    photoMesh.rotation.x = -Math.PI / 2;
    photoMesh.position.y = 0.145;
    trayGroup.add(photoMesh);

    let activePhotoTex = photoTex;
    updatePhotoTextureRef.current = (ch: ChapterData) => {
      const nextTex = createPhotoPlateTexture(
        ch.photoUrl,
        ch.photoMotif,
        ch.developMethod === 'cyanotype',
        maxAniso,
        () => requestRenderRef.current()
      );
      photoPlaneMat.map = nextTex;
      photoPlaneMat.needsUpdate = true;
      if (activePhotoTex && activePhotoTex !== nextTex) {
        activePhotoTex.dispose();
      }
      activePhotoTex = nextTex;
    };

    const liquidGeo = new THREE.PlaneGeometry(1.14, 0.84);
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: 0x7c4a42,
      roughness: 0.16,
      metalness: 0.02,
      transparent: true,
      opacity: 0.14,
      clearcoat: 0.22,
      depthWrite: false,
    });
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.rotation.x = -Math.PI / 2;
    liquidMesh.position.y = 0.158;
    trayGroup.add(liquidMesh);

    disposables.push(
      trayGeo,
      wallLongGeo,
      wallShortGeo,
      photoPlaneGeo,
      photoPlaneMat,
      liquidGeo,
      liquidMat
    );
    scene.add(trayGroup);
    addContactShadow(0.25, 1.1, 0.85);
    interactables.push(trayGroup);

    // --------------------------------------------------------
    // 4. COMPOSITE MODEL: Hanging Crimson Safelight
    // --------------------------------------------------------
    const lampGroup = new THREE.Group();
    lampGroup.position.set(0.35, 2.75, 0.55);
    lampGroup.userData.propId = 'safelight';

    const cordGeo = new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8);
    const cordMesh = new THREE.Mesh(cordGeo, leatherMat);
    cordMesh.position.y = 0.7;
    lampGroup.add(cordMesh);

    const shadePts = [
      new THREE.Vector2(0.05, 0.22),
      new THREE.Vector2(0.18, 0.16),
      new THREE.Vector2(0.28, 0.0),
    ];
    const shadeGeo = new THREE.LatheGeometry(shadePts, 24);
    const shadeMesh = new THREE.Mesh(shadeGeo, castIronMat);
    lampGroup.add(shadeMesh);

    const bulbGeo = new THREE.SphereGeometry(0.1, 16, 16);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xff3b2f,
      emissive: 0xd92b1c,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    });
    const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
    bulbMesh.position.y = -0.02;
    lampGroup.add(bulbMesh);

    disposables.push(cordGeo, shadeGeo, bulbGeo, bulbMat);
    scene.add(lampGroup);
    interactables.push(lampGroup);

    // Raycaster for direct 3D object click inspection
    const raycaster = new THREE.Raycaster();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(
        ev.clientX - pointerDownPos.x,
        ev.clientY - pointerDownPos.y
      );
      if (dist > 6) return; // Dragging camera, not clicking a prop

      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointer, camera);

      const hits = raycaster.intersectObjects(interactables, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.propId) {
          obj = obj.parent;
        }
        if (obj?.userData.propId) {
          soundEngine.playTapeClick();
          setInspectedProp(obj.userData.propId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Cancel scripted camera transition if user drags OrbitControls
    const onControlStart = () => {
      presetTargetRef.current = null;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Coalesced on-demand renderer + afterDraw guard for software WebGL
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let currentExplode = 0;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = typeof gl.fenceSync === 'function'
        ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      let polls = 0;
      const poll = () => {
        polls += 1;
        gl.flush();
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED && polls < 12) {
          frameId = window.setTimeout(poll, 10);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 40);
        }
      };
      frameId = window.setTimeout(poll, 10);
    }

    function applySceneUpdates(dt: number): boolean {
      let needsAnotherFrame = false;

      // Smoothly damp Exploded View separation
      const targetEx = explodeRef.current;
      if (Math.abs(currentExplode - targetEx) > 0.002) {
        currentExplode = THREE.MathUtils.damp(currentExplode, targetEx, 7, dt);
        needsAnotherFrame = true;
      } else {
        currentExplode = targetEx;
      }

      condenserDome.position.y = 0.24 + currentExplode * 0.55;
      carrierMesh.position.y = 0.21 + currentExplode * 0.28;
      bellowsMesh.position.y = -0.13 - currentExplode * 0.12;
      lensAssembly.position.y = -0.2 - currentExplode * 0.36;
      filterPivot.rotation.y = currentExplode * 0.85;

      // Apply Lighting Mode
      const lMode = lightingRef.current;
      if (lMode === 'safelight') {
        (scene.background as THREE.Color).setHex(0x130c0d);
        (scene.fog as THREE.FogExp2).color.setHex(0x130c0d);
        safelightPoint.intensity = 4.8;
        keyLight.color.setHex(0xffc99e);
        keyLight.intensity = 1.65;
        bulbMat.emissiveIntensity = 2.4;
      } else if (lMode === 'studio') {
        (scene.background as THREE.Color).setHex(0x211b17);
        (scene.fog as THREE.FogExp2).color.setHex(0x211b17);
        safelightPoint.intensity = 0.8;
        keyLight.color.setHex(0xfff1dc);
        keyLight.intensity = 2.5;
        bulbMat.emissiveIntensity = 0.5;
      } else {
        (scene.background as THREE.Color).setHex(0x141619);
        (scene.fog as THREE.FogExp2).color.setHex(0x141619);
        safelightPoint.intensity = 0.0;
        keyLight.color.setHex(0xe5ecf5);
        keyLight.intensity = 2.2;
        bulbMat.emissiveIntensity = 0.2;
      }

      // Smoothly damp Camera Preset transitions
      const preset = presetTargetRef.current;
      if (preset) {
        const cfg = CAMERA_TARGETS[preset];
        _targetVec.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
        _targetLook.set(cfg.target[0], cfg.target[1], cfg.target[2]);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetVec.x, 10, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetVec.y, 10, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetVec.z, 10, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, 10, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, 10, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, 10, dt);
        if (
          camera.position.distanceTo(_targetVec) < 0.03 &&
          controls.target.distanceTo(_targetLook) < 0.03
        ) {
          camera.position.copy(_targetVec);
          controls.target.copy(_targetLook);
          presetTargetRef.current = null;
        } else {
          needsAnotherFrame = true;
        }
      }

      controls.update();
      return needsAnotherFrame;
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const keepGoing = applySceneUpdates(dt);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || keepGoing) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    requestRenderRef.current = requestRender;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    requestRender();

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    return () => {
      updatePhotoTextureRef.current = null;
      activePhotoTex?.dispose();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const lore = PROP_LORE[inspectedProp] ?? PROP_LORE.enlarger;

  const handleSelectPreset = (p: CameraPreset) => {
    soundEngine.playTapeClick();
    setCameraPreset(p);
    presetTargetRef.current = p;
    requestRenderRef.current();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#130C0D] text-[#F4EAE2]">
      {/* Isolated WebGL Canvas Mount Container */}
      <div
        ref={mountRef}
        data-testid="three-enlarger-canvas-mount"
        className="h-full w-full"
      />

      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#181012] p-6 text-center">
          <p className="font-editorial text-sm text-amber-100">
            当前设备暂不支持 WebGL 3D 放大台渲染，请使用暗房显影盘继续游玩。
          </p>
        </div>
      )}

      {/* Minimal Top-Left Spec / Lore Readout (Zero Center Occlusion, No backdrop-filter) */}
      <div className="pointer-events-none absolute left-4 top-4 max-w-xs rounded-md border border-amber-200/20 bg-[#1B1214]/90 px-3.5 py-2.5 shadow-lg">
        <div className="font-meter text-[11px] text-amber-300/85">
          3D 暗房工作台 · 点击器物检视
        </div>
        <div className="mt-0.5 font-editorial text-sm font-bold text-[#FAF2E8]">
          {lore.title}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#DDD0C4]">
          {lore.detail}
        </p>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-16 z-30 flex justify-center px-3">
        <div
          className="flex w-full max-w-[820px] flex-col items-center transition-transform duration-200"
          style={{
            transform: dockCollapsed
              ? 'translateY(calc(100% - 30px))'
              : 'translateY(0)',
          }}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto cursor-pointer rounded-t-md border border-b-0 border-amber-200/25 bg-[#1D1416]/95 px-4 py-1 text-xs font-medium text-amber-200 hover:bg-[#2A1D20] whitespace-nowrap"
          >
            {dockCollapsed ? '▴ 展开控制栏 [H]' : '▾ 收起控制栏 [H]'}
          </button>

        <div className="pointer-events-auto flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200/25 bg-[#1D1416]/95 px-4 py-3 shadow-2xl">
          {/* Exploded View Slider */}
          <div className="flex min-w-[170px] flex-1 items-center gap-2.5">
            <label
              htmlFor="explode-slider"
              className="text-xs font-medium text-amber-100 whitespace-nowrap"
            >
              光学拆解
            </label>
            <input
              id="explode-slider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={explodeFactor}
              onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
              className="w-full accent-[#C86D51] cursor-pointer"
            />
            <span className="font-meter w-9 text-right text-xs text-amber-300">
              {Math.round(explodeFactor * 100)}%
            </span>
          </div>

          {/* Lighting Presets */}
          <div className="flex items-center gap-1 rounded bg-black/40 p-1">
            {[
              { id: 'safelight' as const, label: '暗房红灯' },
              { id: 'studio' as const, label: '暖光工作台' },
              { id: 'silver' as const, label: '银盐黑白' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  soundEngine.playTapeClick();
                  setLightingMode(m.id);
                }}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                  lightingMode === m.id
                    ? 'bg-[#C86D51] text-white'
                    : 'text-zinc-300 hover:bg-white/10'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Camera View Presets */}
          <div className="flex items-center gap-1 rounded bg-black/40 p-1">
            {[
              { id: 'overview' as const, label: '全局' },
              { id: 'enlarger' as const, label: '放大机' },
              { id: 'camera' as const, label: '双反' },
              { id: 'tray' as const, label: '药盘' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`cursor-pointer rounded px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                  cameraPreset === p.id
                    ? 'bg-amber-200 text-stone-950 font-semibold'
                    : 'text-zinc-300 hover:bg-white/10'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onJumpToDarkroom}
            className="cursor-pointer rounded bg-[#5B7A6D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4B685C] whitespace-nowrap"
          >
            回显影盘 →
          </button>
        </div>
        </div>
      </div>
    </div>
  );
};
