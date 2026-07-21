"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, OrbitControls, useGLTF } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Suspense, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { GalleryWorkspace } from "../workspace";

gsap.registerPlugin(ScrollTrigger);

function CameraModel({
  progress,
  apertureRef,
}: {
  progress: React.MutableRefObject<number>;
  apertureRef: React.RefObject<HTMLDivElement | null>;
}) {
  const group = useRef<THREE.Group>(null);
  const camera = useThree((state) => state.camera as THREE.PerspectiveCamera);
  const { scene } = useGLTF("/models/camera/Camera_01_1k.gltf");

  useFrame(() => {
    if (!group.current) return;
    const t = progress.current;
    apertureRef.current?.style.setProperty("--demo-progress", String(t));
    camera.position.z = THREE.MathUtils.lerp(5.5, 2.4, t);
    camera.fov = THREE.MathUtils.lerp(30, 20, t);
    camera.updateProjectionMatrix();
    group.current.rotation.y = THREE.MathUtils.lerp(-0.35, 0.18, t);
    group.current.rotation.x = THREE.MathUtils.lerp(0.08, -0.12, t);
    group.current.position.y = THREE.MathUtils.lerp(-0.35, 0.05, t);
    group.current.position.z = THREE.MathUtils.lerp(0, 1.25, t);
    const scale = THREE.MathUtils.lerp(7, 20, t);
    group.current.scale.setScalar(scale);
  });

  return <primitive ref={group} object={scene} />;
}

function CameraScene({
  progress,
  apertureRef,
}: {
  progress: React.MutableRefObject<number>;
  apertureRef: React.RefObject<HTMLDivElement | null>;
}) {
  return <Canvas className="camera-renderer" fallback={<CameraFallback />} camera={{ position: [0, 0.15, 5.5], fov: 30 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
    <ambientLight intensity={1.5} />
    <directionalLight position={[3, 4, 4]} intensity={3.2} color="#fff4dd" />
    <directionalLight position={[-4, 1, 2]} intensity={1.4} color="#d7e5dc" />
    <Suspense fallback={null}>
      <CameraModel progress={progress} apertureRef={apertureRef} />
    </Suspense>
    <Environment preset="studio" />
    <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
  </Canvas>;
}

function CameraFallback() {
  return <div className="camera-fallback" aria-hidden="true" />;
}

export function DemoExperience() {
  const sceneRef = useRef<HTMLElement>(null);
  const apertureRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);

  useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (!scene || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.to(progress, {
        current: 1,
        ease: "none",
        scrollTrigger: { trigger: scene, start: "top top", end: "bottom bottom", scrub: true },
      });
    }, scene);
    return () => ctx.revert();
  }, []);

  return <main className="demo-experience">
    <section className="camera-scroll-scene" ref={sceneRef} aria-label="Interactive camera demo">
      <div className="camera-scene-sticky">
        <div className="camera-scene-copy"><p className="landing-kicker">A closer look</p><h1>From camera to client.</h1><p>Scroll to see how a careful hand-off becomes a calm digital workspace.</p></div>
        <a className="button camera-continue" href="#demo-workspace">
          Explore the workspace <span aria-hidden="true">↓</span>
        </a>
        <div className="camera-canvas">
          <CameraFallback />
          <CameraScene progress={progress} apertureRef={apertureRef} />
        </div>
        <div className="camera-aperture" ref={apertureRef} aria-hidden="true" />
        <div className="camera-scene-hint">Scroll to explore <span aria-hidden="true">↓</span></div>
      </div>
    </section>
    <section className="demo-workspace" id="demo-workspace" aria-label="Photoflow demo workspace"><GalleryWorkspace /></section>
  </main>;
}

useGLTF.preload("/models/camera/Camera_01_1k.gltf");
