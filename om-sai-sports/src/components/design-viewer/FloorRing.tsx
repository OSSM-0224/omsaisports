"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import * as THREE from "three";
import { STAGE_CONFIG, STAGE_THEME, type Theme } from "./config";

type Props = {
  madeFor: string;
  theme: Theme;
  reducedMotion: boolean;
  compact: boolean;
};

const TEXTURE_SIZE = 1024;

/** Circular ground typography baked into one texture and mapped onto a 3D plane. */
function createRingTexture(label: string, ringColor: string, shadowColor: string) {
  const canvas = document.createElement("canvas");
  canvas.width = TEXTURE_SIZE;
  canvas.height = TEXTURE_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  const center = TEXTURE_SIZE / 2;
  const radius = center * 0.72;

  ctx.clearRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  // Soft contact shadow keeps the jersey visually grounded without a stand.
  const shadow = ctx.createRadialGradient(
    center,
    center,
    center * 0.1,
    center,
    center,
    center * 0.82,
  );
  shadow.addColorStop(0, shadowColor);
  shadow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = shadow;
  ctx.fillRect(0, 0, TEXTURE_SIZE, TEXTURE_SIZE);

  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const characters = Array.from(label.repeat(2));
  const step = (Math.PI * 2) / characters.length;
  ctx.font = `600 26px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ringColor;
  ctx.globalAlpha = 0.62;

  characters.forEach((character, index) => {
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(-Math.PI / 2 + index * step);
    ctx.translate(0, -radius);
    ctx.fillText(character, 0, 0);
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

export default function FloorRing({ madeFor, theme, reducedMotion, compact }: Props) {
  const mesh = useRef<THREE.Mesh>(null);
  const colors = STAGE_THEME[theme];
  const label = `OM SAI SPORTS • JERSEY MAKERS SINCE 2000 • MADE FOR ${madeFor.toUpperCase()} • `;

  const texture = useMemo(
    () => createRingTexture(label, colors.ring, colors.shadow),
    [label, colors.ring, colors.shadow],
  );

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    if (reducedMotion || !mesh.current) return;
    mesh.current.rotation.z = (mesh.current.rotation.z + delta * 0.08) % (Math.PI * 2);
  });

  return (
    <>
      <mesh
        ref={mesh}
        position={[0, STAGE_CONFIG.ring.y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        renderOrder={-1}
      >
        <planeGeometry args={[STAGE_CONFIG.ring.size, STAGE_CONFIG.ring.size]} />
        <meshBasicMaterial
          map={texture}
          transparent
          depthWrite={false}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Phones get a soft contact shadow sized to the plinth. A directional
          shadow catcher showed up as a dark slanted slab beside the ring, so
          the compact stage uses drei's blurred contact pass instead. */}
      {compact ? (
        <ContactShadows
          position={[0, STAGE_CONFIG.ring.y + 0.01, 0]}
          scale={STAGE_CONFIG.ring.size * 0.72}
          opacity={theme === "dark" ? 0.5 : 0.32}
          blur={2.6}
          far={2.2}
          resolution={512}
          color="#000000"
          frames={reducedMotion ? 1 : Infinity}
        />
      ) : (
        <mesh
          position={[0, STAGE_CONFIG.ring.y + 0.004, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry
            args={[STAGE_CONFIG.ring.size * 0.92, STAGE_CONFIG.ring.size * 0.92]}
          />
          <shadowMaterial
            transparent
            depthWrite={false}
            opacity={theme === "dark" ? 0.4 : 0.16}
          />
        </mesh>
      )}
    </>
  );
}
