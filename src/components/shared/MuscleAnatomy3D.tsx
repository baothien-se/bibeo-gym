import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCw } from 'lucide-react';
import type { MuscleRecoveryStatus } from '../../domain/recoveryEngine';
import { MUSCLE_GROUPS, MUSCLE_LABELS_VI, type MuscleGroup } from '../../domain/types';

export interface MuscleAnatomy3DProps {
  mode: 'recovery' | 'exercise';
  recovery?: Record<MuscleGroup, MuscleRecoveryStatus>;
  primaryMuscle?: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  selectedMuscle?: MuscleGroup | null;
  onSelectMuscle?: (muscle: MuscleGroup) => void;
  heightClass?: string;
  compact?: boolean;
}

type CameraPreset = 'front' | 'back' | 'iso';

/**
 * Generates paired anatomical striated muscle fiber diffuse-shading & bump textures
 * with tendon-end darkening and crisp longitudinal muscle fiber bundles.
 */
function createMuscleFiberTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} | null {
  try {
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bCtx = bumpCanvas.getContext('2d');

    if (!dCtx || !bCtx) return null;

    // Base neutral grey-white so material.color tints cleanly
    dCtx.fillStyle = '#d8dee9';
    dCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Striated longitudinal muscle fiber bundles
    for (let x = 0; x < size; x += 3) {
      const wave = Math.sin(x * 0.22) * 0.5 + Math.sin(x * 0.71) * 0.5;
      const lum = Math.round(188 + wave * 38);
      dCtx.strokeStyle = `rgb(${lum},${lum},${lum})`;
      dCtx.lineWidth = 2;
      dCtx.beginPath();
      dCtx.moveTo(x, 0);
      for (let y = 0; y <= size; y += 32) {
        const dx = Math.sin((y / size) * Math.PI * 2 + x * 0.04) * 3;
        dCtx.lineTo(x + dx, y);
      }
      dCtx.stroke();

      const bLum = Math.round(128 + wave * 68);
      bCtx.strokeStyle = `rgb(${bLum},${bLum},${bLum})`;
      bCtx.lineWidth = 2;
      bCtx.beginPath();
      bCtx.moveTo(x, 0);
      for (let y = 0; y <= size; y += 32) {
        const dx = Math.sin((y / size) * Math.PI * 2 + x * 0.04) * 3;
        bCtx.lineTo(x + dx, y);
      }
      bCtx.stroke();
    }

    // Subtle tendon/fascia fade at top and bottom poles
    const grad = dCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, 'rgba(30, 41, 59, 0.55)');
    grad.addColorStop(0.16, 'rgba(255, 255, 255, 0.06)');
    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(0.84, 'rgba(255, 255, 255, 0.06)');
    grad.addColorStop(1, 'rgba(30, 41, 59, 0.55)');
    dCtx.fillStyle = grad;
    dCtx.fillRect(0, 0, size, size);

    const map = new THREE.CanvasTexture(diffCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.ClampToEdgeWrapping;
    map.repeat.set(2, 1);

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.ClampToEdgeWrapping;
    bumpMap.repeat.set(2, 1);

    return { map, bumpMap };
  } catch {
    return null;
  }
}

/**
 * Builds a smooth sculpted anatomical muscle belly geometry that tapers organically
 * into tendon attachments at both ends and optionally curves to hug the ribcage/limb.
 */
function createSculptedBellyGeometry(
  rx: number,
  ry: number,
  rz: number,
  taperTop = 0.45,
  taperBottom = 0.4,
  curveBack = 0.0
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 24, 20);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // -1..1
    const z = pos.getZ(i);

    // Organic muscle belly taper: fuller near center-upper, tapered toward tendons
    const t = (y + 1) / 2; // 0 (bottom) .. 1 (top)
    const endTaper =
      t > 0.5
        ? 1 - Math.pow((t - 0.5) * 2, 1.8) * (1 - taperTop)
        : 1 - Math.pow((0.5 - t) * 2, 1.8) * (1 - taperBottom);

    // Slight flattening on inner face (z < 0) so muscles sit flush against body
    const zFlat = z < 0 ? z * 0.55 : z;
    const sx = x * rx * endTaper;
    const sy = y * ry;
    const sz = zFlat * rz * endTaper - curveBack * (x * x) * rx;

    pos.setXYZ(i, sx, sy, sz);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a continuous sculpted athletic torso (neck -> shoulders -> V-taper waist -> pelvis)
 * so muscles sit naturally on a real human silhouette with zero floating gaps.
 */
