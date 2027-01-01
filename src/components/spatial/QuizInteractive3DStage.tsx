import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { useSpatialMode } from '../../contexts/SpatialModeContext';
import { playOrbPickup, unlockGameAudio } from '../../utils/gameSoundEngine';

export interface QpucStageContestant {
  id: string;
  name: string;
  score: number;
  isPlayer: boolean;
  eliminated?: boolean;
  jacketColor: number;
  skinColor: number;
}

export interface QuizInteractive3DStageProps {
  /** Identifiant unique de la question/manche courante pour réinitialiser l'état visuel */
  questionKey: string;
  /** Candidats affichés derrière les bancs/pupitres du plateau (Demi-finale = 4, Finale = 2) */
  contestants?: QpucStageContestant[];
  /** Options QCM (A/B/C/D) associées visuellement si sélection directe */
  options?: string[];
  /** Index de l'option sélectionnée par l'apprenant */
  selectedIndex?: number | null;
  /** Index de la bonne réponse (uniquement transmis après soumission/validation) */
  correctIndex?: number | null;
  /** État d'évaluation post-soumission */
  evaluationState?: 'idle' | 'correct' | 'incorrect';
  /** Mode question ouverte / saisie manuelle */
  inputMode?: 'qcm' | 'manual';
  /** Désactive le clic 3D sur les pupitres */
  disabled?: boolean;
  /** Libellé compact de manche/stade */
  domainLabel?: string;
  /** Callback quand l'apprenant clique sur un pupitre/option */
  onSelectOption?: (idx: number) => void;
  /** Hauteur Tailwind optionnelle */
  heightClass?: string;
  /** Étape du tournoi affichée sur le décor du plateau */
  tournamentStage?: 'demi_finale' | 'finale';
}

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

/**
 * Generates a crisp, opaque LED nameplate texture (eliminates Android WebGL alpha black-square artifacts).
 */
function createDeskScreenTexture(
  name: string,
  score: number,
  isPlayer: boolean,
  maxAnisotropy: number,
  tone: 'neutral' | 'correct' | 'incorrect' | 'active'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Opaque deep broadcast background so WebGL alpha blending can never produce black squares
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 256);
    if (tone === 'correct') {
      bgGrad.addColorStop(0, '#065F46');
      bgGrad.addColorStop(1, '#022C22');
    } else if (tone === 'incorrect') {
      bgGrad.addColorStop(0, '#881337');
      bgGrad.addColorStop(1, '#4C0519');
    } else if (isPlayer || tone === 'active') {
      bgGrad.addColorStop(0, '#0C4A6E');
      bgGrad.addColorStop(1, '#082F49');
    } else {
      bgGrad.addColorStop(0, '#1E293B');
      bgGrad.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 256);

    // Bright inner LED frame
    const frameColor =
      tone === 'correct'
        ? '#34D399'
        : tone === 'incorrect'
        ? '#FB7185'
        : isPlayer
        ? '#FBBF24'
        : '#38BDF8';
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = isPlayer ? 14 : 9;
    ctx.strokeRect(10, 10, 492, 236);

    // Top player tag strip
    if (isPlayer) {
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(140, 22, 232, 42);
      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 26px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VOUS · CANDIDAT', 256, 44);
    } else {
      ctx.fillStyle = '#38BDF8';
      ctx.font = 'bold 22px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FINALISTE', 256, 44);
    }

    // Score readout (giant LED numbers)
    ctx.fillStyle = isPlayer ? '#FEF08A' : '#F8FAFC';
    ctx.font = 'bold 88px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${score}`, 256, 128);

    // Nameplate footer
    ctx.fillStyle = '#0B121E';
    ctx.fillRect(24, 184, 464, 52);
    ctx.fillStyle = isPlayer ? '#FBBF24' : '#E2E8F0';
    ctx.font = 'bold 30px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cleanName = name.length > 16 ? `${name.slice(0, 15)}…` : name;
    ctx.fillText(cleanName.toUpperCase(), 256, 211);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates the glowing curved TV studio banner behind the podiums.
 */
