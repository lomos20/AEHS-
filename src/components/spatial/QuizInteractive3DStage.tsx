import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';
import { useSpatialMode } from '../../contexts/SpatialModeContext';
import { playOrbPickup, unlockGameAudio } from '../../utils/gameSoundEngine';

export interface QuizInteractive3DStageProps {
  /** Identifiant unique de la question courante pour réinitialiser l'état visuel */
  questionKey: string;
  /** Options QCM (2 à 5). Si vide ou mode 'manual', affiche un prisme conceptuel focalisé */
  options?: string[];
  /** Index de l'option sélectionnée par l'apprenant */
  selectedIndex?: number | null;
  /** Index de la bonne réponse (uniquement transmis après soumission/validation) */
  correctIndex?: number | null;
  /** État d'évaluation post-soumission */
  evaluationState?: 'idle' | 'correct' | 'incorrect';
  /** Mode question ouverte / saisie manuelle */
  inputMode?: 'qcm' | 'manual';
  /** Désactive le clic 3D sur les options (ex: question déjà verrouillée) */
  disabled?: boolean;
  /** Libellé compact de domaine ou contexte affiché discrètement */
  domainLabel?: string;
  /** Callback quand l'apprenant clique sur un socle 3D A/B/C/D */
  onSelectOption?: (idx: number) => void;
  /** Hauteur Tailwind optionnelle */
  heightClass?: string;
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

function createLetterBadgeTexture(letter: string, darkTheme: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 54, 0, Math.PI * 2);
    ctx.fillStyle = darkTheme ? '#182235' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = darkTheme ? '#38BDF8' : '#0F4C81';
    ctx.stroke();

