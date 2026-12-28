"use client";

import {
  Component,
  type ReactNode,
  useEffect,
  useState,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { KoiScene } from "./scenes/KoiScene";

interface CubeStrandCanvasProps {
  isDark?: boolean;
  companionUnlocked?: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  scrollVelocityRef: React.MutableRefObject<number>;
  onReady: () => void;
}

function StudioLightingAndEnv({
  isDark,
  enableShadows,
}: {
  isDark: boolean;
  enableShadows: boolean;
}) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    const prevEnv = scene.environment;
    scene.environment = envRT.texture;
    return () => {
      scene.environment = prevEnv;
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  // In Night Mode, keep external ambient light very low so the Koi's central core line owns the illumination
  useEffect(() => {
    scene.environmentIntensity = isDark ? 0.32 : 1.15;
  }, [isDark, scene]);

  return (
    <>
      <ambientLight
        intensity={isDark ? 0.12 : 0.42}
        color={isDark ? "#93c5fd" : "#e8eeeb"}
      />
      <directionalLight
        position={[5, 8, 6]}
        intensity={isDark ? 0.48 : 1.65}
        color={isDark ? "#bae6fd" : "#ffffff"}
        castShadow={enableShadows}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-6, -3, 4]}
        intensity={isDark ? 0.22 : 0.45}
        color={isDark ? "#34d399" : "#94a3b8"}
      />
    </>
  );
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode; onFallback: () => void },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode; onFallback: () => void }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onFallback();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export function CubeStrandCanvas({
  isDark = false,
  companionUnlocked = false,
  scrollProgressRef,
  scrollVelocityRef,
  onReady,
}: CubeStrandCanvasProps) {
  const [webglAvailable, setWebglAvailable] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  useEffect(() => {
    setIsMobileViewport(window.innerWidth < 640);
    const onResize = () => setIsMobileViewport(window.innerWidth < 640);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) {
        setWebglAvailable(false);
        onReady();
      }
    } catch {
      setWebglAvailable(false);
      onReady();
    }
  }, [onReady]);

  if (!webglAvailable) {
    return null;
  }

  return (
    <div
      data-testid="cube-strand-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10"
    >
      <CanvasErrorBoundary onFallback={onReady}>
        <Canvas
          shadows={!isMobileViewport}
          dpr={isMobileViewport ? [1, 1.25] : [1, 1.5]}
          camera={{ position: [0, 0, 7.6], fov: 36 }}
          gl={{
            antialias: !isMobileViewport,
            alpha: true,
            powerPreference: "high-performance",
          }}
        >
          <StudioLightingAndEnv
            isDark={isDark}
            enableShadows={!isMobileViewport}
          />
          <KoiScene
            isDark={isDark}
            companionUnlocked={companionUnlocked}
            scrollProgressRef={scrollProgressRef}
            scrollVelocityRef={scrollVelocityRef}
            onFirstFrame={onReady}
          />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
