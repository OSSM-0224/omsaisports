"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { JerseyDesign } from "../lib/designs";
import { loadDesignTexture } from "../lib/designTextures";
import type { SpinState } from "../lib/spin";
import {
  DEFAULT_COLLAR_COLOR,
  getShowcaseColors,
  type ShowcaseColors,
} from "../lib/showcaseSettings";

// The Blender-authored templates. "collar" is the default (current production model).
// "round" uses the round-neck jersey template.
export const JERSEY_MODEL_OPTIONS = [
  { key: "collar", label: "Collar neck", url: "/models/3D%20Mockup%20normal%20sleeves%20animation.glb" },
  { key: "round", label: "Round neck", url: "/models/roundNeckJersey.glb" },
] as const;

export type JerseyModelKey = (typeof JERSEY_MODEL_OPTIONS)[number]["key"];

export function resolveJerseyModelUrl(model?: string) {
  return JERSEY_MODEL_OPTIONS.find((option) => option.key === model)?.url ?? JERSEY_MODEL_OPTIONS[0].url;
}

const MODEL_HEIGHT = 3.3;
// The fabric can be split across more than one mesh (body, placket, ...).
// Every material with one of these names receives the active design texture.
const FABRIC_MATERIALS = ["Main Design", "JerseyFabric", "Front"];

// Only preload the default template. The round-neck GLB is loaded on demand by
// `useGLTF(modelUrl)` below, so collar-neck designs don't pay for both models.
useGLTF.preload(JERSEY_MODEL_OPTIONS[0].url);

type TemplateJerseyProps = {
  design: JerseyDesign;
  start: boolean;
  autoRotate: boolean;
  spinRef: RefObject<SpinState>;
  introRef: RefObject<number>;
  reducedMotion: boolean;
  baseX: number;
  baseY: number;
  onLoaded: () => void;
};

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function findMaterial(
  scene: THREE.Object3D,
  meshNames: string[],
  materialNames: string[],
): THREE.MeshStandardMaterial | null {
  const matches: THREE.Mesh[] = [];

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (meshNames.includes(object.name)) matches.push(object);
  });

  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (materials.some((material) => materialNames.includes(material.name))) matches.push(object);
  });

  for (const mesh of matches) {
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const named = materials.find(
      (material) =>
        material instanceof THREE.MeshStandardMaterial && materialNames.includes(material.name),
    );
    const fallback = materials.find((material) => material instanceof THREE.MeshStandardMaterial);
    const picked = named ?? fallback;
    if (picked instanceof THREE.MeshStandardMaterial) return picked;
  }
  return null;
}

/**
 * One reusable GLB for every design. The cached scene is cloned, its materials
 * are cloned per mount, and the active design is applied by swapping the fabric
 * texture and the trim colour. No per-design model files and no Blender step.
 */