function createStudioBannerTexture(label: string, isFinale: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#071020');
    grad.addColorStop(0.5, isFinale ? '#78350F' : '#0C4A6E');
    grad.addColorStop(1, '#071020');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 192);

    ctx.strokeStyle = isFinale ? '#FBBF24' : '#38BDF8';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 1000, 168);

    ctx.fillStyle = isFinale ? '#FDE68A' : '#BAE6FD';
    ctx.font = 'bold 40px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase(), 512, 78);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '600 24px "IBM Plex Mono", monospace';
    ctx.fillText(
      isFinale ? 'DUEL FINAL · FACE-À-FACE SUR LE PLATEAU' : 'PLATEAU 3D · 4 CANDIDATS EN DEMI-FINALE',
      512,
      132
    );
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

const DEFAULT_SEMI_CONTESTANTS: QpucStageContestant[] = [
  { id: 'r1', name: 'Amina K.', score: 4, isPlayer: false, jacketColor: 0x334155, skinColor: 0x8d5524 },
  { id: 'you', name: 'Vous', score: 0, isPlayer: true, jacketColor: 0x0f4c81, skinColor: 0xa1623b },
  { id: 'r2', name: 'Jérémie M.', score: 3, isPlayer: false, jacketColor: 0x475569, skinColor: 0x6b3e26 },
  { id: 'r3', name: 'Célestine N.', score: 3, isPlayer: false, jacketColor: 0x1e293b, skinColor: 0xc68642 },
];