function createAthleticTorsoGeometry(): THREE.BufferGeometry {
  const segR = 40;
  const segH = 36;
  const geo = new THREE.CylinderGeometry(1, 1, 1, segR, segH, false);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const yNorm = pos.getY(i) + 0.5; // 0 (pelvis bottom y=0.82) .. 1 (neck top y=1.60)
    const z = pos.getZ(i);
    const angle = Math.atan2(x, z); // 0 = front (+z), PI = back (-z)

    const worldY = 0.82 + yNorm * 0.78;
    let rx = 0.16;
    let rz = 0.11;

    if (yNorm < 0.18) {
      // Pelvis / Hips
      const k = yNorm / 0.18;
      rx = 0.135 + Math.sin(k * Math.PI * 0.65) * 0.045;
      rz = 0.095 + Math.sin(k * Math.PI * 0.7) * 0.025;
    } else if (yNorm < 0.45) {
      // Athletic narrow waist -> lower ribcage
      const k = (yNorm - 0.18) / 0.27;
      rx = 0.165 - Math.sin(k * Math.PI) * 0.018 + k * 0.028;
      rz = 0.105 + k * 0.018;
    } else if (yNorm < 0.8) {
      // Broad V-taper chest & upper back
      const k = (yNorm - 0.45) / 0.35;
      rx = 0.193 + Math.sin(k * Math.PI * 0.85) * 0.048;
      rz = 0.123 + Math.sin(k * Math.PI * 0.7) * 0.016;
    } else if (yNorm < 0.88) {
      // Trapezius slope into neck
      const k = (yNorm - 0.8) / 0.08;
      rx = 0.215 * (1 - k) + 0.068 * k;
      rz = 0.118 * (1 - k) + 0.068 * k;
    } else {
      // Sculpted neck
      const k = (yNorm - 0.88) / 0.12;
      rx = 0.068 - k * 0.008;
      rz = 0.068 - k * 0.006;
    }

    // Subtle spinal groove in the back & sternum cleft in front
    const backGroove = Math.exp(-Math.pow((Math.abs(angle) - Math.PI) * 4, 2)) * 0.012;
    const frontGroove = Math.exp(-Math.pow(angle * 5, 2)) * 0.007;

    const rScaleX = Math.cos(Math.atan2(z, x));
    const rScaleZ = Math.sin(Math.atan2(z, x));
    const nx = rScaleX * rx;
    const nz = rScaleZ * (rz - (z < 0 ? backGroove : frontGroove));

    pos.setXYZ(i, Number.isFinite(nx) ? nx : 0, worldY, Number.isFinite(nz) ? nz : 0);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sleek tapered limb (arm or leg) so joints, knees, forearms & shins flow cleanly.
 */
function createTaperedLimbGeometry(
  length: number,
  profile: (t: number) => [number, number]
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, length, 20, 20, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y + length / 2) / length; // 0 bottom .. 1 top
    const [rx, rz] = profile(Math.max(0, Math.min(1, t)));
    pos.setXYZ(i, x * rx, y, z * rz);
  }
  geo.computeVertexNormals();
  return geo;
}

interface MuscleBellySpec {
  muscle: MuscleGroup;
  pos: [number, number, number];
  dims: [number, number, number]; // rx, ry, rz
  rot?: [number, number, number];
  taperTop?: number;
  taperBottom?: number;
  curveBack?: number;
  mirrorX?: boolean;
}

