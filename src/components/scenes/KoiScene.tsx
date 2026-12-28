"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { smoothstep } from "./springMath";

const SPINE_JOINTS = 10;
const BODY_SEGMENTS = 8;
const MAX_CLICK_RIPPLES = 3;
const RINGS_PER_RIPPLE = 3;
const MAX_TRAIL_RIPPLES = 10;

interface ClickRipple {
  active: boolean;
  origin: THREE.Vector3;
  age: number;
  duration: number;
}

interface TrailRipple {
  active: boolean;
  origin: THREE.Vector3;
  age: number;
  duration: number;
  isWake: boolean;
}

function createSweptFinGeometry(
  length: number,
  chord: number,
  sweep: number,
  thickness: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(length * 0.45, chord * 0.55, length, -sweep);
  shape.quadraticCurveTo(
    length * 0.55,
    -sweep - chord * 0.32,
    0,
    -chord * 0.28,
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.45,
    bevelSize: thickness * 0.45,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

export function KoiScene({
  isDark = false,
  scrollProgressRef,
  scrollVelocityRef,
  onFirstFrame,
}: {
  isDark?: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  onFirstFrame: () => void;
}) {
  const firedReadyRef = useRef(false);
  const nightBlendRef = useRef(isDark ? 1 : 0);

  const segmentRefs = useRef<(THREE.Group | null)[]>([]);
  const dorsalFinRef = useRef<THREE.Mesh>(null);
  const leftPectoralRef = useRef<THREE.Mesh>(null);
  const rightPectoralRef = useRef<THREE.Mesh>(null);
  const leftPelvicRef = useRef<THREE.Mesh>(null);
  const rightPelvicRef = useRef<THREE.Mesh>(null);
  const upperTailRef = useRef<THREE.Mesh>(null);
  const lowerTailRef = useRef<THREE.Mesh>(null);

  // 3 tight internal core-line point lights placed directly along the Koi's central spine channel
  const coreLightHeadRef = useRef<THREE.PointLight>(null);
  const coreLightMidRef = useRef<THREE.PointLight>(null);
  const coreLightTailRef = useRef<THREE.PointLight>(null);

  const clickRingRefs = useRef<(THREE.Mesh | null)[]>([]);
  const trailRingRefs = useRef<(THREE.Mesh | null)[]>([]);

  const { camera, viewport, size } = useThree();
  const isMobile = size.width < 640;
  const isTablet = size.width >= 640 && size.width < 1024;

  const smoothedScrollRef = useRef(0);
  const smoothedScrollVelRef = useRef(0);
  const orbitClockRef = useRef(0);
  const swimPhaseRef = useRef(0);
  const lastWakePosRef = useRef(new THREE.Vector3(999, 999, 0));

  const headPosRef = useRef(new THREE.Vector3(1.8, 0.15, 0));
  const headVelRef = useRef(new THREE.Vector3(0, 0.4, 0));
  const headingAngleRef = useRef(Math.PI * 0.5);
  const bankAngleRef = useRef(0);

  const spineBaseRef = useRef<THREE.Vector3[]>(
    Array.from(
      { length: SPINE_JOINTS },
      (_, i) => new THREE.Vector3(1.8 - i * 0.22, 0.15, 0),
    ),
  );
  const spineFinalRef = useRef<THREE.Vector3[]>(
    Array.from(
      { length: SPINE_JOINTS },
      (_, i) => new THREE.Vector3(1.8 - i * 0.22, 0.15, 0),
    ),
  );

  const pointerWorldRef = useRef(new THREE.Vector3(999, 999, 0));
  const pointerActiveRef = useRef(false);
  const lastTrailSpawnPosRef = useRef(new THREE.Vector3(999, 999, 0));

  const dartTargetRef = useRef<{
    pos: THREE.Vector3;
    ttl: number;
  }>({
    pos: new THREE.Vector3(),
    ttl: 0,
  });

  const clickRipplesRef = useRef<ClickRipple[]>(
    Array.from({ length: MAX_CLICK_RIPPLES }, () => ({
      active: false,
      origin: new THREE.Vector3(),
      age: 0,
      duration: 1.25,
    })),
  );
  const nextClickRippleIdxRef = useRef(0);
  const lastClickRippleTimeRef = useRef(0);

  const trailRipplesRef = useRef<TrailRipple[]>(
    Array.from({ length: MAX_TRAIL_RIPPLES }, () => ({
      active: false,
      origin: new THREE.Vector3(),
      age: 0,
      duration: 1.05,
      isWake: false,
    })),
  );
  const nextTrailRippleIdxRef = useRef(0);

  const segmentProfiles = useMemo(
    () => [
      { width: 0.35, height: 0.28, length: 0.36, metal: "titanium" as const },
      { width: 0.45, height: 0.36, length: 0.3, metal: "obsidian" as const },
      { width: 0.43, height: 0.34, length: 0.28, metal: "titanium" as const },
      { width: 0.37, height: 0.3, length: 0.27, metal: "titanium" as const },
      { width: 0.31, height: 0.25, length: 0.25, metal: "obsidian" as const },
      { width: 0.24, height: 0.2, length: 0.24, metal: "titanium" as const },
      { width: 0.18, height: 0.15, length: 0.22, metal: "obsidian" as const },
      { width: 0.13, height: 0.11, length: 0.2, metal: "titanium" as const },
    ],
    [],
  );

  const geometries = useMemo(() => {
    // 3 bevel segments & 36 ring segments cut triangle count ~55% with identical visual craft
    const unitSegment = new RoundedBoxGeometry(1, 1, 1, 3, 0.22);
    const pectoralFin = createSweptFinGeometry(0.74, 0.32, 0.34, 0.018);
    const pelvicFin = createSweptFinGeometry(0.42, 0.2, 0.22, 0.014);
    const dorsalFin = createSweptFinGeometry(0.66, 0.22, 0.28, 0.016);
    const caudalBlade = createSweptFinGeometry(0.88, 0.34, 0.38, 0.014);
    const rippleRing = new THREE.RingGeometry(0.95, 1.0, 36);
    return {
      unitSegment,
      pectoralFin,
      pelvicFin,
      dorsalFin,
      caudalBlade,
      rippleRing,
    };
  }, []);

  // Outer armor & fins stay 100% NON-emissive; ONLY the central core spine materials emit light!
  const materials = useMemo(() => {
    const brushedTitanium = new THREE.MeshStandardMaterial({
      color: "#9dafc2",
      metalness: 0.88,
      roughness: 0.22,
      emissive: "#000000",
      emissiveIntensity: 0,
      envMapIntensity: 1.35,
    });
    const deepObsidian = new THREE.MeshStandardMaterial({
      color: "#0d1317",
      metalness: 0.76,
      roughness: 0.2,
      emissive: "#000000",
      emissiveIntensity: 0,
      envMapIntensity: 1.2,
    });
    // Translucent metallic-clearcoat fins WITHOUT transmission (avoids 2x full-scene GPU pass per frame!)
    const translucentSilverFin = new THREE.MeshPhysicalMaterial({
      color: "#b9ccd9",
      metalness: 0.55,
      roughness: 0.14,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      emissive: "#000000",
      emissiveIntensity: 0,
      side: THREE.DoubleSide,
    });
    // Per-segment central core filament materials so a living neural pulse travels head -> tail
    const coreSegments = Array.from(
      { length: BODY_SEGMENTS },
      () =>
        new THREE.MeshStandardMaterial({
          color: "#10b981",
          metalness: 0.2,
          roughness: 0.15,
          emissive: "#059669",
          emissiveIntensity: 0.55,
        }),
    );
    return {
      brushedTitanium,
      deepObsidian,
      translucentSilverFin,
      coreSegments,
    };
  }, []);

  // Richer gunmetal-silver in Day Mode (no pale milky look); sleek dark steel in Night Mode
  const dayTitaniumColor = useMemo(() => new THREE.Color("#9dafc2"), []);
  const nightTitaniumColor = useMemo(() => new THREE.Color("#6e8499"), []);
  const dayObsidianColor = useMemo(() => new THREE.Color("#0d1317"), []);
  const nightObsidianColor = useMemo(() => new THREE.Color("#090f14"), []);
  const dayFinColor = useMemo(() => new THREE.Color("#b0c4d4"), []);
  const nightFinColor = useMemo(() => new THREE.Color("#647e8f"), []);

  const dayCoreEmissive = useMemo(() => new THREE.Color("#047857"), []);
  const nightCoreEmissive = useMemo(() => new THREE.Color("#34d399"), []);
  const nightCorePulsePeak = useMemo(() => new THREE.Color("#6ee7b7"), []);

  const dayRippleSilver = useMemo(() => new THREE.Color("#64748b"), []);
  const nightRippleAqua = useMemo(() => new THREE.Color("#38bdf8"), []);
  const dayRippleEmerald = useMemo(() => new THREE.Color("#059669"), []);
  const nightRippleEmerald = useMemo(() => new THREE.Color("#34d399"), []);

  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const steerVec = useMemo(() => new THREE.Vector3(), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);
  const perpVec = useMemo(() => new THREE.Vector3(), []);
  const realUpVec = useMemo(() => new THREE.Vector3(), []);
  const lookMat = useMemo(() => new THREE.Matrix4(), []);
  const segQuat = useMemo(() => new THREE.Quaternion(), []);
  const rollQuat = useMemo(() => new THREE.Quaternion(), []);
  const upVec = useMemo(() => new THREE.Vector3(0, 0, 1), []);
  const forwardAxis = useMemo(() => new THREE.Vector3(1, 0, 0), []);
  const ndcVec = useMemo(() => new THREE.Vector3(), []);
  const rayDir = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const unprojectToSwimPlane = (
      clientX: number,
      clientY: number,
      out: THREE.Vector3,
    ) => {
      const nx = (clientX / window.innerWidth) * 2 - 1;
      const ny = -(clientY / window.innerHeight) * 2 + 1;
      ndcVec.set(nx, ny, 0.5).unproject(camera);
      rayDir.copy(ndcVec).sub(camera.position).normalize();
      if (Math.abs(rayDir.z) < 1e-4) return false;
      const dist = -camera.position.z / rayDir.z;
      out.copy(camera.position).addScaledVector(rayDir, dist);
      return true;
    };

    const tempWorld = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let downEligible = false;

    const handlePointerMove = (e: PointerEvent) => {
      // Never spawn cursor trail ripples while touch-scrolling on mobile/tablet
      if (e.pointerType === "touch") return;
      if (!unprojectToSwimPlane(e.clientX, e.clientY, tempWorld)) return;
      pointerWorldRef.current.copy(tempWorld);
      pointerActiveRef.current = true;

      if (tempWorld.distanceTo(lastTrailSpawnPosRef.current) > 0.78) {
        lastTrailSpawnPosRef.current.copy(tempWorld);
        const idx = nextTrailRippleIdxRef.current;
        nextTrailRippleIdxRef.current = (idx + 1) % MAX_TRAIL_RIPPLES;
        const tr = trailRipplesRef.current[idx];
        tr.active = true;
        tr.origin.copy(tempWorld);
        tr.origin.z = -0.35;
        tr.age = 0;
        tr.duration = 0.85;
        tr.isWake = false;
      }
    };

    const handlePointerLeave = () => {
      pointerActiveRef.current = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const el = e.target as HTMLElement | null;
      if (
        el?.closest(
          "a, button, input, textarea, select, [role='button'], [role='tab'], [role='dialog'], aside, nav",
        )
      ) {
        downEligible = false;
        return;
      }
      downEligible = true;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!downEligible) return;
      downEligible = false;

      // Ignore scroll drags or long presses so touch scrolling never fires ripples
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downTime;
      if (moved > 10 || elapsed > 320) return;

      // Cooldown prevents rapid taps/clicks from cluttering the viewport
      const now = performance.now();
      const cooldownMs = e.pointerType === "touch" ? 1400 : 850;
      if (now - lastClickRippleTimeRef.current < cooldownMs) return;
      lastClickRippleTimeRef.current = now;

      if (!unprojectToSwimPlane(e.clientX, e.clientY, tempWorld)) return;

      const idx = nextClickRippleIdxRef.current;
      nextClickRippleIdxRef.current = (idx + 1) % MAX_CLICK_RIPPLES;
      const ripple = clickRipplesRef.current[idx];
      ripple.active = true;
      ripple.origin.copy(tempWorld);
      ripple.origin.z = -0.25;
      ripple.age = 0;

      dartTargetRef.current.pos.copy(tempWorld);
      dartTargetRef.current.pos.z = 0.08;
      dartTargetRef.current.ttl = 2.2;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [camera, ndcVec, rayDir]);

  useEffect(() => {
    return () => {
      Object.values(geometries).forEach((g) => g.dispose());
      materials.brushedTitanium.dispose();
      materials.deepObsidian.dispose();
      materials.translucentSilverFin.dispose();
      materials.coreSegments.forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame((state, rawDelta) => {
    if (!firedReadyRef.current) {
      firedReadyRef.current = true;
      onFirstFrame();
    }

    // Pause simulation when browser tab is hidden to save battery & CPU
    if (typeof document !== "undefined" && document.hidden) return;

    const dt = Math.min(rawDelta, 0.04);
    const t = state.clock.getElapsedTime();

    const targetNight = isDark ? 1 : 0;
    nightBlendRef.current +=
      (targetNight - nightBlendRef.current) * (1 - Math.exp(-dt * 4.5));
    const night = nightBlendRef.current;

    // Outer metallic plates & fins remain purely reflective (zero self-emissive wash)
    materials.brushedTitanium.color
      .copy(dayTitaniumColor)
      .lerp(nightTitaniumColor, night);
    materials.deepObsidian.color
      .copy(dayObsidianColor)
      .lerp(nightObsidianColor, night);
    materials.translucentSilverFin.color
      .copy(dayFinColor)
      .lerp(nightFinColor, night);
    materials.translucentSilverFin.opacity = THREE.MathUtils.lerp(0.82, 0.72, night);

    const sDiff = scrollProgressRef.current - smoothedScrollRef.current;
    const sStep = sDiff * (1 - Math.exp(-dt * 4.2));
    const maxSStep = dt * 0.55;
    smoothedScrollRef.current += Math.max(-maxSStep, Math.min(maxSStep, sStep));
    const p = smoothedScrollRef.current;

    const rawVel = THREE.MathUtils.clamp(scrollVelocityRef.current / 35, -1.4, 1.4);
    smoothedScrollVelRef.current +=
      (rawVel - smoothedScrollVelRef.current) * (1 - Math.exp(-dt * 5.5));
    const scrollVel = smoothedScrollVelRef.current;

    orbitClockRef.current += dt * 0.72;
    const tau = orbitClockRef.current;

    const inMidJourney = smoothstep(0.06, 0.3, p) * (1 - smoothstep(0.8, 0.95, p));
    const inQaDarkBand = smoothstep(0.56, 0.68, p) * (1 - smoothstep(0.79, 0.89, p));
    const inFooter = smoothstep(0.82, 0.97, p);

    const baseAnchorX = isMobile
      ? 0
      : isTablet
        ? viewport.width * 0.2
        : Math.min(viewport.width * 0.23, 2.25);

    const midAnchorX = isMobile
      ? Math.sin(p * Math.PI * 2) * viewport.width * 0.14
      : THREE.MathUtils.lerp(baseAnchorX, 0, inQaDarkBand * 0.85);

    const anchorX = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(baseAnchorX, midAnchorX, inMidJourney),
      baseAnchorX,
      inFooter,
    );

    const heroAnchorY = isMobile
      ? viewport.height * 0.23
      : isTablet
        ? viewport.height * 0.04
        : 0.08;
    const footerAnchorY = isMobile ? viewport.height * 0.22 : -0.04;
    const midAnchorY = -scrollVel * 0.22;

    const anchorY = THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(heroAnchorY, midAnchorY, inMidJourney),
      footerAnchorY,
      inFooter,
    );

    const loopRx = isMobile
      ? Math.min(viewport.width * 0.28, 0.95)
      : isTablet
        ? 1.25
        : inQaDarkBand > 0.3
          ? 2.15
          : 1.45;
    const loopRy = isMobile ? 0.46 : inQaDarkBand > 0.3 ? 0.58 : 0.78;

    desiredTarget.set(
      anchorX + Math.sin(tau) * loopRx,
      anchorY + Math.sin(tau * 2) * loopRy * 0.55,
      Math.cos(tau) * 0.28 - inMidJourney * 0.2,
    );

    let isDarting = false;
    if (dartTargetRef.current.ttl > 0) {
      dartTargetRef.current.ttl -= dt;
      desiredTarget.copy(dartTargetRef.current.pos);
      isDarting = true;
      if (headPosRef.current.distanceTo(dartTargetRef.current.pos) < 0.38) {
        dartTargetRef.current.ttl = Math.min(dartTargetRef.current.ttl, 0.25);
      }
    } else if (pointerActiveRef.current && !isMobile) {
      const distToPointer = headPosRef.current.distanceTo(pointerWorldRef.current);
      if (distToPointer < 2.6) {
        const curiosity = (1 - distToPointer / 2.6) * 0.58;
        desiredTarget.lerp(pointerWorldRef.current, curiosity);
      }
    }

    const headPos = headPosRef.current;
    steerVec.subVectors(desiredTarget, headPos);
    const distToGoal = steerVec.length();

    const targetHeading = Math.atan2(steerVec.y, steerVec.x);
    let angleDiff = targetHeading - headingAngleRef.current;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    const turnResponsiveness = isDarting ? 4.8 : 2.6;
    const maxTurnStep = (isDarting ? 4.2 : 2.4) * dt;
    const turnDelta = THREE.MathUtils.clamp(
      angleDiff * turnResponsiveness * dt,
      -maxTurnStep,
      maxTurnStep,
    );
    headingAngleRef.current += turnDelta;
    const turnRate = turnDelta / Math.max(dt, 1e-4);

    const desiredBank = THREE.MathUtils.clamp(-turnRate * 0.24, -0.68, 0.68);
    bankAngleRef.current +=
      (desiredBank - bankAngleRef.current) * (1 - Math.exp(-dt * 6.5));

    const cruiseSpeed = isMobile ? 1.05 : 1.38;
    const dartBoost = isDarting
      ? THREE.MathUtils.clamp(distToGoal * 1.35, 0.4, 2.3)
      : 0;
    const scrollBoost = Math.abs(scrollVel) * 0.45;
    const targetSpeed =
      (cruiseSpeed + dartBoost + scrollBoost) *
      THREE.MathUtils.clamp(0.45 + distToGoal * 0.55, 0.55, 1.8);

    const currentSpeed = headVelRef.current.length();
    const nextSpeed =
      currentSpeed + (targetSpeed - currentSpeed) * (1 - Math.exp(-dt * 4.5));

    headVelRef.current.set(
      Math.cos(headingAngleRef.current) * nextSpeed,
      Math.sin(headingAngleRef.current) * nextSpeed,
      steerVec.z * 1.8,
    );
    headPos.addScaledVector(headVelRef.current, dt);
    headPos.z = THREE.MathUtils.clamp(headPos.z, -1.1, 0.55);

    const koiScale = isMobile ? 0.58 : isTablet ? 0.74 : 0.88;
    swimPhaseRef.current += dt * (3.6 + nextSpeed * 2.35);

    // Animate travelling neural bioluminescent wave down the central core spine line (0 -> 7)
    const dartGlowBoost = isDarting ? 1.3 : 1.0;
    let headPulse = 1;
    let midPulse = 1;
    let tailPulse = 1;

    for (let i = 0; i < BODY_SEGMENTS; i++) {
      const wave = 0.5 + 0.5 * Math.sin(t * 3.1 - i * 0.72);
      const sharpPulse = Math.pow(wave, 1.8);
      if (i === 1) headPulse = 0.75 + sharpPulse * 0.75;
      if (i === 4) midPulse = 0.75 + sharpPulse * 0.75;
      if (i === 7) tailPulse = 0.75 + sharpPulse * 0.75;

      const mat = materials.coreSegments[i];
      mat.emissive
        .copy(dayCoreEmissive)
        .lerp(nightCoreEmissive, night)
        .lerp(nightCorePulsePeak, night * sharpPulse * 0.6);
      mat.emissiveIntensity =
        THREE.MathUtils.lerp(0.65, 2.5 + sharpPulse * 2.1, night) *
        dartGlowBoost;
    }

    const spineBase = spineBaseRef.current;
    const spineFinal = spineFinalRef.current;
    const jointSpacing = 0.205 * koiScale;

    spineBase[0].copy(headPos);
    spineFinal[0].copy(headPos);

    for (let i = 1; i < SPINE_JOINTS; i++) {
      dirVec.subVectors(spineBase[i], spineBase[i - 1]);
      const len = dirVec.length();
      if (len < 1e-4) {
        dirVec.set(
          -Math.cos(headingAngleRef.current),
          -Math.sin(headingAngleRef.current),
          0,
        );
      } else {
        dirVec.divideScalar(len);
      }
      spineBase[i].copy(spineBase[i - 1]).addScaledVector(dirVec, jointSpacing);

      const tNorm = i / (SPINE_JOINTS - 1);
      const waveAmp =
        (0.035 + Math.pow(tNorm, 1.65) * 0.19) *
        koiScale *
        (0.85 + Math.min(nextSpeed, 2.5) * 0.22);
      const waveOffset = Math.sin(swimPhaseRef.current - i * 0.68) * waveAmp;

      perpVec.set(-dirVec.y, dirVec.x, 0).normalize();
      spineFinal[i].copy(spineBase[i]).addScaledVector(perpVec, waveOffset);
    }

    // Position the 3 tight internal core-line point lights right inside the spine seam!
    // They cast real grazing light onto the inner beveled edges of the dark metal plates & fins
    if (coreLightHeadRef.current) {
      coreLightHeadRef.current.position.copy(spineFinal[1]);
      coreLightHeadRef.current.position.z += 0.12;
      coreLightHeadRef.current.intensity = night * 2.2 * headPulse * dartGlowBoost;
    }
    if (coreLightMidRef.current) {
      coreLightMidRef.current.position.copy(spineFinal[4]);
      coreLightMidRef.current.position.z += 0.1;
      coreLightMidRef.current.intensity = night * 2.0 * midPulse * dartGlowBoost;
    }
    if (coreLightTailRef.current) {
      coreLightTailRef.current.position.copy(spineFinal[7]);
      coreLightTailRef.current.position.z += 0.08;
      coreLightTailRef.current.intensity = night * 1.6 * tailPulse * dartGlowBoost;
    }

    // Co-planar swimming water-wake ripples trailing directly from the Koi in both Light & Night modes
    // (keeps the Koi visually submerged IN the water plane rather than hovering above a floor)
    const tailTip = spineFinal[SPINE_JOINTS - 1];
    if (tailTip.distanceTo(lastWakePosRef.current) > 0.62) {
      lastWakePosRef.current.copy(tailTip);
      const idx = nextTrailRippleIdxRef.current;
      nextTrailRippleIdxRef.current = (idx + 1) % MAX_TRAIL_RIPPLES;
      const wake = trailRipplesRef.current[idx];
      wake.active = true;
      wake.origin.copy(tailTip);
      wake.origin.z = tailTip.z - 0.04;
      wake.age = 0;
      wake.duration = 1.35;
      wake.isWake = true;
    }

    for (let i = 0; i < BODY_SEGMENTS; i++) {
      const segGroup = segmentRefs.current[i];
      if (!segGroup) continue;

      const front = spineFinal[i];
      const back = spineFinal[i + 1];
      dirVec.subVectors(front, back).normalize();

      perpVec.crossVectors(upVec, dirVec);
      if (perpVec.lengthSq() < 1e-5) perpVec.set(0, 1, 0);
      perpVec.normalize();
      realUpVec.crossVectors(dirVec, perpVec).normalize();

      lookMat.makeBasis(dirVec, perpVec, realUpVec);
      segQuat.setFromRotationMatrix(lookMat);

      const localBank = bankAngleRef.current * (1 - i * 0.06);
      rollQuat.setFromAxisAngle(forwardAxis, localBank);
      segQuat.multiply(rollQuat);

      segGroup.position.copy(front);
      segGroup.quaternion.copy(segQuat);
      segGroup.scale.setScalar(koiScale);
    }

    const finFlutter = Math.sin(swimPhaseRef.current * 0.85);
    if (leftPectoralRef.current) {
      leftPectoralRef.current.rotation.z =
        -0.38 + finFlutter * 0.14 - bankAngleRef.current * 0.25;
      leftPectoralRef.current.rotation.y = 0.22 + finFlutter * 0.08;
    }
    if (rightPectoralRef.current) {
      rightPectoralRef.current.rotation.z =
        0.38 - finFlutter * 0.14 - bankAngleRef.current * 0.25;
      rightPectoralRef.current.rotation.y = -0.22 - finFlutter * 0.08;
    }
    if (leftPelvicRef.current) {
      leftPelvicRef.current.rotation.z =
        -0.45 + Math.cos(swimPhaseRef.current) * 0.12;
    }
    if (rightPelvicRef.current) {
      rightPelvicRef.current.rotation.z =
        0.45 - Math.cos(swimPhaseRef.current) * 0.12;
    }
    if (dorsalFinRef.current) {
      dorsalFinRef.current.rotation.x =
        Math.sin(swimPhaseRef.current - 1.1) * 0.18;
    }
    const tailSweep = Math.sin(swimPhaseRef.current - 5.2) * 0.42;
    if (upperTailRef.current) {
      upperTailRef.current.rotation.z = tailSweep;
      upperTailRef.current.rotation.y = -0.28 + tailSweep * 0.2;
    }
    if (lowerTailRef.current) {
      lowerTailRef.current.rotation.z = tailSweep * 0.92;
      lowerTailRef.current.rotation.y = 0.28 + tailSweep * 0.2;
    }

    const useAdditive = night > 0.45;
    for (let r = 0; r < MAX_CLICK_RIPPLES; r++) {
      const ripple = clickRipplesRef.current[r];
      if (ripple.active) {
        ripple.age += dt;
        if (ripple.age >= ripple.duration) {
          ripple.active = false;
        }
      }

      for (let k = 0; k < RINGS_PER_RIPPLE; k++) {
        const mesh = clickRingRefs.current[r * RINGS_PER_RIPPLE + k];
        if (!mesh) continue;

        const delay = k * 0.1;
        const localAge = ripple.age - delay;
        const life = ripple.duration - delay;

        if (!ripple.active || localAge <= 0 || localAge >= life) {
          mesh.visible = false;
          continue;
        }

        const prog = localAge / life;
        const eased = 1 - Math.pow(1 - prog, 2.2);
        const maxRadius = isMobile ? 0.44 + k * 0.1 : 0.72 + k * 0.14;
        const radius = 0.08 + eased * maxRadius;
        const peakOpacity = isMobile
          ? 0.2 + night * 0.12
          : (k === 0 ? 0.3 : 0.22) * (1 + night * 0.35);
        const alpha = Math.pow(1 - prog, 2.0) * peakOpacity;

        mesh.visible = true;
        mesh.position.copy(ripple.origin);
        mesh.scale.setScalar(radius);

        const mat = mesh.material as THREE.MeshBasicMaterial;
        const isEmerald = k === 0 || k === 2 || k === 4;
        mat.color
          .copy(isEmerald ? dayRippleEmerald : dayRippleSilver)
          .lerp(isEmerald ? nightRippleEmerald : nightRippleAqua, night);
        const targetBlending = useAdditive
          ? THREE.AdditiveBlending
          : THREE.NormalBlending;
        if (mat.blending !== targetBlending) {
          mat.blending = targetBlending;
          mat.needsUpdate = true;
        }
        mat.opacity = Math.min(1, alpha);
      }
    }

    for (let i = 0; i < MAX_TRAIL_RIPPLES; i++) {
      const tr = trailRipplesRef.current[i];
      const mesh = trailRingRefs.current[i];
      if (!mesh) continue;

      if (!tr.active) {
        mesh.visible = false;
        continue;
      }

      tr.age += dt;
      if (tr.age >= tr.duration) {
        tr.active = false;
        mesh.visible = false;
        continue;
      }

      const prog = tr.age / tr.duration;
      const maxR = tr.isWake ? 0.8 : 0.58;
      const radius = 0.1 + (1 - Math.pow(1 - prog, 2)) * maxR;
      mesh.visible = true;
      mesh.position.copy(tr.origin);
      mesh.scale.setScalar(radius);

      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.color
        .copy(tr.isWake ? dayRippleEmerald : dayRippleSilver)
        .lerp(tr.isWake ? nightRippleEmerald : nightRippleAqua, night);
      const targetBlending = useAdditive
        ? THREE.AdditiveBlending
        : THREE.NormalBlending;
      if (mat.blending !== targetBlending) {
        mat.blending = targetBlending;
        mat.needsUpdate = true;
      }
      const peakAlpha = tr.isWake
        ? THREE.MathUtils.lerp(0.22, 0.32, night)
        : 0.22 + night * 0.18;
      mat.opacity = (1 - prog) * peakAlpha;
    }
  });

  return (
    <>
      {/* Subtle cool rim highlights in Day Mode; kept faint in Night Mode so the core spine dominates */}
      <pointLight
        position={[-3, 3, 4]}
        intensity={isDark ? 0.32 : 0.85}
        color="#bae6fd"
      />

      {/* 3 Tight Internal Spine Core PointLights — emit ambient light strictly from the Koi's central core line! */}
      <pointLight
        ref={coreLightHeadRef}
        color="#34d399"
        intensity={0}
        distance={2.3}
        decay={2.0}
      />
      <pointLight
        ref={coreLightMidRef}
        color="#10b981"
        intensity={0}
        distance={2.2}
        decay={2.0}
      />
      <pointLight
        ref={coreLightTailRef}
        color="#38bdf8"
        intensity={0}
        distance={2.0}
        decay={2.0}
      />

      <group>
        {segmentProfiles.map((prof, idx) => {
          const armorMaterial =
            prof.metal === "titanium"
              ? materials.brushedTitanium
              : materials.deepObsidian;
          const halfW = prof.width * 0.44;
          const channelOffset = prof.width * 0.265;

          return (
            <group
              key={idx}
              ref={(el) => {
                segmentRefs.current[idx] = el;
              }}
            >
              {/* Split Left & Right Chamfered Metal Shell Halves — framing the central luminous core channel */}
              <mesh
                geometry={geometries.unitSegment}
                material={armorMaterial}
                position={[0, channelOffset, 0]}
                scale={[prof.length, halfW, prof.height]}
                castShadow
                receiveShadow
              />
              <mesh
                geometry={geometries.unitSegment}
                material={armorMaterial}
                position={[0, -channelOffset, 0]}
                scale={[prof.length, halfW, prof.height]}
                castShadow
                receiveShadow
              />

              {/* THE CENTRAL CORE LINE — sole bioluminescent filament running straight through the Koi's spine */}
              <mesh
                geometry={geometries.unitSegment}
                material={materials.coreSegments[idx]}
                position={[0, 0, 0]}
                scale={[prof.length * 1.12, prof.width * 0.14, prof.height * 1.08]}
              />

              {idx === 1 && (
                <>
                  <mesh
                    ref={leftPectoralRef}
                    geometry={geometries.pectoralFin}
                    material={materials.translucentSilverFin}
                    position={[0.04, prof.width * 0.46, -0.04]}
                    rotation={[0.15, 0.2, -0.38]}
                    scale={[-1, 1, 1]}
                  />
                  <mesh
                    ref={rightPectoralRef}
                    geometry={geometries.pectoralFin}
                    material={materials.translucentSilverFin}
                    position={[0.04, -prof.width * 0.46, -0.04]}
                    rotation={[-0.15, -0.2, 0.38]}
                    scale={[-1, -1, 1]}
                  />
                </>
              )}

              {idx === 2 && (
                <mesh
                  ref={dorsalFinRef}
                  geometry={geometries.dorsalFin}
                  material={materials.translucentSilverFin}
                  position={[-0.05, 0, prof.height * 0.5]}
                  rotation={[Math.PI * 0.5, 0, Math.PI]}
                />
              )}

              {idx === 4 && (
                <>
                  <mesh
                    ref={leftPelvicRef}
                    geometry={geometries.pelvicFin}
                    material={materials.translucentSilverFin}
                    position={[0, prof.width * 0.44, -0.05]}
                    rotation={[0.1, 0.18, -0.45]}
                    scale={[-1, 1, 1]}
                  />
                  <mesh
                    ref={rightPelvicRef}
                    geometry={geometries.pelvicFin}
                    material={materials.translucentSilverFin}
                    position={[0, -prof.width * 0.44, -0.05]}
                    rotation={[-0.1, -0.18, 0.45]}
                    scale={[-1, -1, 1]}
                  />
                </>
              )}

              {idx === BODY_SEGMENTS - 1 && (
                <group position={[-prof.length * 0.45, 0, 0]}>
                  <mesh
                    ref={upperTailRef}
                    geometry={geometries.caudalBlade}
                    material={materials.translucentSilverFin}
                    rotation={[0.35, -0.28, 0]}
                    scale={[-1, 1, 1]}
                  />
                  <mesh
                    ref={lowerTailRef}
                    geometry={geometries.caudalBlade}
                    material={materials.translucentSilverFin}
                    rotation={[-0.35, 0.28, 0]}
                    scale={[-0.88, -0.92, 1]}
                  />
                </group>
              )}
            </group>
          );
        })}
      </group>

      <group>
        {Array.from({ length: MAX_CLICK_RIPPLES * RINGS_PER_RIPPLE }).map(
          (_, idx) => (
            <mesh
              key={`click-ring-${idx}`}
              ref={(el) => {
                clickRingRefs.current[idx] = el;
              }}
              geometry={geometries.rippleRing}
              visible={false}
            >
              <meshBasicMaterial
                color="#10b981"
                transparent
                opacity={0}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          ),
        )}

        {Array.from({ length: MAX_TRAIL_RIPPLES }).map((_, idx) => (
          <mesh
            key={`trail-ring-${idx}`}
            ref={(el) => {
              trailRingRefs.current[idx] = el;
            }}
            geometry={geometries.rippleRing}
            visible={false}
          >
            <meshBasicMaterial
              color="#64748b"
              transparent
              opacity={0}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}
