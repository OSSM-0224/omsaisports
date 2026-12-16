"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Environment, OrbitControls } from "@react-three/drei";
import TemplateJersey from "../../components/TemplateJersey";
import type { JerseyDesign } from "../../lib/designs";
import type { SpinState } from "../../lib/spin";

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

export default function AdminJerseyPreview({
  imageUrl,
  model = "collar",
  collarColor = "#ffffff",
  sleeveColor = "#ffffff",
  title = "Preview",
}: Props) {
  // Keep the model static and let OrbitControls own interaction/rotation so
  // the camera and model never fight each other.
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
      <div className="admin-preview-empty" aria-label="No preview image">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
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
    <div className="admin-preview-canvas" aria-label="3D jersey preview">
      <Canvas
        camera={{ position: [0, 0.25, 7.2], fov: 32, near: 0.1, far: 30 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={0.72} />
        <directionalLight position={[3.5, 4.5, 5]} intensity={1.25} color="#fff7f0" />
        <directionalLight position={[-4, 2.5, -3.5]} intensity={0.75} color="#ffe1cc" />
        <Suspense fallback={<Loading />}>
          <Environment preset="city" />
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
          <ContactShadows
            position={[0, -1.55, 0]}
            opacity={0.28}
            scale={7}
            blur={2.4}
            far={3.2}
          />
        </Suspense>
        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={false}
          autoRotate
          autoRotateSpeed={0.9}
          minPolarAngle={Math.PI / 2.35}
          maxPolarAngle={Math.PI / 1.85}
          target={[0, 0.1, 0]}
        />
      </Canvas>
    </div>
  );
}