const ANATOMICAL_MUSCLES: MuscleBellySpec[] = [
  // CHEST — Contoured fan-shaped pectoralis major slabs hugging ribcage
  { muscle: 'chest', pos: [0.105, 1.365, 0.118], dims: [0.11, 0.072, 0.044], rot: [0.06, 0.28, -0.06], taperTop: 0.72, taperBottom: 0.8, curveBack: 0.14, mirrorX: true },
  { muscle: 'chest', pos: [0.095, 1.305, 0.122], dims: [0.102, 0.048, 0.038], rot: [0.16, 0.22, 0.05], taperTop: 0.85, taperBottom: 0.65, curveBack: 0.12, mirrorX: true },

  // SHOULDERS — Sleek 3-head deltoid caps wrapping the shoulder cleanly
  { muscle: 'shoulders', pos: [0.245, 1.415, 0.038], dims: [0.056, 0.078, 0.054], rot: [0.14, 0.25, -0.32], taperTop: 0.68, taperBottom: 0.35, mirrorX: true },
  { muscle: 'shoulders', pos: [0.268, 1.395, -0.005], dims: [0.052, 0.09, 0.056], rot: [0, 0, -0.22], taperTop: 0.62, taperBottom: 0.3, mirrorX: true },
  { muscle: 'shoulders', pos: [0.238, 1.41, -0.052], dims: [0.054, 0.078, 0.052], rot: [-0.12, -0.25, -0.26], taperTop: 0.68, taperBottom: 0.35, mirrorX: true },

  // BACK — Diamond traps, wide V-taper lats & twin erector spinae
  { muscle: 'back', pos: [0.075, 1.49, -0.072], dims: [0.092, 0.082, 0.046], rot: [-0.28, -0.25, -0.44], taperTop: 0.4, taperBottom: 0.7, mirrorX: true },
  { muscle: 'back', pos: [0.088, 1.365, -0.112], dims: [0.095, 0.108, 0.045], rot: [-0.08, -0.22, -0.1], taperTop: 0.7, taperBottom: 0.62, curveBack: -0.1, mirrorX: true },
  { muscle: 'back', pos: [0.168, 1.24, -0.072], dims: [0.078, 0.175, 0.052], rot: [0.04, -0.48, 0.22], taperTop: 0.72, taperBottom: 0.32, mirrorX: true },
  { muscle: 'back', pos: [0.052, 1.07, -0.095], dims: [0.045, 0.145, 0.036], rot: [0.06, 0, 0.04], taperTop: 0.6, taperBottom: 0.55, mirrorX: true },

  // CORE — Flat sculpted 6-pack blocks + tapered external obliques
  { muscle: 'core', pos: [0.042, 1.21, 0.118], dims: [0.04, 0.038, 0.025], rot: [0.04, 0.12, 0], taperTop: 0.8, taperBottom: 0.8, mirrorX: true },
  { muscle: 'core', pos: [0.04, 1.135, 0.119], dims: [0.039, 0.038, 0.025], rot: [0, 0.12, 0], taperTop: 0.8, taperBottom: 0.8, mirrorX: true },
  { muscle: 'core', pos: [0.036, 1.055, 0.114], dims: [0.036, 0.045, 0.024], rot: [-0.06, 0.12, -0.05], taperTop: 0.8, taperBottom: 0.55, mirrorX: true },
  { muscle: 'core', pos: [0.132, 1.11, 0.062], dims: [0.042, 0.135, 0.052], rot: [0, 0.52, 0.08], taperTop: 0.62, taperBottom: 0.52, mirrorX: true },

  // BICEPS — Tapered spindle anterior upper arm
  { muscle: 'biceps', pos: [0.298, 1.21, 0.034], dims: [0.042, 0.122, 0.042], rot: [0.08, 0, -0.11], taperTop: 0.42, taperBottom: 0.36, mirrorX: true },

  // TRICEPS — Sculpted horseshoe posterior upper arm
  { muscle: 'triceps', pos: [0.308, 1.22, -0.034], dims: [0.042, 0.125, 0.044], rot: [-0.08, 0, -0.11], taperTop: 0.48, taperBottom: 0.34, mirrorX: true },
  { muscle: 'triceps', pos: [0.275, 1.245, -0.044], dims: [0.036, 0.105, 0.04], rot: [-0.1, -0.15, -0.04], taperTop: 0.52, taperBottom: 0.32, mirrorX: true },

  // GLUTES — Contoured athletic gluteus maximus & medius
  { muscle: 'glutes', pos: [0.088, 0.88, -0.088], dims: [0.098, 0.115, 0.072], rot: [-0.1, -0.18, 0.04], taperTop: 0.65, taperBottom: 0.58, mirrorX: true },
  { muscle: 'glutes', pos: [0.155, 0.935, -0.028], dims: [0.052, 0.075, 0.062], rot: [0, -0.25, 0.12], taperTop: 0.6, taperBottom: 0.55, mirrorX: true },

  // QUADS — Sweeping vastus lateralis, central rectus femoris & teardrop VMO
  { muscle: 'quads', pos: [0.148, 0.665, 0.035], dims: [0.056, 0.195, 0.064], rot: [0.03, 0.14, 0.05], taperTop: 0.52, taperBottom: 0.36, mirrorX: true },
  { muscle: 'quads', pos: [0.105, 0.675, 0.068], dims: [0.052, 0.19, 0.056], rot: [0.04, 0.04, 0.02], taperTop: 0.5, taperBottom: 0.34, mirrorX: true },
  { muscle: 'quads', pos: [0.074, 0.57, 0.058], dims: [0.042, 0.095, 0.046], rot: [0.05, -0.18, -0.08], taperTop: 0.4, taperBottom: 0.65, mirrorX: true },

  // HAMSTRINGS — Twin tapered posterior thigh bellies
  { muscle: 'hamstrings', pos: [0.132, 0.665, -0.062], dims: [0.052, 0.185, 0.054], rot: [-0.04, -0.1, 0.04], taperTop: 0.55, taperBottom: 0.34, mirrorX: true },
  { muscle: 'hamstrings', pos: [0.088, 0.67, -0.066], dims: [0.048, 0.18, 0.052], rot: [-0.04, 0.1, 0.02], taperTop: 0.55, taperBottom: 0.34, mirrorX: true },

  // CALVES — Sharp diamond medial & lateral gastrocnemius heads
  { muscle: 'calves', pos: [0.092, 0.31, -0.042], dims: [0.036, 0.115, 0.042], rot: [-0.06, 0.18, 0.03], taperTop: 0.52, taperBottom: 0.24, mirrorX: true },
  { muscle: 'calves', pos: [0.13, 0.322, -0.038], dims: [0.034, 0.11, 0.04], rot: [-0.06, -0.18, -0.03], taperTop: 0.52, taperBottom: 0.24, mirrorX: true },
];

