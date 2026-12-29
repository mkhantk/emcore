"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { smoothstep } from "./springMath";

const SPINE_JOINTS = 12;
const BODY_SEGMENTS = 10;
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
  companionUnlocked = false,
  scrollProgressRef,
  scrollVelocityRef,
  onFirstFrame,
}: {
  isDark?: boolean;
  companionUnlocked?: boolean;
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
  const tailGroupRef = useRef<THREE.Group>(null);

  // Companion Koi refs (only active when unlocked via secret 5-tap Easter egg)
  const compSegmentRefs = useRef<(THREE.Group | null)[]>([]);
  const compDorsalFinRef = useRef<THREE.Mesh>(null);
  const compLeftPectoralRef = useRef<THREE.Mesh>(null);
  const compRightPectoralRef = useRef<THREE.Mesh>(null);
  const compLeftPelvicRef = useRef<THREE.Mesh>(null);
  const compRightPelvicRef = useRef<THREE.Mesh>(null);
  const compTailGroupRef = useRef<THREE.Group>(null);
  const compLightHeadRef = useRef<THREE.PointLight>(null);
  const compLightMidRef = useRef<THREE.PointLight>(null);

  // 3 tight internal spine point lights emitting solely from the central core channel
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
      (_, i) => new THREE.Vector3(1.8 - i * 0.18, 0.15, 0),
    ),
  );
  const spineFinalRef = useRef<THREE.Vector3[]>(
    Array.from(
      { length: SPINE_JOINTS },
      (_, i) => new THREE.Vector3(1.8 - i * 0.18, 0.15, 0),
    ),
  );

  // Companion Koi kinematics state
  const prevCompanionUnlockedRef = useRef(false);
  const compSwimPhaseRef = useRef(1.9);
  const compHeadPosRef = useRef(new THREE.Vector3(4.5, -1.2, -0.15));
  const compHeadVelRef = useRef(new THREE.Vector3(-0.6, 0.4, 0));
  const compHeadingAngleRef = useRef(Math.PI * 0.85);
  const compBankAngleRef = useRef(0);
  const compLastWakePosRef = useRef(new THREE.Vector3(999, 999, 0));
  const compSpineBaseRef = useRef<THREE.Vector3[]>(
    Array.from(
      { length: SPINE_JOINTS },
      (_, i) => new THREE.Vector3(4.5 + i * 0.15, -1.2 - i * 0.06, -0.15),
    ),
  );
  const compSpineFinalRef = useRef<THREE.Vector3[]>(
    Array.from(
      { length: SPINE_JOINTS },
      (_, i) => new THREE.Vector3(4.5 + i * 0.15, -1.2 - i * 0.06, -0.15),
    ),
  );

  const pointerWorldRef = useRef(new THREE.Vector3(999, 999, 0));
  const pointerActiveRef = useRef(false);
  const lastTrailSpawnPosRef = useRef(new THREE.Vector3(999, 999, 0));
  const lastClickRippleTimeRef = useRef(0);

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

  const trailRipplesRef = useRef<TrailRipple[]>(
    Array.from({ length: MAX_TRAIL_RIPPLES }, () => ({
      active: false,
      origin: new THREE.Vector3(),
      age: 0,
      duration: 1.0,
      isWake: false,
    })),
  );
  const nextTrailRippleIdxRef = useRef(0);

  // 10 sleek, classic top-down Koi proportions: flush rounded head -> broad shoulders -> graceful taper
  const segmentProfiles = useMemo(
    () => [
      { width: 0.27, height: 0.21, length: 0.26, metal: "titanium" as const },  // 0: Flush Rounded Head
      { width: 0.39, height: 0.28, length: 0.25, metal: "obsidian" as const }, // 1: Broad Koi Shoulders
      { width: 0.4, height: 0.29, length: 0.24, metal: "titanium" as const },  // 2: Upper Body
      { width: 0.35, height: 0.27, length: 0.23, metal: "titanium" as const }, // 3: Mid-Anterior
      { width: 0.29, height: 0.24, length: 0.22, metal: "obsidian" as const }, // 4: Mid Body
      { width: 0.24, height: 0.2, length: 0.21, metal: "obsidian" as const },  // 5: Mid-Posterior
      { width: 0.19, height: 0.17, length: 0.2, metal: "titanium" as const },  // 6: Taper 1
      { width: 0.15, height: 0.14, length: 0.19, metal: "titanium" as const }, // 7: Taper 2
      { width: 0.11, height: 0.11, length: 0.18, metal: "obsidian" as const }, // 8: Peduncle 1
      { width: 0.085, height: 0.085, length: 0.17, metal: "titanium" as const }, // 9: Peduncle 2
    ],
    [],
  );

  const geometries = useMemo(() => {
    const unitSegment = new RoundedBoxGeometry(1, 1, 1, 3, 0.24);
    // Flush sculpted Koi forehead cap (matches body bevel language, zero protruding ball)
    const headCap = new RoundedBoxGeometry(0.24, 0.24, 0.19, 4, 0.095);
    const pectoralFin = createSweptFinGeometry(0.84, 0.36, 0.34, 0.016);
    const pelvicFin = createSweptFinGeometry(0.46, 0.22, 0.22, 0.013);
    const dorsalFin = createSweptFinGeometry(0.72, 0.22, 0.3, 0.015);
    const caudalBlade = createSweptFinGeometry(1.02, 0.38, 0.36, 0.013);
    const rippleRing = new THREE.RingGeometry(0.95, 1.0, 36);
    return {
      unitSegment,
      headCap,
      pectoralFin,
      pelvicFin,
      dorsalFin,
      caudalBlade,
      rippleRing,
    };
  }, []);

  // Outer armor & fins stay 100% NON-emissive; ONLY the central core spine channel emits light!
  const materials = useMemo(() => {
    const brushedTitanium = new THREE.MeshStandardMaterial({
      color: "#cbd5e1",
      metalness: 0.85,
      roughness: 0.18,
      emissive: "#000000",
      emissiveIntensity: 0,
      envMapIntensity: 1.35,
    });
    const deepObsidian = new THREE.MeshStandardMaterial({
      color: "#1e3a5f",
      metalness: 0.68,
      roughness: 0.22,
      emissive: "#000000",
      emissiveIntensity: 0,
      envMapIntensity: 1.25,
    });
    // Lightweight translucent metallic-clearcoat fins (zero 2x GPU transmission pass!)
    const translucentSilverFin = new THREE.MeshPhysicalMaterial({
      color: "#60a5fa",
      metalness: 0.45,
      roughness: 0.14,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      emissive: "#000000",
      emissiveIntensity: 0,
      side: THREE.DoubleSide,
    });
    const coreSegments = Array.from(
      { length: BODY_SEGMENTS },
      () =>
        new THREE.MeshStandardMaterial({
          color: "#38bdf8",
          metalness: 0.2,
          roughness: 0.15,
          emissive: "#0284c7",
          emissiveIntensity: 0.55,
        }),
    );

    // Companion Koi palette: Cool Sakura Pearl + Deep Twilight Plum-Indigo + Sheer Blush Mist fins
    const compMoonstone = new THREE.MeshPhysicalMaterial({
      color: "#f4d5df",
      metalness: 0.28,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      iridescence: 0.55,
      emissive: "#000000",
      emissiveIntensity: 0,
      envMapIntensity: 1.35,
    });
    const compSapphire = new THREE.MeshStandardMaterial({
      color: "#3b234a",
      metalness: 0.42,
      roughness: 0.24,
      emissive: "#000000",
      emissiveIntensity: 0,
      envMapIntensity: 1.25,
    });
    const compGlacialFin = new THREE.MeshPhysicalMaterial({
      color: "#f9a8d4",
      metalness: 0.4,
      roughness: 0.14,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      emissive: "#000000",
      emissiveIntensity: 0,
      side: THREE.DoubleSide,
    });
    const compCoreSegments = Array.from(
      { length: BODY_SEGMENTS },
      () =>
        new THREE.MeshStandardMaterial({
          color: "#f472b6",
          metalness: 0.2,
          roughness: 0.15,
          emissive: "#db2777",
          emissiveIntensity: 0.55,
        }),
    );

    return {
      brushedTitanium,
      deepObsidian,
      translucentSilverFin,
      coreSegments,
      compMoonstone,
      compSapphire,
      compGlacialFin,
      compCoreSegments,
    };
  }, []);

  const dayTitaniumColor = useMemo(() => new THREE.Color("#cbd5e1"), []);
  const nightTitaniumColor = useMemo(() => new THREE.Color("#8ea3b8"), []);
  const dayObsidianColor = useMemo(() => new THREE.Color("#1e3a5f"), []);
  const nightObsidianColor = useMemo(() => new THREE.Color("#122642"), []);
  const dayFinColor = useMemo(() => new THREE.Color("#60a5fa"), []);
  const nightFinColor = useMemo(() => new THREE.Color("#93c5fd"), []);

  const dayCoreEmissive = useMemo(() => new THREE.Color("#0284c7"), []);
  const nightCoreEmissive = useMemo(() => new THREE.Color("#38bdf8"), []);
  const nightCorePulsePeak = useMemo(() => new THREE.Color("#bae6fd"), []);

  const dayCompMoonstoneColor = useMemo(() => new THREE.Color("#f4d5df"), []);
  const nightCompMoonstoneColor = useMemo(() => new THREE.Color("#c49cad"), []);
  const dayCompSapphireColor = useMemo(() => new THREE.Color("#3b234a"), []);
  const nightCompSapphireColor = useMemo(() => new THREE.Color("#261533"), []);
  const dayCompFinColor = useMemo(() => new THREE.Color("#f9a8d4"), []);
  const nightCompFinColor = useMemo(() => new THREE.Color("#fbcfe8"), []);
  const dayCompCoreEmissive = useMemo(() => new THREE.Color("#db2777"), []);
  const nightCompCoreEmissive = useMemo(() => new THREE.Color("#f472b6"), []);
  const nightCompCorePulsePeak = useMemo(() => new THREE.Color("#fbcfe8"), []);

  const dayRippleSilver = useMemo(() => new THREE.Color("#64748b"), []);
  const nightRippleAqua = useMemo(() => new THREE.Color("#38bdf8"), []);
  const dayRippleEmerald = useMemo(() => new THREE.Color("#0284c7"), []);
  const nightRippleEmerald = useMemo(() => new THREE.Color("#38bdf8"), []);

  const desiredTarget = useMemo(() => new THREE.Vector3(), []);
  const compDesiredTarget = useMemo(() => new THREE.Vector3(), []);
  const sepVec = useMemo(() => new THREE.Vector3(), []);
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

      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsed = performance.now() - downTime;
      if (moved > 10 || elapsed > 320) return;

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
      materials.compMoonstone.dispose();
      materials.compSapphire.dispose();
      materials.compGlacialFin.dispose();
      materials.compCoreSegments.forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame((state, rawDelta) => {
    if (!firedReadyRef.current) {
      firedReadyRef.current = true;
      onFirstFrame();
    }

    if (typeof document !== "undefined" && document.hidden) return;

    const dt = Math.min(rawDelta, 0.04);
    const t = state.clock.getElapsedTime();

    const targetNight = isDark ? 1 : 0;
    nightBlendRef.current +=
      (targetNight - nightBlendRef.current) * (1 - Math.exp(-dt * 4.5));
    const night = nightBlendRef.current;

    materials.brushedTitanium.color
      .copy(dayTitaniumColor)
      .lerp(nightTitaniumColor, night);
    materials.deepObsidian.color
      .copy(dayObsidianColor)
      .lerp(nightObsidianColor, night);
    materials.translucentSilverFin.color
      .copy(dayFinColor)
      .lerp(nightFinColor, night);
    materials.translucentSilverFin.opacity = THREE.MathUtils.lerp(0.78, 0.68, night);

    const sDiff = scrollProgressRef.current - smoothedScrollRef.current;
    const sStep = sDiff * (1 - Math.exp(-dt * 4.2));
    const maxSStep = dt * 0.55;
    smoothedScrollRef.current += Math.max(-maxSStep, Math.min(maxSStep, sStep));
    const p = smoothedScrollRef.current;

    const rawVel = THREE.MathUtils.clamp(scrollVelocityRef.current / 35, -1.4, 1.4);
    smoothedScrollVelRef.current +=
      (rawVel - smoothedScrollVelRef.current) * (1 - Math.exp(-dt * 5.5));
    const scrollVel = smoothedScrollVelRef.current;

    orbitClockRef.current += dt * 0.7;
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
      Math.cos(tau) * 0.26 - inMidJourney * 0.18,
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
        const curiosity = (1 - distToPointer / 2.6) * 0.56;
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

    const desiredBank = THREE.MathUtils.clamp(-turnRate * 0.16, -0.32, 0.32);
    bankAngleRef.current +=
      (desiredBank - bankAngleRef.current) * (1 - Math.exp(-dt * 5.0));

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
    headPos.z = THREE.MathUtils.clamp(headPos.z, -1.0, 0.55);

    const koiScale = isMobile ? 0.6 : isTablet ? 0.78 : 0.92;
    swimPhaseRef.current += dt * (3.5 + nextSpeed * 2.3);

    // Travelling neural bioluminescent wave down the 10 central core spine segments
    const dartGlowBoost = isDarting ? 1.3 : 1.0;
    let headPulse = 1;
    let midPulse = 1;
    let tailPulse = 1;

    for (let i = 0; i < BODY_SEGMENTS; i++) {
      const wave = 0.5 + 0.5 * Math.sin(t * 3.1 - i * 0.58);
      const sharpPulse = Math.pow(wave, 1.8);
      if (i === 1) headPulse = 0.75 + sharpPulse * 0.75;
      if (i === 5) midPulse = 0.75 + sharpPulse * 0.75;
      if (i === 9) tailPulse = 0.75 + sharpPulse * 0.75;

      const mat = materials.coreSegments[i];
      mat.emissive
        .copy(dayCoreEmissive)
        .lerp(nightCoreEmissive, night)
        .lerp(nightCorePulsePeak, night * sharpPulse * 0.6);
      mat.emissiveIntensity =
        THREE.MathUtils.lerp(0.65, 2.5 + sharpPulse * 2.1, night) *
        dartGlowBoost;
    }

    // Solve supple 12-joint articulated spine chain + fluid lateral S-wave
    const spineBase = spineBaseRef.current;
    const spineFinal = spineFinalRef.current;
    const jointSpacing = 0.175 * koiScale;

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
        (0.032 + Math.pow(tNorm, 1.55) * 0.24) *
        koiScale *
        (0.88 + Math.min(nextSpeed, 2.5) * 0.22);
      const waveOffset = Math.sin(swimPhaseRef.current - i * 0.56) * waveAmp;

      perpVec.set(-dirVec.y, dirVec.x, 0).normalize();
      spineFinal[i].copy(spineBase[i]).addScaledVector(perpVec, waveOffset);

      // Re-enforce exact segment link distance AFTER wave offset so tail segments can NEVER detach!
      dirVec.subVectors(spineFinal[i], spineFinal[i - 1]);
      const finalLen = dirVec.length();
      if (finalLen > 1e-4) {
        spineFinal[i]
          .copy(spineFinal[i - 1])
          .addScaledVector(dirVec.divideScalar(finalLen), jointSpacing);
      }
    }

    // 3 tight internal spine lights grazing the inner metal bevels
    if (coreLightHeadRef.current) {
      coreLightHeadRef.current.position.copy(spineFinal[1]);
      coreLightHeadRef.current.position.z += 0.12;
      coreLightHeadRef.current.intensity = night * 2.2 * headPulse * dartGlowBoost;
    }
    if (coreLightMidRef.current) {
      coreLightMidRef.current.position.copy(spineFinal[5]);
      coreLightMidRef.current.position.z += 0.1;
      coreLightMidRef.current.intensity = night * 2.0 * midPulse * dartGlowBoost;
    }
    if (coreLightTailRef.current) {
      coreLightTailRef.current.position.copy(spineFinal[9]);
      coreLightTailRef.current.position.z += 0.08;
      coreLightTailRef.current.intensity = night * 1.6 * tailPulse * dartGlowBoost;
    }

    // Co-planar swimming water-wake ripples trailing directly from the tail
    const tailTip = spineFinal[SPINE_JOINTS - 1];
    if (tailTip.distanceTo(lastWakePosRef.current) > 0.66) {
      lastWakePosRef.current.copy(tailTip);
      const idx = nextTrailRippleIdxRef.current;
      nextTrailRippleIdxRef.current = (idx + 1) % MAX_TRAIL_RIPPLES;
      const wake = trailRipplesRef.current[idx];
      wake.active = true;
      wake.origin.copy(tailTip);
      wake.origin.z = tailTip.z - 0.04;
      wake.age = 0;
      wake.duration = 1.3;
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

      const localBank = bankAngleRef.current * (1 - i * 0.05);
      rollQuat.setFromAxisAngle(forwardAxis, localBank);
      segQuat.multiply(rollQuat);

      // Anchor each segment at the exact midpoint between front & back joints so every link stays tightly interlocked
      segGroup.position.lerpVectors(front, back, 0.5);
      segGroup.quaternion.copy(segQuat);
      segGroup.scale.setScalar(koiScale);
    }

    const finFlutter = Math.sin(swimPhaseRef.current * 0.85);
    if (leftPectoralRef.current) {
      leftPectoralRef.current.rotation.z =
        -0.82 + finFlutter * 0.12 - bankAngleRef.current * 0.12;
      leftPectoralRef.current.rotation.y = 0.14 + finFlutter * 0.05;
    }
    if (rightPectoralRef.current) {
      rightPectoralRef.current.rotation.z =
        0.82 - finFlutter * 0.12 - bankAngleRef.current * 0.12;
      rightPectoralRef.current.rotation.y = -0.14 - finFlutter * 0.05;
    }
    if (leftPelvicRef.current) {
      leftPelvicRef.current.rotation.z =
        -0.78 + Math.cos(swimPhaseRef.current) * 0.1;
    }
    if (rightPelvicRef.current) {
      rightPelvicRef.current.rotation.z =
        0.78 - Math.cos(swimPhaseRef.current) * 0.1;
    }
    if (dorsalFinRef.current) {
      dorsalFinRef.current.rotation.x =
        Math.PI * 0.5 + Math.sin(swimPhaseRef.current - 1.1) * 0.14;
    }
    const tailSweep = Math.sin(swimPhaseRef.current - 5.4) * 0.34;
    if (tailGroupRef.current) {
      tailGroupRef.current.rotation.z = tailSweep;
    }

    // Companion Moonstone-Pearl & Sapphire-Blue Koi (runs ONLY when unlocked!)
    if (companionUnlocked) {
      const compScale = koiScale * 0.85;
      const compJointSpacing = 0.175 * compScale;

      // Smoothly glide in from the outer edge on unlock
      if (!prevCompanionUnlockedRef.current) {
        prevCompanionUnlockedRef.current = true;
        const enterX = anchorX + Math.max(viewport.width * 0.56, 3.0);
        const enterY = anchorY - 0.85;
        compHeadPosRef.current.set(enterX, enterY, -0.18);
        compHeadingAngleRef.current = Math.PI * 0.88;
        compHeadVelRef.current.set(-1.1, 0.35, 0);
        compBankAngleRef.current = 0;
        const cBase = compSpineBaseRef.current;
        const cFinal = compSpineFinalRef.current;
        for (let i = 0; i < SPINE_JOINTS; i++) {
          const px = enterX - Math.cos(compHeadingAngleRef.current) * i * compJointSpacing;
          const py = enterY - Math.sin(compHeadingAngleRef.current) * i * compJointSpacing;
          cBase[i].set(px, py, -0.18);
          cFinal[i].set(px, py, -0.18);
        }
      }

      materials.compMoonstone.color
        .copy(dayCompMoonstoneColor)
        .lerp(nightCompMoonstoneColor, night);
      materials.compSapphire.color
        .copy(dayCompSapphireColor)
        .lerp(nightCompSapphireColor, night);
      materials.compGlacialFin.color
        .copy(dayCompFinColor)
        .lerp(nightCompFinColor, night);
      materials.compGlacialFin.opacity = THREE.MathUtils.lerp(0.76, 0.68, night);

      // Phase-shifted twin Yin-Yang orbit around the same anchor
      const compTau = tau + Math.PI * 0.88;
      compDesiredTarget.set(
        anchorX + Math.sin(compTau) * (loopRx * 1.06),
        anchorY + Math.sin(compTau * 2) * (loopRy * 0.62),
        -Math.cos(compTau) * 0.28 - inMidJourney * 0.18 - 0.1,
      );

      if (isDarting) {
        compDesiredTarget.set(
          dartTargetRef.current.pos.x - 0.42,
          dartTargetRef.current.pos.y - 0.28,
          -0.12,
        );
      } else if (pointerActiveRef.current && !isMobile) {
        const distToPtr = compHeadPosRef.current.distanceTo(pointerWorldRef.current);
        if (distToPtr < 2.8) {
          const curiosity = (1 - distToPtr / 2.8) * 0.45;
          compDesiredTarget.lerp(pointerWorldRef.current, curiosity);
        }
      }

      // Gentle personal-space separation so the two Koi dance around each other without clipping
      sepVec.subVectors(compHeadPosRef.current, headPos);
      const sepDist = sepVec.length();
      if (sepDist < 0.9 && sepDist > 1e-4) {
        sepVec.divideScalar(sepDist);
        compDesiredTarget.addScaledVector(sepVec, (0.9 - sepDist) * 1.15);
      }

      const compHeadPos = compHeadPosRef.current;
      steerVec.subVectors(compDesiredTarget, compHeadPos);
      const compDist = steerVec.length();

      const compTargetHeading = Math.atan2(steerVec.y, steerVec.x);
      let compAngleDiff = compTargetHeading - compHeadingAngleRef.current;
      while (compAngleDiff > Math.PI) compAngleDiff -= Math.PI * 2;
      while (compAngleDiff < -Math.PI) compAngleDiff += Math.PI * 2;

      const compTurnResp = isDarting ? 4.4 : 2.8;
      const compMaxTurn = (isDarting ? 4.0 : 2.6) * dt;
      const compTurnDelta = THREE.MathUtils.clamp(
        compAngleDiff * compTurnResp * dt,
        -compMaxTurn,
        compMaxTurn,
      );
      compHeadingAngleRef.current += compTurnDelta;
      const compTurnRate = compTurnDelta / Math.max(dt, 1e-4);

      const compDesiredBank = THREE.MathUtils.clamp(-compTurnRate * 0.16, -0.32, 0.32);
      compBankAngleRef.current +=
        (compDesiredBank - compBankAngleRef.current) * (1 - Math.exp(-dt * 5.0));

      const compCruise = isMobile ? 1.0 : 1.32;
      const compDartBoost = isDarting
        ? THREE.MathUtils.clamp(compDist * 1.25, 0.35, 2.1)
        : 0;
      const compTargetSpeed =
        (compCruise + compDartBoost + scrollBoost) *
        THREE.MathUtils.clamp(0.48 + compDist * 0.55, 0.55, 1.85);

      const compCurrSpeed = compHeadVelRef.current.length();
      const compNextSpeed =
        compCurrSpeed + (compTargetSpeed - compCurrSpeed) * (1 - Math.exp(-dt * 4.5));

      compHeadVelRef.current.set(
        Math.cos(compHeadingAngleRef.current) * compNextSpeed,
        Math.sin(compHeadingAngleRef.current) * compNextSpeed,
        steerVec.z * 1.8,
      );
      compHeadPos.addScaledVector(compHeadVelRef.current, dt);
      compHeadPos.z = THREE.MathUtils.clamp(compHeadPos.z, -1.05, 0.45);

      compSwimPhaseRef.current += dt * (3.7 + compNextSpeed * 2.4);

      // Moonlit Ice-Blue travelling core line pulse
      let compHeadPulse = 1;
      let compMidPulse = 1;
      for (let i = 0; i < BODY_SEGMENTS; i++) {
        const wave = 0.5 + 0.5 * Math.sin(t * 3.3 - i * 0.58 + 1.4);
        const sharpPulse = Math.pow(wave, 1.8);
        if (i === 1) compHeadPulse = 0.75 + sharpPulse * 0.75;
        if (i === 5) compMidPulse = 0.75 + sharpPulse * 0.75;

        const mat = materials.compCoreSegments[i];
        mat.emissive
          .copy(dayCompCoreEmissive)
          .lerp(nightCompCoreEmissive, night)
          .lerp(nightCompCorePulsePeak, night * sharpPulse * 0.65);
        mat.emissiveIntensity =
          THREE.MathUtils.lerp(0.7, 2.6 + sharpPulse * 2.1, night) * dartGlowBoost;
      }

      const cBase = compSpineBaseRef.current;
      const cFinal = compSpineFinalRef.current;
      cBase[0].copy(compHeadPos);
      cFinal[0].copy(compHeadPos);

      for (let i = 1; i < SPINE_JOINTS; i++) {
        dirVec.subVectors(cBase[i], cBase[i - 1]);
        const len = dirVec.length();
        if (len < 1e-4) {
          dirVec.set(
            -Math.cos(compHeadingAngleRef.current),
            -Math.sin(compHeadingAngleRef.current),
            0,
          );
        } else {
          dirVec.divideScalar(len);
        }
        cBase[i].copy(cBase[i - 1]).addScaledVector(dirVec, compJointSpacing);

        const tNorm = i / (SPINE_JOINTS - 1);
        const waveAmp =
          (0.032 + Math.pow(tNorm, 1.55) * 0.24) *
          compScale *
          (0.88 + Math.min(compNextSpeed, 2.5) * 0.22);
        const waveOffset = Math.sin(compSwimPhaseRef.current - i * 0.56) * waveAmp;

        perpVec.set(-dirVec.y, dirVec.x, 0).normalize();
        cFinal[i].copy(cBase[i]).addScaledVector(perpVec, waveOffset);

        dirVec.subVectors(cFinal[i], cFinal[i - 1]);
        const finalLen = dirVec.length();
        if (finalLen > 1e-4) {
          cFinal[i]
            .copy(cFinal[i - 1])
            .addScaledVector(dirVec.divideScalar(finalLen), compJointSpacing);
        }
      }

      if (compLightHeadRef.current) {
        compLightHeadRef.current.position.copy(cFinal[1]);
        compLightHeadRef.current.position.z += 0.1;
        compLightHeadRef.current.intensity = night * 2.0 * compHeadPulse * dartGlowBoost;
      }
      if (compLightMidRef.current) {
        compLightMidRef.current.position.copy(cFinal[5]);
        compLightMidRef.current.position.z += 0.09;
        compLightMidRef.current.intensity = night * 1.75 * compMidPulse * dartGlowBoost;
      }

      const compTailTip = cFinal[SPINE_JOINTS - 1];
      if (compTailTip.distanceTo(compLastWakePosRef.current) > 0.86) {
        compLastWakePosRef.current.copy(compTailTip);
        const idx = nextTrailRippleIdxRef.current;
        nextTrailRippleIdxRef.current = (idx + 1) % MAX_TRAIL_RIPPLES;
        const wake = trailRipplesRef.current[idx];
        wake.active = true;
        wake.origin.copy(compTailTip);
        wake.origin.z = compTailTip.z - 0.04;
        wake.age = 0;
        wake.duration = 1.2;
        wake.isWake = false;
      }

      for (let i = 0; i < BODY_SEGMENTS; i++) {
        const segGroup = compSegmentRefs.current[i];
        if (!segGroup) continue;

        const front = cFinal[i];
        const back = cFinal[i + 1];
        dirVec.subVectors(front, back).normalize();

        perpVec.crossVectors(upVec, dirVec);
        if (perpVec.lengthSq() < 1e-5) perpVec.set(0, 1, 0);
        perpVec.normalize();
        realUpVec.crossVectors(dirVec, perpVec).normalize();

        lookMat.makeBasis(dirVec, perpVec, realUpVec);
        segQuat.setFromRotationMatrix(lookMat);

        const localBank = compBankAngleRef.current * (1 - i * 0.05);
        rollQuat.setFromAxisAngle(forwardAxis, localBank);
        segQuat.multiply(rollQuat);

        segGroup.position.lerpVectors(front, back, 0.5);
        segGroup.quaternion.copy(segQuat);
        segGroup.scale.setScalar(compScale);
      }

      const compFinFlutter = Math.sin(compSwimPhaseRef.current * 0.85);
      if (compLeftPectoralRef.current) {
        compLeftPectoralRef.current.rotation.z =
          -0.82 + compFinFlutter * 0.12 - compBankAngleRef.current * 0.12;
        compLeftPectoralRef.current.rotation.y = 0.14 + compFinFlutter * 0.05;
      }
      if (compRightPectoralRef.current) {
        compRightPectoralRef.current.rotation.z =
          0.82 - compFinFlutter * 0.12 - compBankAngleRef.current * 0.12;
        compRightPectoralRef.current.rotation.y = -0.14 - compFinFlutter * 0.05;
      }
      if (compLeftPelvicRef.current) {
        compLeftPelvicRef.current.rotation.z =
          -0.78 + Math.cos(compSwimPhaseRef.current) * 0.1;
      }
      if (compRightPelvicRef.current) {
        compRightPelvicRef.current.rotation.z =
          0.78 - Math.cos(compSwimPhaseRef.current) * 0.1;
      }
      if (compDorsalFinRef.current) {
        compDorsalFinRef.current.rotation.x =
          Math.PI * 0.5 + Math.sin(compSwimPhaseRef.current - 1.1) * 0.14;
      }
      const compTailSweep = Math.sin(compSwimPhaseRef.current - 5.4) * 0.34;
      if (compTailGroupRef.current) {
        compTailGroupRef.current.rotation.z = compTailSweep;
      }
    } else if (prevCompanionUnlockedRef.current) {
      prevCompanionUnlockedRef.current = false;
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
        const isEmerald = k === 0 || k === 2;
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
      const maxR = tr.isWake ? 0.76 : 0.54;
      const radius = 0.09 + (1 - Math.pow(1 - prog, 2)) * maxR;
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
        ? THREE.MathUtils.lerp(0.2, 0.3, night)
        : 0.2 + night * 0.16;
      mat.opacity = (1 - prog) * peakAlpha;
    }
  });

  return (
    <>
      <pointLight
        position={[-3, 3, 4]}
        intensity={isDark ? 0.32 : 0.85}
        color="#bae6fd"
      />

      {/* 3 Tight Internal Spine Core PointLights (Electric Ice-Cyan) */}
      <pointLight
        ref={coreLightHeadRef}
        color="#38bdf8"
        intensity={0}
        distance={2.3}
        decay={2.0}
      />
      <pointLight
        ref={coreLightMidRef}
        color="#0ea5e9"
        intensity={0}
        distance={2.2}
        decay={2.0}
      />
      <pointLight
        ref={coreLightTailRef}
        color="#7dd3fc"
        intensity={0}
        distance={2.0}
        decay={2.0}
      />

      {/* Sculptural 10-Segment Articulated Cube-Link Koi */}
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
              {/* Split Left & Right Chamfered Metal Shell Halves */}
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

              {/* Central Bioluminescent Core Spine Filament */}
              <mesh
                geometry={geometries.unitSegment}
                material={materials.coreSegments[idx]}
                position={[0, 0, 0]}
                scale={[prof.length * 1.24, prof.width * 0.14, prof.height * 1.08]}
              />

              {/* Flush Sculpted Koi Forehead & Subtle Lateral Eye-Line Accents */}
              {idx === 0 && (
                <>
                  <mesh
                    geometry={geometries.headCap}
                    material={materials.brushedTitanium}
                    position={[prof.length * 0.32, 0, 0]}
                    castShadow
                    receiveShadow
                  />
                  <mesh
                    geometry={geometries.unitSegment}
                    material={materials.coreSegments[0]}
                    position={[prof.length * 0.16, prof.width * 0.48, 0.025]}
                    scale={[0.085, 0.02, 0.024]}
                  />
                  <mesh
                    geometry={geometries.unitSegment}
                    material={materials.coreSegments[0]}
                    position={[prof.length * 0.16, -prof.width * 0.48, 0.025]}
                    scale={[0.085, 0.02, 0.024]}
                  />
                </>
              )}

              {idx === 1 && (
                <>
                  <mesh
                    ref={leftPectoralRef}
                    geometry={geometries.pectoralFin}
                    material={materials.translucentSilverFin}
                    position={[0.04, prof.width * 0.46, -0.04]}
                    rotation={[0.12, 0.14, -0.82]}
                    scale={[-1, 1, 1]}
                  />
                  <mesh
                    ref={rightPectoralRef}
                    geometry={geometries.pectoralFin}
                    material={materials.translucentSilverFin}
                    position={[0.04, -prof.width * 0.46, -0.04]}
                    rotation={[-0.12, -0.14, 0.82]}
                    scale={[-1, -1, 1]}
                  />
                </>
              )}

              {idx === 3 && (
                <mesh
                  ref={dorsalFinRef}
                  geometry={geometries.dorsalFin}
                  material={materials.translucentSilverFin}
                  position={[-0.04, 0, prof.height * 0.48]}
                  rotation={[Math.PI * 0.5, 0, 0]}
                  scale={[-1, -1, 1]}
                />
              )}

              {idx === 5 && (
                <>
                  <mesh
                    ref={leftPelvicRef}
                    geometry={geometries.pelvicFin}
                    material={materials.translucentSilverFin}
                    position={[0, prof.width * 0.44, -0.05]}
                    rotation={[0.08, 0.12, -0.78]}
                    scale={[-1, 1, 1]}
                  />
                  <mesh
                    ref={rightPelvicRef}
                    geometry={geometries.pelvicFin}
                    material={materials.translucentSilverFin}
                    position={[0, -prof.width * 0.44, -0.05]}
                    rotation={[-0.08, -0.12, 0.78]}
                    scale={[-1, -1, 1]}
                  />
                </>
              )}

              {idx === BODY_SEGMENTS - 1 && (
                <group ref={tailGroupRef} position={[-prof.length * 0.45, 0, 0]}>
                  <mesh
                    geometry={geometries.caudalBlade}
                    material={materials.translucentSilverFin}
                    rotation={[0.38, 0, -0.18]}
                    scale={[-1, 1, 1]}
                  />
                  <mesh
                    geometry={geometries.caudalBlade}
                    material={materials.translucentSilverFin}
                    rotation={[-0.38, 0, 0.18]}
                    scale={[-0.94, -0.94, 1]}
                  />
                </group>
              )}
            </group>
          );
        })}
      </group>

      {/* Companion Cool Sakura-Pearl & Twilight Plum-Indigo Koi (Secret 5-Tap Easter Egg) */}
      {companionUnlocked && (
        <>
          <pointLight
            ref={compLightHeadRef}
            color="#f472b6"
            intensity={0}
            distance={2.1}
            decay={2.0}
          />
          <pointLight
            ref={compLightMidRef}
            color="#fbcfe8"
            intensity={0}
            distance={2.0}
            decay={2.0}
          />

          <group>
            {segmentProfiles.map((prof, idx) => {
              const armorMaterial =
                prof.metal === "titanium"
                  ? materials.compMoonstone
                  : materials.compSapphire;
              const halfW = prof.width * 0.44;
              const channelOffset = prof.width * 0.265;

              return (
                <group
                  key={`comp-${idx}`}
                  ref={(el) => {
                    compSegmentRefs.current[idx] = el;
                  }}
                >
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

                  {/* Central Moonlit Ice-Blue Core Spine Filament */}
                  <mesh
                    geometry={geometries.unitSegment}
                    material={materials.compCoreSegments[idx]}
                    position={[0, 0, 0]}
                    scale={[prof.length * 1.24, prof.width * 0.14, prof.height * 1.08]}
                  />

                  {idx === 0 && (
                    <>
                      <mesh
                        geometry={geometries.headCap}
                        material={materials.compMoonstone}
                        position={[prof.length * 0.32, 0, 0]}
                        castShadow
                        receiveShadow
                      />
                      <mesh
                        geometry={geometries.unitSegment}
                        material={materials.compCoreSegments[0]}
                        position={[prof.length * 0.16, prof.width * 0.48, 0.025]}
                        scale={[0.085, 0.02, 0.024]}
                      />
                      <mesh
                        geometry={geometries.unitSegment}
                        material={materials.compCoreSegments[0]}
                        position={[prof.length * 0.16, -prof.width * 0.48, 0.025]}
                        scale={[0.085, 0.02, 0.024]}
                      />
                    </>
                  )}

                  {idx === 1 && (
                    <>
                      <mesh
                        ref={compLeftPectoralRef}
                        geometry={geometries.pectoralFin}
                        material={materials.compGlacialFin}
                        position={[0.04, prof.width * 0.46, -0.04]}
                        rotation={[0.12, 0.14, -0.82]}
                        scale={[-1, 1, 1]}
                      />
                      <mesh
                        ref={compRightPectoralRef}
                        geometry={geometries.pectoralFin}
                        material={materials.compGlacialFin}
                        position={[0.04, -prof.width * 0.46, -0.04]}
                        rotation={[-0.12, -0.14, 0.82]}
                        scale={[-1, -1, 1]}
                      />
                    </>
                  )}

                  {idx === 3 && (
                    <mesh
                      ref={compDorsalFinRef}
                      geometry={geometries.dorsalFin}
                      material={materials.compGlacialFin}
                      position={[-0.04, 0, prof.height * 0.48]}
                      rotation={[Math.PI * 0.5, 0, 0]}
                      scale={[-1, -1, 1]}
                    />
                  )}

                  {idx === 5 && (
                    <>
                      <mesh
                        ref={compLeftPelvicRef}
                        geometry={geometries.pelvicFin}
                        material={materials.compGlacialFin}
                        position={[0, prof.width * 0.44, -0.05]}
                        rotation={[0.08, 0.12, -0.78]}
                        scale={[-1, 1, 1]}
                      />
                      <mesh
                        ref={compRightPelvicRef}
                        geometry={geometries.pelvicFin}
                        material={materials.compGlacialFin}
                        position={[0, -prof.width * 0.44, -0.05]}
                        rotation={[-0.08, -0.12, 0.78]}
                        scale={[-1, -1, 1]}
                      />
                    </>
                  )}

                  {idx === BODY_SEGMENTS - 1 && (
                    <group ref={compTailGroupRef} position={[-prof.length * 0.45, 0, 0]}>
                      <mesh
                        geometry={geometries.caudalBlade}
                        material={materials.compGlacialFin}
                        rotation={[0.38, 0, -0.18]}
                        scale={[-1, 1, 1]}
                      />
                      <mesh
                        geometry={geometries.caudalBlade}
                        material={materials.compGlacialFin}
                        rotation={[-0.38, 0, 0.18]}
                        scale={[-0.94, -0.94, 1]}
                      />
                    </group>
                  )}
                </group>
              );
            })}
          </group>
        </>
      )}

      {/* Subtle Water-Ripple Rings */}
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
                color="#0284c7"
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
