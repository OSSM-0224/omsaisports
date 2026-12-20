"use client";

import { Suspense, memo, useEffect, useMemo, useRef } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import TemplateJersey from "../../components/TemplateJersey";
import type { JerseyDesign } from "../../lib/designs";
import type { SpinState } from "../../lib/spin";
import styles from "./Admin.module.scss";

type Props = {
  imageUrl?: string;
  model?: "collar" | "round";
  collarColor?: string;
  sleeveColor?: string;
  title?: string;
};

function Loading() {
  return (
    <mesh>
      <sphereGeometry args={[0.18, 16, 16]} />
      <meshBasicMaterial color="#ff6a13" wireframe />
    </mesh>
  );
}

// Renders once when props change (frameloop="demand"), not every frame.
function InvalidateOnChange({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return null;
}

function AdminJerseyPreview({
  imageUrl,
  model = "collar",
  collarColor = "#ffffff",
  sleeveColor = "#ffffff",
  title = "Preview",
}: Props) {
  // Static refs: no model auto-spin fighting controls (main lag/jank source).
  const spinRef = useRef<SpinState>({
    yaw: 0,
    pitch: 0,
    velocity: 0,
    dragging: false,
    pointerX: 0,
    pointerY: 0,
  });
  const introRef = useRef(1);

  const design: JerseyDesign = useMemo(
    () => ({
      id: "admin-preview",
      title: title || "Preview",
      category: "custom",
      thumb: imageUrl || "",
      image: imageUrl || undefined,
      accent: collarColor,
      collarColor,
      sleeveColor,
      model,
    }),
    [imageUrl, model, collarColor, sleeveColor, title],
  );

  if (!imageUrl) {
    return (
      <div className={styles["admin-preview-empty"]} aria-label="No preview image">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M16 6l2 1 3 5-3 2-1-1v7H7v-7l-1 1-3-2 3-5 2-1 2 1h6l2-1Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
        <p>Upload a design image to see the 3D preview here.</p>
      </div>
    );
  }

  return (
    <div className={styles["admin-preview-canvas"]} aria-label="3D jersey preview">
      <Canvas
        camera={{ position: [0, 0.25, 7.2], fov: 32, near: 0.1, far: 30 }}
        dpr={[1, 1.25]}
        frameloop="demand"
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <InvalidateOnChange deps={[imageUrl, model, collarColor, sleeveColor, title]} />
        <ambientLight intensity={0.8} />
        <directionalLight position={[3.5, 4.5, 5]} intensity={1.2} color="#fff7f0" />
        <directionalLight position={[-4, 2.5, -3.5]} intensity={0.65} color="#ffe1cc" />
        <Suspense fallback={<Loading />}>
          <TemplateJersey
            design={design}
            start
            autoRotate={false}
            spinRef={spinRef}
            introRef={introRef}
            reducedMotion
            baseX={0}
            baseY={-0.12}
            onLoaded={() => {}}
          />
        </Suspense>
        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={false}
          enableDamping
          dampingFactor={0.08}
          minPolarAngle={Math.PI / 2.35}
          maxPolarAngle={Math.PI / 1.85}
          target={[0, 0.1, 0]}
        />
      </Canvas>
    </div>
  );
}

export default memo(AdminJerseyPreview);