function getMuscleVisualColors(
  muscle: MuscleGroup,
  mode: 'recovery' | 'exercise',
  recovery?: Record<MuscleGroup, MuscleRecoveryStatus>,
  primaryMuscle?: MuscleGroup,
  secondaryMuscles: MuscleGroup[] = [],
  selectedMuscle?: MuscleGroup | null,
  hoveredMuscle?: MuscleGroup | null
): { color: number; emissive: number; emissiveIntensity: number; opacity: number } {
  const isSelected = selectedMuscle === muscle;
  const isHovered = hoveredMuscle === muscle;

  if (mode === 'exercise') {
    if (muscle === primaryMuscle) {
      return {
        color: 0xe11d48,
        emissive: 0xff2a5f,
        emissiveIntensity: isSelected || isHovered ? 0.58 : 0.34,
        opacity: 1,
      };
    }
    if (secondaryMuscles.includes(muscle)) {
      return {
        color: 0x06b6d4,
        emissive: 0x00e5ff,
        emissiveIntensity: isSelected || isHovered ? 0.48 : 0.26,
        opacity: 0.96,
      };
    }
    return {
      color: 0x2a3548,
      emissive: 0x0b1220,
      emissiveIntensity: isHovered ? 0.2 : 0.04,
      opacity: 0.94,
    };
  }

  // Recovery heatmap mode — rich biological shading so fibers & contours stay sharp
  const info = recovery?.[muscle];
  const status = info?.status ?? 'ready';
  if (status === 'fatigued') {
    return {
      color: 0xdc2626,
      emissive: 0xff1e42,
      emissiveIntensity: isSelected ? 0.55 : isHovered ? 0.38 : 0.22,
      opacity: 1,
    };
  }
  if (status === 'recovering') {
    return {
      color: 0xd97706,
      emissive: 0xf59e0b,
      emissiveIntensity: isSelected ? 0.48 : isHovered ? 0.34 : 0.18,
      opacity: 1,
    };
  }
  return {
    color: 0x0d9488,
    emissive: 0x00f0ff,
    emissiveIntensity: isSelected ? 0.42 : isHovered ? 0.26 : 0.08,
    opacity: 1,
  };
}