export const QuizInteractive3DStage: React.FC<QuizInteractive3DStageProps> = ({
  questionKey,
  contestants,
  evaluationState = 'idle',
  disabled = false,
  domainLabel,
  heightClass = 'h-48 sm:h-56',
  tournamentStage = 'demi_finale',
}) => {
  const { darkTheme, reducedMotion } = useSpatialMode();
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const activeContestants =
    contestants && contestants.length >= 2
      ? contestants
      : tournamentStage === 'finale'
      ? DEFAULT_SEMI_CONTESTANTS.slice(0, 2)
      : DEFAULT_SEMI_CONTESTANTS;

  const isFinale = tournamentStage === 'finale' || activeContestants.length === 2;
  const evalStateRef = useRef(evaluationState);
  evalStateRef.current = evaluationState;
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;
  const contestantsRef = useRef(activeContestants);
  contestantsRef.current = activeContestants;
  const updateScreensRef = useRef<(() => void) | null>(null);

  // Score key ensures screen textures refresh only when actual scores/names/evalState change
  const screenSignature = activeContestants
    .map((c) => `${c.id}:${c.name}:${c.score}:${c.isPlayer ? 1 : 0}`)
    .join('|');

  useEffect(() => {
    if (reducedMotion || webglUnavailable) return;
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(260, container.clientWidth);
    const height = Math.max(170, container.clientHeight);
    const isSoft = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoft,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const dpr = isSoft ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const bgHex = 0x071020;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const camZ = isFinale ? 5.6 : 6.9;
    camera.position.set(0, 2.35, camZ);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoft;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI / 5;
    controls.maxPolarAngle = Math.PI / 2.25;
    controls.minAzimuthAngle = -Math.PI / 4;
    controls.maxAzimuthAngle = Math.PI / 4;
    controls.target.set(0, 0.95, -0.2);
    controls.update();
    controlsRef.current = controls;

    // Warm/cool TV studio 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 1.65);
    keyLight.position.set(3.2, 7.2, 5.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(isFinale ? 0xfbbf24 : 0x38bdf8, 1.05);
    rimLight.position.set(-4.5, 4.0, -4.0);
    scene.add(rimLight);

    const segments = isSoft ? 20 : 36;
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

    // Elevated circular TV stage floor
    const floorGeo = new THREE.CylinderGeometry(4.9, 5.2, 0.18, segments * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0f1a2d,
      roughness: 0.42,
      metalness: 0.35,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.09;
    scene.add(floor);
    geometries.push(floorGeo);
    materials.push(floorMat);

    // Glowing floor perimeter ring
    const ringGeo = new THREE.TorusGeometry(4.78, 0.045, 10, segments * 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: isFinale ? 0xfbbf24 : 0x38bdf8,
      emissive: isFinale ? 0xfbbf24 : 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.6,
    });
    const stageRing = new THREE.Mesh(ringGeo, ringMat);
    stageRing.rotation.x = Math.PI / 2;
    stageRing.position.y = 0.015;
    scene.add(stageRing);
    geometries.push(ringGeo);
    materials.push(ringMat);

    // Secondary inner ring around the desks
    const innerRingGeo = new THREE.TorusGeometry(3.25, 0.025, 8, segments * 2);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.5,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.018;
    scene.add(innerRing);
    geometries.push(innerRingGeo);
    materials.push(innerRingMat);

    // Curved TV Studio backdrop wall + vertical light ribs
    const backdropGeo = new THREE.CylinderGeometry(5.3, 5.3, 3.6, segments, 1, true, Math.PI * 0.65, Math.PI * 0.7);
    const backdropMat = new THREE.MeshStandardMaterial({
      color: 0x0b1629,
      roughness: 0.75,
      metalness: 0.2,
      side: THREE.BackSide,
    });
    const backdrop = new THREE.Mesh(backdropGeo, backdropMat);
    backdrop.position.set(0, 1.7, 0);
    scene.add(backdrop);
    geometries.push(backdropGeo);
    materials.push(backdropMat);

    const pillarGeo = new THREE.BoxGeometry(0.11, 3.1, 0.14);
    const pillarMat = new THREE.MeshStandardMaterial({
      color: isFinale ? 0xf59e0b : 0x0284c7,
      emissive: isFinale ? 0xf59e0b : 0x38bdf8,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.55,
    });
    geometries.push(pillarGeo);
    materials.push(pillarMat);

    const ribCount = 7;
    for (let i = 0; i < ribCount; i++) {
      const rib = new THREE.Mesh(pillarGeo, pillarMat);
      // Position ribs neatly behind the desks in a semicircle
      const angle = -0.95 + (i / (ribCount - 1)) * 1.9;
      rib.position.set(Math.sin(angle) * 4.5, 1.55, -Math.cos(angle) * 2.5 - 0.6);
      rib.rotation.y = -angle;
      scene.add(rib);
    }

    // Overhead glowing TV studio banner behind the contestants
    const bannerTex = createStudioBannerTexture(
      isFinale ? 'FINALE · QUESTIONS POUR UN CHAMPION' : 'DEMI-FINALE · QUESTIONS POUR UN CHAMPION',
      isFinale,
      maxAniso
    );
    textures.push(bannerTex);
    const bannerGeo = new THREE.PlaneGeometry(5.2, 0.96);
    const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, toneMapped: false });
    const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
    bannerMesh.position.set(0, 2.75, -2.55);
    scene.add(bannerMesh);
    geometries.push(bannerGeo);
    materials.push(bannerMat);

    // Contestants & illuminated curved podiums (player stands behind their highlighted desk!)
    interface PodiumNode {
      isPlayer: boolean;
      avatarGroup: THREE.Group;
      baseY: number;
      buzzerMat: THREE.MeshStandardMaterial;
      trimMat: THREE.MeshStandardMaterial;
      screenMat: THREE.MeshBasicMaterial;
      screenTex: THREE.CanvasTexture;
    }
    const podiumNodes: PodiumNode[] = [];
    const sceneContestants = contestantsRef.current;
    const count = sceneContestants.length;
    const spread = isFinale ? 2.6 : 5.1;

    sceneContestants.forEach((cand, idx) => {
      const t = count === 1 ? 0 : idx / (count - 1) - 0.5;
      const x = t * spread;
      // Gentle studio semicircle arc facing the viewer
      const z = Math.abs(t) * (isFinale ? 0.25 : 0.65);
      const yaw = -t * (isFinale ? 0.22 : 0.32);

      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = yaw;

      // 1. Podium plinth base (grounded at y = 0)
      const baseGeo = new THREE.CylinderGeometry(0.62, 0.68, 0.14, segments);
      const baseMat = new THREE.MeshStandardMaterial({
        color: cand.isPlayer ? 0x1e3a5f : 0x1e293b,
        roughness: 0.4,
        metalness: 0.45,
      });
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = 0.07;
      group.add(baseMesh);
      geometries.push(baseGeo);
      materials.push(baseMat);

      // 2. Main podium desk body (illuminated game-show pupitre)
      const bodyGeo = new THREE.BoxGeometry(1.06, 1.0, 0.62);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: cand.isPlayer ? 0x0f2f52 : 0x182538,
        roughness: 0.38,
        metalness: 0.35,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.position.y = 0.64;
      group.add(bodyMesh);
      geometries.push(bodyGeo);
      materials.push(bodyMat);

      // 3. Top lectern countertop
      const topGeo = new THREE.BoxGeometry(1.16, 0.09, 0.72);
      const topMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.3,
        metalness: 0.35,
      });
      const topMesh = new THREE.Mesh(topGeo, topMat);
      topMesh.position.y = 1.16;
      group.add(topMesh);
      geometries.push(topGeo);
      materials.push(topMat);

      // 4. Glowing LED trim bar around the top of the desk
      const trimColor =
        cand.isPlayer && evaluationState === 'correct'
          ? 0x10b981
          : cand.isPlayer && evaluationState === 'incorrect'
          ? 0xf43f5e
          : cand.isPlayer
          ? 0xfbbf24
          : 0x38bdf8;
      const trimGeo = new THREE.BoxGeometry(1.18, 0.045, 0.74);
      const trimMat = new THREE.MeshStandardMaterial({
        color: trimColor,
        emissive: trimColor,
        emissiveIntensity: cand.isPlayer ? 0.9 : 0.45,
        roughness: 0.2,
        metalness: 0.6,
      });
      const trimMesh = new THREE.Mesh(trimGeo, trimMat);
      trimMesh.position.y = 1.12;
      group.add(trimMesh);
      geometries.push(trimGeo);
      materials.push(trimMat);

      // 5. Crisp opaque LED front screen (name + live score — ZERO black square alpha bug!)
      const tone: 'neutral' | 'correct' | 'incorrect' | 'active' = cand.isPlayer
        ? evaluationState === 'correct'
          ? 'correct'
          : evaluationState === 'incorrect'
          ? 'incorrect'
          : 'active'
        : 'neutral';
      const screenTex = createDeskScreenTexture(cand.name, cand.score, cand.isPlayer, maxAniso, tone);
      textures.push(screenTex);
      const screenGeo = new THREE.PlaneGeometry(0.92, 0.48);
      const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false });
      const screenMesh = new THREE.Mesh(screenGeo, screenMat);
      screenMesh.position.set(0, 0.66, 0.315);
      group.add(screenMesh);
      geometries.push(screenGeo);
      materials.push(screenMat);

      // 6. Glowing buzzer dome on top of the podium
      const buzzerGeo = new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
      const buzzerMat = new THREE.MeshStandardMaterial({
        color: cand.isPlayer ? 0xfbbf24 : 0xe11d48,
        emissive: cand.isPlayer ? 0xf59e0b : 0xbe123c,
        emissiveIntensity: cand.isPlayer ? 0.85 : 0.4,
        roughness: 0.22,
        metalness: 0.2,
      });
      const buzzerMesh = new THREE.Mesh(buzzerGeo, buzzerMat);
      buzzerMesh.position.set(0, 1.2, 0.14);
      group.add(buzzerMesh);
      geometries.push(buzzerGeo);
      materials.push(buzzerMat);

      // 7. Composite contestant figure standing BEHIND the podium desk!
      const avatarGroup = new THREE.Group();
      avatarGroup.position.set(0, 0, -0.58);

      // Legs/lower stand (hidden mostly by desk, ensures grounded silhouette)
      const torsoGeo = new THREE.CylinderGeometry(0.24, 0.3, 0.92, 14);
      const torsoMat = new THREE.MeshStandardMaterial({
        color: cand.jacketColor,
        roughness: 0.72,
        metalness: 0.1,
      });
      const torso = new THREE.Mesh(torsoGeo, torsoMat);
      torso.position.y = 1.05;
      avatarGroup.add(torso);
      geometries.push(torsoGeo);
      materials.push(torsoMat);

      // Shoulders
      const shoulderGeo = new THREE.CapsuleGeometry(0.13, 0.38, 6, 10);
      const shoulders = new THREE.Mesh(shoulderGeo, torsoMat);
      shoulders.rotation.z = Math.PI / 2;
      shoulders.position.y = 1.44;
      avatarGroup.add(shoulders);
      geometries.push(shoulderGeo);

      // Shirt collar accent
      const collarGeo = new THREE.ConeGeometry(0.14, 0.22, 12);
      const collarMat = new THREE.MeshStandardMaterial({
        color: cand.isPlayer ? 0xfef08a : 0xf1f5f9,
        roughness: 0.65,
        metalness: 0.05,
      });
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.rotation.x = Math.PI;
      collar.position.set(0, 1.48, 0.1);
      avatarGroup.add(collar);
      geometries.push(collarGeo);
      materials.push(collarMat);

      // Neck
      const neckGeo = new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10);
      const skinMat = new THREE.MeshStandardMaterial({
        color: cand.skinColor,
        roughness: 0.68,
        metalness: 0.02,
      });
      const neck = new THREE.Mesh(neckGeo, skinMat);
      neck.position.y = 1.56;
      avatarGroup.add(neck);
      geometries.push(neckGeo);
      materials.push(skinMat);

      // Head
      const headGeo = new THREE.SphereGeometry(0.2, 18, 16);
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 1.78;
      head.scale.set(0.95, 1.08, 0.96);
      avatarGroup.add(head);
      geometries.push(headGeo);

      // Hair crown
      const hairGeo = new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
      const hairMat = new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.85,
        metalness: 0.04,
      });
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.set(0, 1.81, -0.02);
      avatarGroup.add(hair);
      geometries.push(hairGeo);
      materials.push(hairMat);

      // Golden crown/halo ring above the player so they immediately stand out in the lineup!
      if (cand.isPlayer) {
        const markerGeo = new THREE.TorusGeometry(0.26, 0.022, 8, 24);
        const markerMat = new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.7,
        });
        const marker = new THREE.Mesh(markerGeo, markerMat);
        marker.rotation.x = Math.PI / 2;
        marker.position.y = 2.15;
        avatarGroup.add(marker);
        geometries.push(markerGeo);
        materials.push(markerMat);
      }

      group.add(avatarGroup);
      scene.add(group);
      podiumNodes.push({
        isPlayer: cand.isPlayer,
        avatarGroup,
        baseY: 0,
        buzzerMat,
        trimMat,
        screenMat,
        screenTex,
      });
    });

    // Lightweight in-place updater for scores & answer evaluation without recreating the WebGL context
    updateScreensRef.current = () => {
      const latestContestants = contestantsRef.current;
      const evalNow = evalStateRef.current;
      for (let i = 0; i < podiumNodes.length; i++) {
        const node = podiumNodes[i];
        const cand = latestContestants[i];
        if (!cand) continue;
        const nextTone: 'neutral' | 'correct' | 'incorrect' | 'active' = cand.isPlayer
          ? evalNow === 'correct'
            ? 'correct'
            : evalNow === 'incorrect'
            ? 'incorrect'
            : 'active'
          : 'neutral';
        const nextTex = createDeskScreenTexture(cand.name, cand.score, cand.isPlayer, maxAniso, nextTone);
        const oldTex = node.screenTex;
        node.screenTex = nextTex;
        node.screenMat.map = nextTex;
        node.screenMat.needsUpdate = true;
        oldTex.dispose();

        const nextTrimColor =
          cand.isPlayer && evalNow === 'correct'
            ? 0x10b981
            : cand.isPlayer && evalNow === 'incorrect'
            ? 0xf43f5e
            : cand.isPlayer
            ? 0xfbbf24
            : 0x38bdf8;
        node.trimMat.color.setHex(nextTrimColor);
        node.trimMat.emissive.setHex(nextTrimColor);
      }
    };

    if (!isSoft) {
      renderer.compile(scene, camera);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, entry.contentRect.width);
        const h = Math.max(170, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onPointerDown = () => {
      if (!disabledRef.current) {
        unlockGameAudio();
        playOrbPickup(2);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    let frameId = 0;
    let disposed = false;
    let lastTs = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 85);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed || contextLost) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } catch {
        frameId = window.setTimeout(cb, 100);
      }
    };

    const tick = (now?: number) => {
      if (disposed || contextLost) return;
      const cur = typeof now === 'number' ? now : performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (cur - lastTs) / 1000));
      lastTs = cur;

      if (typeof document === 'undefined' || !document.hidden) {
        elapsed += dt;
        const evalNow = evalStateRef.current;

        for (let i = 0; i < podiumNodes.length; i++) {
          const node = podiumNodes[i];
          const idleBob = Math.sin(elapsed * 2.1 + i * 1.1) * 0.025;
          const joyBounce =
            node.isPlayer && evalNow === 'correct'
              ? Math.abs(Math.sin(elapsed * 7.5)) * 0.14
              : 0;
          node.avatarGroup.position.y = node.baseY + idleBob + joyBounce;
          if (node.isPlayer) {
            node.buzzerMat.emissiveIntensity = 0.65 + Math.sin(elapsed * 3.5) * 0.25;
          }
        }

        controls.update();
        renderer.render(scene, camera);
      }

      if (isSoft) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTarget.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const n of podiumNodes) n.screenTex.dispose();
      for (const t of textures) t.dispose();
      updateScreensRef.current = null;
      renderer.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [isFinale, reducedMotion, webglUnavailable]);

  // Refresh only LED desk screens & trim glow when question/scores/evaluation change
  useEffect(() => {
    updateScreensRef.current?.();
  }, [questionKey, screenSignature, evaluationState, darkTheme]);

  if (reducedMotion || webglUnavailable) {
    return (
      <div className="w-full rounded-xl border border-[#243146] bg-[#071020] p-4 space-y-2">
        <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300 text-center">
          {isFinale ? 'Plateau Final · Face-à-Face' : 'Plateau Demi-finale · 4 Finalistes'}
        </div>
        <div className={`grid gap-2 ${isFinale ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
          {activeContestants.map((c) => (
            <div
              key={c.id}
              className={`rounded-lg border p-2.5 text-center ${
                c.isPlayer
                  ? 'border-amber-400 bg-sky-950 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200'
              }`}
            >
              <div className="text-[10px] font-mono uppercase opacity-80">
                {c.isPlayer ? 'Vous' : 'Finaliste'}
              </div>
              <div className="text-xs font-bold truncate">{c.name}</div>
              <div className="font-mono text-sm font-extrabold">{c.score} pts</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const handleResetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.set(0, 2.35, isFinale ? 5.6 : 6.9);
    ctrl.target.set(0, 0.95, -0.2);
    ctrl.update();
  };

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#1E3A5F] bg-[#071020] select-none`}
    >
      <div ref={mountRef} className="w-full h-full" />

      <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#FDE68A] bg-[#071020]/90 px-2.5 py-0.5 rounded-md border border-[#F59E0B]/40 truncate">
          {domainLabel || (isFinale ? 'Finale · Face-à-Face' : 'Demi-finale · Plateau 3D')}
        </span>

        <button
          type="button"
          onClick={handleResetCamera}
          className="pointer-events-auto w-7 h-7 rounded-md bg-[#0F172A]/90 border border-[#334155] text-[#CBD5E1] hover:text-[#FBBF24] flex items-center justify-center cursor-pointer"
          title="Recentrer la caméra du plateau"
          aria-label="Recentrer la caméra du plateau"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