export default function TemplateJersey({
  design,
  start,
  autoRotate,
  spinRef,
  introRef,
  reducedMotion,
  baseX,
  baseY,
  onLoaded,
}: TemplateJerseyProps) {
  const group = useRef<THREE.Group>(null);
  const pivot = useRef<THREE.Group>(null);
  const announced = useRef(false);
  const fabricMaterials = useRef<THREE.MeshStandardMaterial[]>([]);
  const trimMaterial = useRef<THREE.MeshStandardMaterial | null>(null);
  const collarMaterial = useRef<THREE.MeshStandardMaterial | null>(null);
  const placketMaterial = useRef<THREE.MeshStandardMaterial | null>(null);
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());

  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [ready, setReady] = useState(false);
  const [showcaseColors, setShowcaseColors] = useState<ShowcaseColors | null>(null);

  useEffect(() => {
    getShowcaseColors().then(setShowcaseColors);
  }, []);

  const modelUrl = resolveJerseyModelUrl(design.model);
  const { scene: sourceScene } = useGLTF(modelUrl);
  const scene = useMemo(() => sourceScene.clone(true), [sourceScene]);

  const model = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    return { center, scale: MODEL_HEIGHT / Math.max(size.y, 0.0001) };
  }, [scene]);

  useLayoutEffect(() => {
    const owned: THREE.Material[] = [];
    const fabrics: THREE.MeshStandardMaterial[] = [];
    const allStandard: THREE.MeshStandardMaterial[] = [];

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      // Let the jersey cast and receive shadows so sleeves, collar and panels
      // separate with real light instead of reading as one flat silhouette.
      object.castShadow = true;
      object.receiveShadow = true;
      const original = object.material;
      const list = Array.isArray(original) ? original : [original];
      const clones = list.map((material) => {
        const clone = material.clone();
        owned.push(clone);
        if (clone instanceof THREE.MeshStandardMaterial) {
          allStandard.push(clone);
          if (object.name === "MainJersey" || FABRIC_MATERIALS.includes(clone.name)) {
            fabrics.push(clone);
          }
        }
        return clone;
      });
      object.material = Array.isArray(original) ? clones : clones[0];
    });

    // Fallback for models with different material names (e.g. round-neck template):
    // apply to all standard materials so the design texture still shows.
    const targets = fabrics.length > 0 ? fabrics : allStandard;
    fabricMaterials.current = targets;

    // The GLB ships with a baked texture on the fabric. Drop it so that
    // artwork never flashes before the active design texture is ready.
    for (const fabric of targets) {
      fabric.map = null;
      fabric.needsUpdate = true;
    }

    trimMaterial.current = findMaterial(
      scene,
      ["EndSleeves"],
      // "Sleeve Colour" is the sleeve material name in the round-neck template.
      ["Sleeve End Colour", "SleeveTrim", "Sleeve Colour"],
    );
    collarMaterial.current = findMaterial(
      scene,
      ["CollarTrim"],
      ["Collar Colour", "CollarTrim"],
    );
    placketMaterial.current = findMaterial(scene, ["Placket"], ["Placket"]);

    return () => {
      for (const material of owned) material.dispose();
      fabricMaterials.current = [];
      trimMaterial.current = null;
      collarMaterial.current = null;
      placketMaterial.current = null;
    };
  }, [scene]);

  useEffect(() => {
    let active = true;
    setTexture(null);
    setReady(false);

    if (!design.image) {
      setReady(true);
      return () => {
        active = false;
      };
    }

    loadDesignTexture(design.image, Math.min(8, anisotropy))
      .then((next) => {
        if (!active) return;
        setTexture(next);
        setReady(true);
      })
      .catch(() => {
        if (!active) return;
        setTexture(null);
        setReady(true);
      });

    return () => {
      active = false;
    };
  }, [design.image, anisotropy]);

  useLayoutEffect(() => {
    // While the active texture loads, tint the fabric with the design accent
    // instead of leaving the GLB's baked artwork (or plain white) on screen.
    const loadingColor = design.accent || design.colors?.[0] || "#9a9a9a";

    for (const fabric of fabricMaterials.current) {
      fabric.map = texture ?? null;
      fabric.color.set(texture ? "#ffffff" : loadingColor);
      fabric.needsUpdate = true;
    }

    // Per-design overrides win; otherwise sleeves follow the accent and the
    // collar/placket use the colours from public/designs/settings.json. The
    // placket inherits the collar unless it has been assigned its own colour.
    const trim = trimMaterial.current;
    if (trim) {
      trim.color.set(design.sleeveColor || design.accent || "#ff5a24");
      trim.needsUpdate = true;
    }

    const collar = collarMaterial.current;
    if (collar) {
      collar.color.set(
        design.collarColor || showcaseColors?.collarColor || DEFAULT_COLLAR_COLOR,
      );
      collar.needsUpdate = true;
    }

    const placket = placketMaterial.current;
    if (placket) {
      placket.color.set(
        design.placketColor ||
          design.collarColor ||
          showcaseColors?.placketColor ||
          DEFAULT_COLLAR_COLOR,
      );
      placket.needsUpdate = true;
    }
  }, [
    texture,
    design.accent,
    design.colors,
    design.sleeveColor,
    design.collarColor,
    design.placketColor,
    showcaseColors,
  ]);

  useEffect(() => {
    announced.current = false;
  }, [modelUrl, design.id]);

  useEffect(() => {
    if (!ready || announced.current) return;
    announced.current = true;
    onLoaded();
  }, [ready, onLoaded, modelUrl, design.id]);

  useFrame((state, delta) => {
    const modelGroup = group.current;
    if (!modelGroup) return;

    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const motion = reducedMotion ? 0 : 1;
    const current = spinRef.current;

    introRef.current = reducedMotion
      ? 1
      : THREE.MathUtils.damp(introRef.current, start ? 1 : 0, 1.8, dt);

    const eased = easeOutCubic(introRef.current);

    if (!current.dragging) {
      if (autoRotate) current.yaw += dt * 0.3 * motion;
      current.yaw += current.velocity * dt;
      current.velocity = THREE.MathUtils.damp(current.velocity, 0, 2.2, dt);
    }

    const bob = Math.sin(time * 1.15) * 0.12 * motion * eased;
    const idlePitch = Math.sin(time * 0.6 + 0.8) * 0.038 * motion * eased;
    const idleRoll = Math.sin(time * 0.8) * 0.085 * motion * eased;
    const idleYaw = Math.sin(time * 0.5) * 0.06 * motion * eased;

    modelGroup.position.set(baseX, baseY + (1 - eased) * -1.35 + bob, 0);
    modelGroup.rotation.y = THREE.MathUtils.damp(
      modelGroup.rotation.y,
      current.yaw + (1 - eased) * -0.9 + idleYaw,
      7,
      dt,
    );
    modelGroup.rotation.x = THREE.MathUtils.damp(
      modelGroup.rotation.x,
      current.pitch + (1 - eased) * 0.5 + (reducedMotion ? 0 : current.pointerY * 0.13 + idlePitch),
      5,
      dt,
    );
    modelGroup.rotation.z = THREE.MathUtils.damp(
      modelGroup.rotation.z,
      reducedMotion ? 0 : current.pointerX * 0.095 + idleRoll,
      5,
      dt,
    );

    const targetScale = 0.92 + eased * 0.08;
    modelGroup.scale.setScalar(THREE.MathUtils.damp(modelGroup.scale.x, targetScale, 6, dt));

    const pivotGroup = pivot.current;
    if (pivotGroup) {
      const targetX = THREE.MathUtils.clamp(current.pointerY * 0.09, -0.2, 0.2);
      const targetZ = THREE.MathUtils.clamp(
        -current.velocity * 0.032 - current.pointerX * 0.06,
        -0.3,
        0.3,
      );
      pivotGroup.rotation.x = THREE.MathUtils.damp(pivotGroup.rotation.x, targetX * motion * eased, 6, dt);
      pivotGroup.rotation.z = THREE.MathUtils.damp(pivotGroup.rotation.z, targetZ * motion * eased, 6, dt);
    }
  });

  return (
    <group ref={group} position={[baseX, baseY, 0]}>
      <group ref={pivot} position={[0, MODEL_HEIGHT / 2, 0]}>
        <group position={[0, -MODEL_HEIGHT / 2, 0]}>
          <group
            scale={model.scale}
            position={[
              -model.center.x * model.scale,
              -model.center.y * model.scale,
              -model.center.z * model.scale,
            ]}
          >
            <primitive object={scene} dispose={null} />
          </group>
        </group>
      </group>
    </group>
  );
}