export function MuscleAnatomy3D({
  mode,
  recovery,
  primaryMuscle,
  secondaryMuscles = [],
  selectedMuscle = null,
  onSelectMuscle,
  heightClass = 'h-[360px] sm:h-[430px]',
  compact = false,
}: MuscleAnatomy3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroup | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPreset>('iso');

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const muscleMaterialsRef = useRef<Record<MuscleGroup, THREE.MeshPhysicalMaterial>>(
    {} as Record<MuscleGroup, THREE.MeshPhysicalMaterial>
  );
  const onSelectRef = useRef(onSelectMuscle);
  onSelectRef.current = onSelectMuscle;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = Math.max(220, container.clientWidth || 320);
    const height = Math.max(240, container.clientHeight || 380);
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(1.15, 1.12, 3.15);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 1.85;
    controls.maxDistance = 4.6;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.82;
    controls.target.set(0, 0.93, 0);
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.05;
    controlsRef.current = controls;

    // Dramatic 3-Point Anatomical Studio Lighting (creates deep sculpted muscle shadows)
    scene.add(new THREE.AmbientLight(0xcbd5e1, 0.42));

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.85);
    keyLight.position.set(2.5, 4.2, 3.0);
    scene.add(keyLight);

    const rimCyan = new THREE.DirectionalLight(0x00f0ff, 1.35);
    rimCyan.position.set(-3.0, 2.2, -2.4);
    scene.add(rimCyan);

    const rimWarm = new THREE.DirectionalLight(0xa855f7, 0.85);
    rimWarm.position.set(2.6, 1.0, -2.8);
    scene.add(rimWarm);

    // Holographic Pedestal Rings
    const ringGeo1 = new THREE.RingGeometry(0.42, 0.455, 64);
    const ringMat1 = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.6,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 0.01;
    scene.add(ring1);

    const ringGeo2 = new THREE.RingGeometry(0.58, 0.595, 64);
    const ringMat2 = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 0.005;
    scene.add(ring2);

    const scanGeo = new THREE.TorusGeometry(0.41, 0.004, 8, 64);
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.28,
    });
    const scanRing = new THREE.Mesh(scanGeo, scanMat);
    scanRing.rotation.x = Math.PI / 2;
    scene.add(scanRing);

    const bodyGroup = new THREE.Group();
    scene.add(bodyGroup);

    const geometriesToDispose: THREE.BufferGeometry[] = [ringGeo1, ringGeo2, scanGeo];

    // Sleek dark metallic tendon/skeleton core body
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1a2334,
      roughness: 0.46,
      metalness: 0.35,
    });

    // 1. Continuous sculpted torso
    const torsoGeo = createAthleticTorsoGeometry();
    geometriesToDispose.push(torsoGeo);
    bodyGroup.add(new THREE.Mesh(torsoGeo, coreMat));

    // 2. Sculpted Head + Jaw + Cranium
    const headGeo = createSculptedBellyGeometry(0.098, 0.125, 0.112, 0.82, 0.62, 0);
    geometriesToDispose.push(headGeo);
    const head = new THREE.Mesh(headGeo, coreMat);
    head.position.set(0, 1.72, 0.008);
    bodyGroup.add(head);

    const jawGeo = createSculptedBellyGeometry(0.068, 0.062, 0.078, 0.9, 0.45, 0);
    geometriesToDispose.push(jawGeo);
    const jaw = new THREE.Mesh(jawGeo, coreMat);
    jaw.position.set(0, 1.64, 0.032);
    bodyGroup.add(jaw);

    // 3. Continuous sculpted Arms & Legs
    const upperArmGeo = createTaperedLimbGeometry(0.32, (t) => [
      0.044 + Math.sin(t * Math.PI) * 0.014,
      0.046 + Math.sin(t * Math.PI) * 0.015,
    ]);
    const forearmGeo = createTaperedLimbGeometry(0.29, (t) => [
      0.026 + t * 0.022 + Math.sin(t * Math.PI) * 0.008,
      0.028 + t * 0.022 + Math.sin(t * Math.PI) * 0.008,
    ]);
    const thighGeo = createTaperedLimbGeometry(0.42, (t) => [
      0.056 + t * 0.036 + Math.sin(t * Math.PI) * 0.012,
      0.06 + t * 0.034 + Math.sin(t * Math.PI) * 0.012,
    ]);
    const shinGeo = createTaperedLimbGeometry(0.4, (t) => [
      0.033 + Math.sin(t * Math.PI * 0.85) * 0.02 + t * 0.015,
      0.035 + Math.sin(t * Math.PI * 0.85) * 0.024 + t * 0.016,
    ]);
    const handGeo = createSculptedBellyGeometry(0.032, 0.068, 0.042, 0.7, 0.55);
    const footGeo = createSculptedBellyGeometry(0.046, 0.032, 0.112, 0.65, 0.65);

    geometriesToDispose.push(upperArmGeo, forearmGeo, thighGeo, shinGeo, handGeo, footGeo);

    for (const s of [1, -1]) {
      const ua = new THREE.Mesh(upperArmGeo, coreMat);
      ua.position.set(s * 0.295, 1.22, 0);
      ua.rotation.set(0, 0, s * -0.11);
      bodyGroup.add(ua);

      const fa = new THREE.Mesh(forearmGeo, coreMat);
      fa.position.set(s * 0.335, 0.94, 0.02);
      fa.rotation.set(0.12, 0, s * -0.14);
      bodyGroup.add(fa);

      const hand = new THREE.Mesh(handGeo, coreMat);
      hand.position.set(s * 0.365, 0.76, 0.042);
      hand.rotation.set(0.1, 0, s * -0.08);
      bodyGroup.add(hand);

      const thigh = new THREE.Mesh(thighGeo, coreMat);
      thigh.position.set(s * 0.112, 0.67, 0);
      thigh.rotation.set(0, 0, s * 0.035);
      bodyGroup.add(thigh);

      const shin = new THREE.Mesh(shinGeo, coreMat);
      shin.position.set(s * 0.11, 0.255, -0.004);
      bodyGroup.add(shin);

      const foot = new THREE.Mesh(footGeo, coreMat);
      foot.position.set(s * 0.112, 0.038, 0.055);
      bodyGroup.add(foot);
    }

    // 4. Striated Muscle Fiber Materials & Sculpted Flush Muscle Bellies
    const textures = createMuscleFiberTextures();
    const clickableMeshes: THREE.Mesh[] = [];

    for (const m of MUSCLE_GROUPS) {
      muscleMaterialsRef.current[m] = new THREE.MeshPhysicalMaterial({
        color: 0x0d9488,
        emissive: 0x00f0ff,
        emissiveIntensity: 0.08,
        roughness: 0.36,
        metalness: 0.08,
        clearcoat: 0.42,
        clearcoatRoughness: 0.28,
        map: textures?.map ?? undefined,
        bumpMap: textures?.bumpMap ?? undefined,
        bumpScale: 0.022,
        transparent: true,
        opacity: 1,
      });
    }

    for (const part of ANATOMICAL_MUSCLES) {
      const geo = createSculptedBellyGeometry(
        part.dims[0],
        part.dims[1],
        part.dims[2],
        part.taperTop ?? 0.45,
        part.taperBottom ?? 0.4,
        part.curveBack ?? 0
      );
      geometriesToDispose.push(geo);

      const mat = muscleMaterialsRef.current[part.muscle];
      const sides = part.mirrorX ? [1, -1] : [1];
      for (const s of sides) {
        const rot = part.rot ?? [0, 0, 0];
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(part.pos[0] * s, part.pos[1], part.pos[2]);
        mesh.rotation.set(rot[0], rot[1] * s, rot[2] * s);
        mesh.userData.muscle = part.muscle;
        bodyGroup.add(mesh);
        clickableMeshes.push(mesh);
      }
    }

    // Raycasting
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const getHitMuscle = (clientX: number, clientY: number): MuscleGroup | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        return (hits[0].object.userData.muscle as MuscleGroup) ?? null;
      }
      return null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6) {
        const hit = getHitMuscle(e.clientX, e.clientY);
        if (hit) onSelectRef.current?.(hit);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const hit = getHitMuscle(e.clientX, e.clientY);
      setHoveredMuscle(hit);
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const ro = new ResizeObserver(() => {
      const w = Math.max(200, container.clientWidth || 320);
      const h = Math.max(220, container.clientHeight || 380);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      scanRing.position.y = 0.06 + ((t * 0.42) % 1.72);
      scanMat.opacity = 0.14 + Math.sin(t * 2.8) * 0.09;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      controls.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      textures?.map.dispose();
      textures?.bumpMap.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    for (const m of MUSCLE_GROUPS) {
      const mat = muscleMaterialsRef.current[m];
      if (!mat) continue;
      const style = getMuscleVisualColors(
        m,
        mode,
        recovery,
        primaryMuscle,
        secondaryMuscles,
        selectedMuscle,
        hoveredMuscle
      );
      mat.color.setHex(style.color);
      mat.emissive.setHex(style.emissive);
      mat.emissiveIntensity = style.emissiveIntensity;
      mat.opacity = style.opacity;
    }
  }, [mode, recovery, primaryMuscle, secondaryMuscles, selectedMuscle, hoveredMuscle]);

  const jumpCamera = (preset: CameraPreset) => {
    setActivePreset(preset);
    setAutoRotate(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    if (preset === 'front') cam.position.set(0, 1.05, 3.25);
    else if (preset === 'back') cam.position.set(0, 1.05, -3.25);
    else cam.position.set(1.15, 1.12, 3.15);
    ctrl.target.set(0, 0.93, 0);
    ctrl.update();
  };

  const activeLabelMuscle = hoveredMuscle ?? selectedMuscle ?? primaryMuscle ?? null;

  if (webglFailed) {
    return (
      <div className="rounded-2xl border border-cyan-500/25 bg-[#080E1B] p-4 text-center">
        <div className="text-xs font-bold tracking-wider text-cyan-400 uppercase">
          [BẢN ĐỒ GIẢI PHẪU CƠ BẮP]
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {MUSCLE_GROUPS.map((m) => {
            const isPrim = mode === 'exercise' && m === primaryMuscle;
            const isSec = mode === 'exercise' && secondaryMuscles.includes(m);
            const r = recovery?.[m];
            return (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMuscle?.(m)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold cursor-pointer ${
                  isPrim
                    ? 'border-rose-500 bg-rose-500/20 text-rose-300'
                    : isSec
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                      : r?.status === 'fatigued'
                        ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                        : r?.status === 'recovering'
                          ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                          : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                }`}
              >
                {MUSCLE_LABELS_VI[m]} {r ? `(${r.readiness}%)` : ''}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-b from-[#070D19] via-[#0A1324] to-[#050912]">
      <div className="pointer-events-none absolute top-2.5 left-3 z-10 flex items-center gap-2">
        <span className="font-display rounded border border-cyan-400/40 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
          3D BIO-SCAN
        </span>
        {activeLabelMuscle && (
          <span className="rounded bg-slate-950/80 px-2 py-0.5 text-xs font-bold text-white backdrop-blur">
            {MUSCLE_LABELS_VI[activeLabelMuscle]}
            {mode === 'recovery' && recovery?.[activeLabelMuscle]
              ? ` • ${recovery[activeLabelMuscle].readiness}%`
              : mode === 'exercise' && activeLabelMuscle === primaryMuscle
                ? ' • CƠ CHÍNH'
                : mode === 'exercise' && secondaryMuscles.includes(activeLabelMuscle)
                  ? ' • CƠ PHỤ'
                  : ''}
          </span>
        )}
      </div>

      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1">
        {(
          [
            { id: 'front', label: 'Trước' },
            { id: 'back', label: 'Sau' },
            { id: 'iso', label: '3/4' },
          ] as const
        ).map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => jumpCamera(btn.id)}
            className={`rounded-lg border px-2 py-1 text-[10px] font-bold transition cursor-pointer ${
              activePreset === btn.id && !autoRotate
                ? 'border-cyan-400 bg-cyan-500/25 text-cyan-200'
                : 'border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-cyan-500/50'
            }`}
          >
            {btn.label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          aria-label="Tự xoay 360 độ"
          title="Bật/tắt tự xoay 360°"
          className={`flex h-6 w-6 items-center justify-center rounded-lg border transition cursor-pointer ${
            autoRotate
              ? 'border-cyan-400 bg-cyan-500/25 text-cyan-300'
              : 'border-slate-700/80 bg-slate-900/75 text-slate-400'
          }`}
        >
          <RotateCw className={`h-3.5 w-3.5 ${autoRotate ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div
        ref={containerRef}
        className={`w-full touch-none select-none ${heightClass}`}
        aria-label="Mô hình giải phẫu cơ bắp 3D tương tác xoay 360 độ"
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cyan-500/15 bg-slate-950/75 px-3 py-2 text-[11px] font-semibold text-slate-300">
        {mode === 'recovery' ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
              Sẵn sàng (≥80%)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#F59E0B]" />
              Đang hồi
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#F43F5E]" />
              Đang mỏi
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_#FF3B5C]" />
              Cơ chính: {primaryMuscle ? MUSCLE_LABELS_VI[primaryMuscle] : '—'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#00E5FF]" />
              Cơ phụ:{' '}
              {secondaryMuscles.length > 0
                ? secondaryMuscles.map((m) => MUSCLE_LABELS_VI[m]).join(', ')
                : 'Không có'}
            </span>
          </div>
        )}
        {!compact && (
          <span className="text-[10px] text-slate-400">Kéo để xoay 360° • Chạm múi cơ để soi</span>
        )}
      </div>
    </div>
  );
}