    ctx.fillStyle = darkTheme ? '#F1F5F9' : '#0F172A';
    ctx.font = 'bold 54px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 67);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export const QuizInteractive3DStage: React.FC<QuizInteractive3DStageProps> = ({
  questionKey,
  options = [],
  selectedIndex = null,
  correctIndex = null,
  evaluationState = 'idle',
  inputMode = 'qcm',
  disabled = false,
  domainLabel,
  onSelectOption,
  heightClass = 'h-36 sm:h-44',
}) => {
  const { darkTheme, reducedMotion } = useSpatialMode();
  const mountRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const onSelectRef = useRef(onSelectOption);
  onSelectRef.current = onSelectOption;

  const stateRef = useRef({
    selectedIndex,
    correctIndex,
    evaluationState,
    disabled,
    inputMode,
  });
  stateRef.current = {
    selectedIndex,
    correctIndex,
    evaluationState,
    disabled,
    inputMode,
  };

  const optionCount = inputMode === 'manual' || options.length === 0 ? 0 : Math.min(5, options.length);

  useEffect(() => {
    if (reducedMotion || webglUnavailable) return;
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(260, container.clientWidth);
    const height = Math.max(130, container.clientHeight);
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

    const dpr = Math.min(window.devicePixelRatio || 1, isSoft ? 1 : 1.75);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = darkTheme ? 1.05 : 1.0;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const scene = new THREE.Scene();
    const bgHex = darkTheme ? 0x0b121e : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.042);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const camDist = optionCount > 3 ? 6.2 : optionCount > 0 ? 5.3 : 4.2;
    camera.position.set(0, 2.35, camDist);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minPolarAngle = Math.PI / 5;
    controls.maxPolarAngle = Math.PI / 2.2;
    controls.target.set(0, 0.65, 0);
    controls.update();
    controlsRef.current = controls;

    // Three-point studio lighting
    const hemiLight = new THREE.HemisphereLight(
      darkTheme ? 0xbae6fd : 0xffffff,
      darkTheme ? 0x1e293b : 0xcbd5e1,
      0.85
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(3.5, 6, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(darkTheme ? 0x38bdf8 : 0x0f4c81, 0.7);
    rimLight.position.set(-4, 3.2, -3.5);
    scene.add(rimLight);

    const segments = isSoft ? 16 : 30;
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];
    const texturesToDispose: THREE.Texture[] = [];

    // Subtle desk plate
    const plateGeo = new THREE.CylinderGeometry(3.8, 3.9, 0.08, segments * 2);
    const plateMat = new THREE.MeshStandardMaterial({
      color: darkTheme ? 0x141e2e : 0xe2e8f0,
      roughness: 0.75,
      metalness: 0.12,
    });
    const plateMesh = new THREE.Mesh(plateGeo, plateMat);
    plateMesh.position.y = -0.04;
    scene.add(plateMesh);
    geometriesToDispose.push(plateGeo);
    materialsToDispose.push(plateMat);

    const gridHelper = new THREE.GridHelper(
      8,
      16,
      darkTheme ? 0x1e293b : 0xcbd5e1,
      darkTheme ? 0x152030 : 0xdce3ec
    );
    gridHelper.position.y = 0.002;
    scene.add(gridHelper);
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach((m) => materialsToDispose.push(m));
    } else {
      materialsToDispose.push(gridHelper.material);
    }
    geometriesToDispose.push(gridHelper.geometry);

    interface OptionNode {
      index: number;
      group: THREE.Group;
      prism: THREE.Mesh;
      ring: THREE.Mesh;
      prismMat: THREE.MeshStandardMaterial;
      ringMat: THREE.MeshStandardMaterial;
      badge: THREE.Sprite;
      baseX: number;
    }

    const optionNodes: OptionNode[] = [];
    const hitTargets: THREE.Object3D[] = [];
    let manualGroup: THREE.Group | null = null;
    let manualCore: THREE.Mesh | null = null;
    let manualRing: THREE.Mesh | null = null;

    if (optionCount > 0) {
      const spacing = optionCount <= 2 ? 1.7 : optionCount === 3 ? 1.45 : optionCount === 4 ? 1.28 : 1.1;
      const startX = -((optionCount - 1) * spacing) / 2;

      for (let i = 0; i < optionCount; i++) {
        const group = new THREE.Group();
        const x = startX + i * spacing;
        group.position.set(x, 0, 0);

        const baseGeo = new THREE.CylinderGeometry(0.42, 0.48, 0.14, segments);
        const baseMat = new THREE.MeshStandardMaterial({
          color: darkTheme ? 0x1e293b : 0xdce4ef,
          roughness: 0.48,
          metalness: 0.2,
        });
        const baseMesh = new THREE.Mesh(baseGeo, baseMat);
        baseMesh.position.y = 0.07;
        baseMesh.userData.optionIndex = i;
        group.add(baseMesh);

        const ringGeo = new THREE.TorusGeometry(0.44, 0.028, 10, segments);
        const ringMat = new THREE.MeshStandardMaterial({
          color: darkTheme ? 0x38bdf8 : 0x0f4c81,
          emissive: darkTheme ? 0x38bdf8 : 0x0f4c81,
          emissiveIntensity: 0.12,
          roughness: 0.28,
          metalness: 0.65,
        });
        const ringMesh = new THREE.Mesh(ringGeo, ringMat);
        ringMesh.rotation.x = Math.PI / 2;
        ringMesh.position.y = 0.15;
        group.add(ringMesh);

        const prismGeo = new THREE.BoxGeometry(0.58, 0.72, 0.58);
        const prismMat = new THREE.MeshStandardMaterial({
          color: darkTheme ? 0x334155 : 0x94a3b8,
          roughness: 0.3,
          metalness: 0.45,
          emissive: 0x000000,
          emissiveIntensity: 0.05,
        });
        const prismMesh = new THREE.Mesh(prismGeo, prismMat);
        prismMesh.position.y = 0.54;
        prismMesh.userData.optionIndex = i;
        group.add(prismMesh);

        const capGeo = new THREE.BoxGeometry(0.62, 0.06, 0.62);
        const capMat = new THREE.MeshStandardMaterial({
          color: darkTheme ? 0x94a3b8 : 0xf8fafc,
          roughness: 0.35,
          metalness: 0.25,
        });
        const capMesh = new THREE.Mesh(capGeo, capMat);
        capMesh.position.y = 0.93;
        capMesh.userData.optionIndex = i;
        group.add(capMesh);

        const tex = createLetterBadgeTexture(String.fromCharCode(65 + i), darkTheme);
        const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const badge = new THREE.Sprite(spriteMat);
        badge.position.set(0, 1.32, 0);
        badge.scale.set(0.46, 0.46, 1);
        badge.userData.optionIndex = i;
        group.add(badge);

        scene.add(group);
        hitTargets.push(baseMesh, prismMesh, capMesh, badge);
        geometriesToDispose.push(baseGeo, ringGeo, prismGeo, capGeo);
        materialsToDispose.push(baseMat, ringMat, prismMat, capMat, spriteMat);
        texturesToDispose.push(tex);

        optionNodes.push({
          index: i,
          group,
          prism: prismMesh,
          ring: ringMesh,
          prismMat,
          ringMat,
          badge,
          baseX: x,
        });
      }
    } else {
      // Manual / written response academic focus prism
      manualGroup = new THREE.Group();
      const socleGeo = new THREE.CylinderGeometry(0.75, 0.85, 0.14, segments);
      const socleMat = new THREE.MeshStandardMaterial({
        color: darkTheme ? 0x1e293b : 0xdce4ef,
        roughness: 0.45,
        metalness: 0.25,
      });
      const socle = new THREE.Mesh(socleGeo, socleMat);
      socle.position.y = 0.07;
      manualGroup.add(socle);

      const coreGeo = new THREE.OctahedronGeometry(0.48, 0);
      const coreMat = new THREE.MeshStandardMaterial({
        color: darkTheme ? 0x38bdf8 : 0x0f4c81,
        roughness: 0.24,
        metalness: 0.55,
        emissive: darkTheme ? 0x38bdf8 : 0x0f4c81,
        emissiveIntensity: 0.16,
      });
      manualCore = new THREE.Mesh(coreGeo, coreMat);
      manualCore.position.y = 0.86;
      manualGroup.add(manualCore);

      const orbRingGeo = new THREE.TorusGeometry(0.72, 0.025, 10, segments);
      const orbRingMat = new THREE.MeshStandardMaterial({
        color: darkTheme ? 0xf59e0b : 0xb45309,
        roughness: 0.3,
        metalness: 0.7,
      });
      manualRing = new THREE.Mesh(orbRingGeo, orbRingMat);
      manualRing.position.y = 0.86;
      manualRing.rotation.x = 1.05;
      manualGroup.add(manualRing);

      scene.add(manualGroup);
      geometriesToDispose.push(socleGeo, coreGeo, orbRingGeo);
      materialsToDispose.push(socleMat, coreMat, orbRingMat);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;
    let localHovered: number | null = null;

    const resolveHitOption = (clientX: number, clientY: number): number | null => {
      if (hitTargets.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitTargets, false);
      if (!hits.length) return null;
      const idx = hits[0].object.userData.optionIndex;
      return typeof idx === 'number' ? idx : null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (stateRef.current.disabled || hitTargets.length === 0) return;
      const hitIdx = resolveHitOption(ev.clientX, ev.clientY);
      if (hitIdx !== localHovered) {
        localHovered = hitIdx;
        setHoveredIdx(hitIdx);
        renderer.domElement.style.cursor = hitIdx !== null ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 8 || stateRef.current.disabled) return;
      const hitIdx = resolveHitOption(ev.clientX, ev.clientY);
      if (hitIdx !== null && onSelectRef.current) {
        unlockGameAudio();
        playOrbPickup();
        onSelectRef.current(hitIdx);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(260, entry.contentRect.width);
        const h = Math.max(130, entry.contentRect.height);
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

    const colorNeutral = new THREE.Color(darkTheme ? 0x334155 : 0x94a3b8);
    const colorHover = new THREE.Color(darkTheme ? 0x475569 : 0x64748b);
    const colorSelected = new THREE.Color(darkTheme ? 0x38bdf8 : 0x0f4c81);
    const colorCorrect = new THREE.Color(darkTheme ? 0x10b981 : 0x047857);
    const colorWrong = new THREE.Color(darkTheme ? 0xf43f5e : 0xdc2626);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (contextLost) return;
      rafId = requestAnimationFrame(animate);
      if (typeof document !== 'undefined' && document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      const {
        selectedIndex: sel,
        correctIndex: corr,
        evaluationState: evalState,
      } = stateRef.current;

      const alpha = 1 - Math.exp(-8 * dt);

      for (const node of optionNodes) {
        const isSelected = sel === node.index;
        const isHovered = localHovered === node.index;
        const isRightOption = evalState !== 'idle' && corr === node.index;
        const isWrongChosen = evalState === 'incorrect' && isSelected && corr !== node.index;

        let targetColor = colorNeutral;
        let targetY = 0;
        let targetScale = 1;
        let targetEmissive = 0.04;

        if (isRightOption) {
          targetColor = colorCorrect;
          targetY = 0.24;
          targetScale = 1.1;
          targetEmissive = 0.32;
        } else if (isWrongChosen) {
          targetColor = colorWrong;
          targetY = 0.06;
          targetScale = 0.96;
          targetEmissive = 0.24;
        } else if (isSelected) {
          targetColor = colorSelected;
          targetY = 0.2;
          targetScale = 1.08;
          targetEmissive = 0.26;
        } else if (isHovered) {
          targetColor = colorHover;
          targetY = 0.08;
          targetScale = 1.04;
          targetEmissive = 0.1;
        }

        node.group.position.y += (targetY - node.group.position.y) * alpha;
        const s = node.prism.scale.x + (targetScale - node.prism.scale.x) * alpha;
        node.prism.scale.set(s, s, s);
        node.prismMat.color.lerp(targetColor, alpha);
        node.prismMat.emissive.lerp(targetColor, alpha);
        node.prismMat.emissiveIntensity += (targetEmissive - node.prismMat.emissiveIntensity) * alpha;
        node.ringMat.color.lerp(targetColor, alpha);
        node.ringMat.emissive.lerp(targetColor, alpha);
        node.ringMat.emissiveIntensity += (targetEmissive * 1.4 - node.ringMat.emissiveIntensity) * alpha;

        node.badge.position.y = 1.32 + Math.sin(elapsed * 2 + node.index * 0.8) * 0.03;
      }

      if (manualCore && manualRing) {
        manualCore.rotation.y += dt * 0.45;
        manualCore.position.y = 0.86 + Math.sin(elapsed * 1.8) * 0.035;
        manualRing.rotation.z += dt * 0.32;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envTarget.dispose();
      for (const g of geometriesToDispose) g.dispose();
      for (const m of materialsToDispose) m.dispose();
      for (const t of texturesToDispose) t.dispose();
      renderer.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [questionKey, optionCount, darkTheme, reducedMotion, webglUnavailable]);

  if (reducedMotion || webglUnavailable) {
    return null;
  }

  const handleResetCamera = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const camDist = optionCount > 3 ? 6.2 : optionCount > 0 ? 5.3 : 4.2;
    cam.position.set(0, 2.35, camDist);
    ctrl.target.set(0, 0.65, 0);
    ctrl.update();
  };

  return (
    <div
      className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#D9E1EC] dark:border-[#243146] bg-[#F1F5F9] dark:bg-[#0B121E] select-none`}
    >
      <div ref={mountRef} className="w-full h-full" />

      <div className="pointer-events-none absolute top-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] bg-white/80 dark:bg-[#0B121E]/80 backdrop-blur-xs px-2 py-0.5 rounded-md border border-[#D9E1EC]/80 dark:border-[#243146]/80 truncate">
          {domainLabel ? `${domainLabel} · ` : ''}
          {optionCount > 0
            ? hoveredIdx !== null
              ? `Option ${String.fromCharCode(65 + hoveredIdx)}`
              : 'Sélection 3D directe'
            : 'Synthèse active'}
        </span>

        <button
          type="button"
          onClick={handleResetCamera}
          className="pointer-events-auto w-7 h-7 rounded-md bg-white/85 dark:bg-[#111927]/85 backdrop-blur-xs border border-[#D9E1EC] dark:border-[#243146] text-[#475467] dark:text-[#94A3B8] hover:text-[#0F4C81] dark:hover:text-[#38BDF8] flex items-center justify-center cursor-pointer"
          title="Recentrer la vue 3D"
          aria-label="Recentrer la vue 3D"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
