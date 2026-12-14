import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { MOVIES, type Movie } from '../data/tfiData';
import {
  createHeroWordmarkTexture,
  disposeAllPosterTextures,
  getPosterTexture,
} from '../utils/posterTexture';

export interface ScrollChoreographyState {
  progress: number;
  mouseX: number;
  mouseY: number;
  activeEraIndex: number;
}

export interface HoverAnchor {
  x: number;
  y: number;
  visible: boolean;
}

interface Home3DCanvasProps {
  movies?: Movie[];
  scrollStateRef: MutableRefObject<ScrollChoreographyState>;
  hoverAnchorRef: MutableRefObject<HoverAnchor>;
  onHoverMovie?: (movie: Movie | null) => void;
  onSelectMovie?: (movie: Movie) => void;
}

const POSTER_COUNT = 24;
const CARD_W = 1.72;
const CARD_H = 2.32;
const CARD_RADIUS = 0.085;

// Desktop camera sits at Z = 12; mobile (< 768px) scales back to Z = 16.
// TELUGU CINEMA hero text sits at Z = +3.2.
// All unhovered Scene 1 cards strictly drift FORWARD from Z = -24 to Z = +2.2 (ALWAYS behind TELUGU CINEMA).
// Only the actively HOVERED card pops forward to Z = +5.0 (in front of TELUGU CINEMA) with a crimson rim glow.
const DESKTOP_CAMERA_Z = 12;
const MOBILE_CAMERA_Z = 16;
const HERO_TEXT_Z = 3.2;
const TUNNEL_MIN_Z = -24;
const TUNNEL_MAX_Z = 2.2;
const TUNNEL_SPAN = TUNNEL_MAX_Z - TUNNEL_MIN_Z;

// Pre-allocated scratch helpers (zero GC in useFrame)
const _targetPos = new THREE.Vector3();
const _targetRot = new THREE.Euler();
const _targetScale = new THREE.Vector3();
const _anchorWorld = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createRoundedPlaneGeometry(width: number, height: number, radius: number): THREE.ShapeGeometry {
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geometry = new THREE.ShapeGeometry(shape, 10);
  const pos = geometry.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uvs[i * 2] = (x + hw) / width;
    uvs[i * 2 + 1] = (y + hh) / height;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geometry;
}

interface PosterMeta {
  index: number;
  movieIndex: number;
  movie: Movie;
  tunnelAngle: number;
  tunnelRadius: number;
  tunnelInitialZ: number;
  tunnelSpeed: number;
  tiltZ: number;
  galaxyX: number;
  galaxyY: number;
  galaxyZ: number;
  galaxyRotY: number;
  galaxyRotZ: number;
  floatPhase: number;
}

function createPosterMetadata(coreMovies: Movie[]): PosterMeta[] {
  const items: PosterMeta[] = [];
  for (let i = 0; i < POSTER_COUNT; i++) {
    const goldenAngle = i * 2.399963229728653;
    const radiusTier = 2.0 + (i % 5) * 0.85;
    const tunnelInitialZ = TUNNEL_MIN_Z + (i / POSTER_COUNT) * TUNNEL_SPAN;

    const gx = 0.6 + Math.cos(goldenAngle) * (2.6 + (i % 4) * 0.95);
    const gy = Math.sin(goldenAngle * 1.3) * (2.5 + ((i * 3) % 4) * 0.45);
    const gz = -7.5 + ((i * 11) % 24) * 0.44;

    const movieIndex = i % coreMovies.length;
    items.push({
      index: i,
      movieIndex,
      movie: coreMovies[movieIndex],
      tunnelAngle: goldenAngle,
      tunnelRadius: radiusTier,
      tunnelInitialZ,
      tunnelSpeed: 1.45 + (i % 4) * 0.14,
      tiltZ: ((i % 7) - 3) * 0.04,
      galaxyX: gx,
      galaxyY: gy,
      galaxyZ: gz,
      galaxyRotY: -0.25 + ((i % 5) - 2) * 0.14,
      galaxyRotZ: ((i % 7) - 3) * 0.045,
      floatPhase: i * 0.52,
    });
  }
  return items;
}

function PosterField({
  coreMovies,
  scrollStateRef,
  hoverAnchorRef,
  onHoverMovie,
  onSelectMovie,
}: {
  coreMovies: Movie[];
  scrollStateRef: MutableRefObject<ScrollChoreographyState>;
  hoverAnchorRef: MutableRefObject<HoverAnchor>;
  onHoverMovie?: (movie: Movie | null) => void;
  onSelectMovie?: (movie: Movie) => void;
}) {
  const { gl, viewport, size, camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const heroTextMeshRef = useRef<THREE.Mesh>(null);
  const cardGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const posterMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const glowMeshRefs = useRef<Array<THREE.Mesh | null>>([]);
  const hoveredIndexRef = useRef<number | null>(null);
  const hoverAmountsRef = useRef<Float32Array>(new Float32Array(POSTER_COUNT));

  const metadata = useMemo(() => createPosterMetadata(coreMovies), [coreMovies]);

  // Per-card monotonic forward Z tracker (ensures cards NEVER fly backwards!)
  const tunnelZRef = useRef<Float32Array>(
    Float32Array.from(metadata.map((m) => m.tunnelInitialZ))
  );
  const prevProgressRef = useRef<number>(0);

  const posterGeometry = useMemo(() => createRoundedPlaneGeometry(CARD_W, CARD_H, CARD_RADIUS), []);
  const glowGeometry = useMemo(
    () => createRoundedPlaneGeometry(CARD_W + 0.1, CARD_H + 0.1, CARD_RADIUS + 0.03),
    []
  );

  // Crisp 3D TELUGU / CINEMA plane sitting physically at Z = +3.2 (in front of ALL unhovered Scene 1 cards!)
  const heroWordmarkTexture = useMemo(
    () => createHeroWordmarkTexture(gl.capabilities.getMaxAnisotropy()),
    [gl]
  );
  const heroWordmarkMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: heroWordmarkTexture,
        transparent: true,
        opacity: 1,
        alphaTest: 0.25,
        depthWrite: true,
        depthTest: true,
        fog: false,
      }),
    [heroWordmarkTexture]
  );

  const cardMaterials = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    const sharedTextures = coreMovies.map((movie) => getPosterTexture(movie, maxAniso));
    return metadata.map((meta) => {
      const tex = sharedTextures[meta.movieIndex];
      return new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.06,
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
      });
    });
  }, [gl, coreMovies, metadata]);

  const glowMaterials = useMemo(
    () =>
      metadata.map(
        () =>
          new THREE.MeshBasicMaterial({
            color: new THREE.Color('#E50914'),
            transparent: true,
            opacity: 0,
            depthWrite: false,
            fog: false,
            side: THREE.DoubleSide,
          })
      ),
    [metadata]
  );

  useEffect(() => {
    return () => {
      cardMaterials.forEach((mat) => mat.dispose());
    };
  }, [cardMaterials]);

  useEffect(() => {
    return () => {
      glowMaterials.forEach((mat) => mat.dispose());
    };
  }, [glowMaterials]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = '';
      posterGeometry.dispose();
      glowGeometry.dispose();
      heroWordmarkTexture.dispose();
      heroWordmarkMaterial.dispose();
      disposeAllPosterTextures();
    };
  }, [posterGeometry, glowGeometry, heroWordmarkTexture, heroWordmarkMaterial]);

  const isMobile = size.width < 768;
  const isCompact = viewport.width < 10 || isMobile;
  const targetCameraZ = isMobile ? MOBILE_CAMERA_Z : DESKTOP_CAMERA_Z;

  // Keep camera Z synced cleanly on resize between desktop (12) and mobile (16)
  useEffect(() => {
    camera.position.z = targetCameraZ;
  }, [camera, targetCameraZ]);

  // Exact perspective projection scaling so TELUGU / CINEMA fills 94% of screen width at Z = +3.2
  const textDepthScale = (targetCameraZ - HERO_TEXT_Z) / targetCameraZ;
  const heroPlaneW = viewport.width * textDepthScale * 0.94;
  const heroPlaneH = heroPlaneW * (384 / 2048);

  const handlePointerOver = (index: number, movie: Movie) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoveredIndexRef.current = index;
    document.body.style.cursor = 'pointer';
    onHoverMovie?.(movie);
  };

  const handlePointerOut = (index: number) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (hoveredIndexRef.current === index) {
      hoveredIndexRef.current = null;
      document.body.style.cursor = '';
      hoverAnchorRef.current.visible = false;
      onHoverMovie?.(null);
    }
  };

  const handleClick = (movie: Movie) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = '';
    hoverAnchorRef.current.visible = false;
    onSelectMovie?.(movie);
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = state.clock.elapsedTime;
    const { progress, mouseX, mouseY } = scrollStateRef.current;
    const hoveredIdx = hoveredIndexRef.current;
    const anyHovered = hoveredIdx !== null;

    // Track forward scroll delta so scrolling forward accelerates cards forward smoothly
    const scrollDelta = Math.max(0, progress - prevProgressRef.current);
    prevProgressRef.current = progress;

    // Gentle camera parallax response to mouse cursor & responsive Z distance
    const targetCamX = mouseX * (isMobile ? 0.16 : 0.34);
    const targetCamY = -mouseY * (isMobile ? 0.12 : 0.22);
    const camAlpha = 1 - Math.exp(-4.5 * delta);
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, targetCamX, camAlpha);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, targetCamY, camAlpha);
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, targetCameraZ, camAlpha);
    state.camera.lookAt(0, 0, 0);

    // Update 3D TELUGU CINEMA plane at Z = +3.2 (fades out cleanly entering Scene 2)
    if (heroTextMeshRef.current) {
      const heroOpacity = 1 - THREE.MathUtils.smoothstep(progress, 0.13, 0.21);
      heroTextMeshRef.current.visible = heroOpacity > 0.01;
      heroTextMeshRef.current.position.y = -0.05 + progress * 3.2;
      heroWordmarkMaterial.opacity = heroOpacity;
      heroWordmarkMaterial.alphaTest = heroOpacity > 0.85 ? 0.25 : 0.02;
    }

    const lerpAlpha = 1 - Math.exp(-7.2 * delta);
    const hoverAlpha = 1 - Math.exp(-10.5 * delta);
    const rightCenterX = isCompact ? 0.6 : 2.55;
    const leftWallCenterX = isCompact ? -0.4 : -3.25;

    for (let i = 0; i < POSTER_COUNT; i++) {
      const cardGroup = cardGroupRefs.current[i];
      if (!cardGroup) continue;
      const meta = metadata[i];

      const targetHover = hoveredIdx === i ? 1 : 0;
      const h = THREE.MathUtils.lerp(hoverAmountsRef.current[i], targetHover, hoverAlpha);
      hoverAmountsRef.current[i] = h;

      let tx = 0;
      let ty = 0;
      let tz = 0;
      let rx = 0;
      let ry = 0;
      let rz = 0;
      let sc = 1;
      let depthVisibility = 1;
      let cardOpacity = 1;
      let didTeleport = false;

      if (progress < 0.18) {
        // SCENE 1: Strictly ONE-WAY forward drift BEHIND TELUGU CINEMA (-24 -> +2.2).
        // Cards NEVER fly backwards! When a card fades out at +2.2, it teleports invisibly to -24.
        const isCurrentlyHovered = hoveredIdx === i;
        const speedMult = isCurrentlyHovered ? 0 : anyHovered ? 0.35 : 1;
        let curZ = tunnelZRef.current[i] + (delta * meta.tunnelSpeed + scrollDelta * 26) * speedMult;

        if (curZ > TUNNEL_MAX_Z) {
          curZ = TUNNEL_MIN_Z + ((curZ - TUNNEL_MAX_Z) % TUNNEL_SPAN);
          didTeleport = true;
        }
        tunnelZRef.current[i] = curZ;

        const depthNorm = THREE.MathUtils.clamp((curZ - TUNNEL_MIN_Z) / TUNNEL_SPAN, 0, 1);
        const spiralAngle = meta.tunnelAngle + depthNorm * 1.35 + elapsed * 0.06;
        const spreadRadius =
          (0.65 + Math.pow(depthNorm, 1.15) * meta.tunnelRadius) * (isCompact ? 0.65 : 1.02);

        tx = Math.cos(spiralAngle) * spreadRadius * 1.12;
        ty = Math.sin(spiralAngle) * spreadRadius * 0.62;
        tz = curZ; // strictly <= +2.2, ALWAYS behind TELUGU CINEMA at +3.2!
        rx = -mouseY * 0.1;
        ry = -Math.cos(spiralAngle) * 0.2 + mouseX * 0.14;
        rz = meta.tiltZ + Math.sin(spiralAngle) * 0.06;
        sc = (0.54 + depthNorm * 0.68) * (isMobile ? 0.86 : 1);

        // Smooth fade-in from far back (-24 -> -19.5) and smooth fade-out before teleport (+1.0 -> +2.2)
        const fadeIn = THREE.MathUtils.smoothstep(curZ, TUNNEL_MIN_Z, TUNNEL_MIN_Z + 4.5);
        const fadeOut = 1 - THREE.MathUtils.smoothstep(curZ, TUNNEL_MAX_Z - 1.2, TUNNEL_MAX_Z);
        cardOpacity = fadeIn * fadeOut;
        depthVisibility = 0.24 + Math.pow(depthNorm, 1.35) * 0.76;
      } else if (progress < 0.28) {
        // SCENE 2A: Swirling vertical vortex convergence
        const t = THREE.MathUtils.smoothstep(progress, 0.18, 0.28);
        const angle = (i / POSTER_COUNT) * Math.PI * 4 + elapsed * 0.75 + t * Math.PI * 1.5;
        const radius = THREE.MathUtils.lerp(5.2, 2.2, t) * (isCompact ? 0.7 : 1);

        tx = Math.cos(angle) * radius + THREE.MathUtils.lerp(0, leftWallCenterX * 0.4, t);
        ty = (i - POSTER_COUNT / 2) * 0.34 + Math.sin(elapsed + i) * 0.12;
        tz = Math.sin(angle) * radius - 1.5;
        rx = 0.08;
        ry = -angle + Math.PI / 2;
        rz = 0.12 * (1 - t);
        sc = 0.86;
      } else if (progress < 0.42) {
        // SCENE 2B: Angled 3D isometric poster wall on the LEFT 50%
        const cols = 6;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const spacingX = 1.72;
        const spacingY = 2.38;

        const localX = (col - (cols - 1) / 2) * spacingX;
        const localY = (1.5 - row) * spacingY;
        const localZ = 0;

        const wallRotY = 0.38;
        const wallRotX = -0.14;
        const cosY = Math.cos(wallRotY);
        const sinY = Math.sin(wallRotY);
        const cosX = Math.cos(wallRotX);
        const sinX = Math.sin(wallRotX);

        const y1 = localY * cosX - localZ * sinX;
        const z1 = localY * sinX + localZ * cosX;
        const x2 = localX * cosY + z1 * sinY;
        const z2 = -localX * sinY + z1 * cosY;

        tx = leftWallCenterX + x2 * (isCompact ? 0.7 : 0.85);
        ty = y1 * (isCompact ? 0.7 : 0.85) + Math.sin(elapsed * 0.6 + col * 0.4) * 0.05;
        tz = -2.2 + z2 * 0.85;
        rx = wallRotX;
        ry = wallRotY;
        rz = 0;
        sc = isCompact ? 0.66 : 0.82;
      } else {
        // SCENE 3: 6-Era Interactive 3D Formations on RIGHT 55% (progress 0.42 -> 1.00)
        const eraProgress = THREE.MathUtils.clamp((progress - 0.42) / 0.53, 0, 1);
        const exactEra = eraProgress * 6;
        const eraIndex = Math.min(5, Math.floor(exactEra));

        if (eraIndex === 0) {
          // 1. CLASSICS: Curved horizontal 3D carousel cylinder rotating around Y-axis
          const tier = i < 12 ? 0 : 1;
          const idxInTier = i % 12;
          const angle = (idxInTier / 12) * Math.PI * 2 + elapsed * 0.26 + tier * 0.26;
          const radius = isCompact ? 3.1 : 4.05;

          tx = rightCenterX + Math.sin(angle) * radius;
          ty = (tier === 0 ? 1.38 : -1.38) + Math.sin(elapsed * 0.8 + i) * 0.06;
          tz = -2.1 + Math.cos(angle) * radius;
          rx = 0;
          ry = angle;
          rz = 0;
          sc = isCompact ? 0.68 : 0.82;
        } else if (eraIndex === 1) {
          // 2. MASS ERA: Vertical circular Ferris-wheel ring facing camera, rotating in XY plane
          const isOuter = i < 16;
          const count = isOuter ? 16 : 8;
          const idx = isOuter ? i : i - 16;
          const dir = isOuter ? 1 : -1;
          const angle = (idx / count) * Math.PI * 2 + elapsed * 0.34 * dir;
          const radius = (isOuter ? 3.7 : 1.95) * (isCompact ? 0.72 : 1);

          tx = rightCenterX + Math.cos(angle) * radius;
          ty = Math.sin(angle) * radius;
          tz = isOuter ? -1.1 : 0.45;
          rx = 0;
          ry = -0.14;
          rz = angle - Math.PI / 2;
          sc = isOuter ? (isCompact ? 0.56 : 0.68) : (isCompact ? 0.46 : 0.56);
        } else if (eraIndex === 2) {
          // 3. 2000s WAVE: Zoomed-in 3x3 bold flat mosaic grid filling the right side tightly
          if (i < 9) {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const spacingX = isCompact ? 1.65 : 2.15;
            const spacingY = isCompact ? 2.15 : 2.72;
            tx = rightCenterX + (col - 1) * spacingX;
            ty = (1 - row) * spacingY;
            tz = 1.6 + Math.sin(elapsed * 0.9 + i * 0.4) * 0.08;
            rx = 0;
            ry = -0.06;
            rz = 0;
            sc = isCompact ? 0.86 : 1.08;
          } else {
            const backIdx = i - 9;
            const col = backIdx % 5;
            const row = Math.floor(backIdx / 5);
            tx = rightCenterX + (col - 2) * 2.55;
            ty = (1 - row) * 3.1;
            tz = -9.5;
            rx = 0;
            ry = -0.06;
            rz = 0;
            sc = 0.65;
          }
        } else if (eraIndex === 3) {
          // 4. NEW INDIE: Deep 3D floating galaxy/constellation at varying Z-depths
          tx = isCompact ? meta.galaxyX * 0.55 : meta.galaxyX + 1.15;
          ty = meta.galaxyY + Math.sin(elapsed * 0.85 + meta.floatPhase) * 0.34;
          tz = meta.galaxyZ + Math.cos(elapsed * 0.5 + meta.floatPhase) * 0.55;
          rx = Math.sin(elapsed * 0.55 + meta.floatPhase) * 0.14;
          ry = meta.galaxyRotY + Math.cos(elapsed * 0.45 + meta.floatPhase) * 0.18;
          rz = meta.galaxyRotZ;
          sc = isCompact ? 0.68 : 0.86;
        } else if (eraIndex === 4) {
          // 5. PAN-INDIA: Hero spotlight — 1 huge featured poster front-and-center with fanned wings
          if (i === 7) {
            tx = rightCenterX;
            ty = Math.sin(elapsed * 0.9) * 0.12;
            tz = 3.2;
            rx = -mouseY * 0.1;
            ry = -0.08 + mouseX * 0.14;
            rz = 0;
            sc = isCompact ? 1.25 : 1.65;
          } else {
            const rank = i < 7 ? i : i - 1;
            const side = rank % 2 === 0 ? -1 : 1;
            const layer = Math.floor(rank / 2) + 1;
            const spread = isCompact ? 0.52 : 0.72;
            tx = rightCenterX + side * (1.25 + layer * spread);
            ty = Math.sin(layer * 0.55 + elapsed * 0.6) * 0.55 + ((layer % 3) - 1) * 0.65;
            tz = 1.1 - layer * 0.68;
            rx = 0.04;
            ry = -side * (0.28 + layer * 0.04);
            rz = -side * 0.04;
            sc = Math.max(0.55, (isCompact ? 0.76 : 0.92) - layer * 0.025);
          }
        } else {
          // 6. GLOBAL EPICS: Tight cascading 3D diagonal stack sweeping upward on exit
          const exitSweep = THREE.MathUtils.smoothstep(progress, 0.92, 1.0);
          const norm = i / (POSTER_COUNT - 1) - 0.5;
          tx = rightCenterX + norm * (isCompact ? 4.2 : 6.4);
          ty = norm * 4.8 + exitSweep * 10.5 + Math.sin(elapsed * 0.9 + i * 0.3) * 0.1;
          tz = 2.6 - Math.abs(norm) * 5.2 - i * 0.14 + exitSweep * 2.5;
          rx = -0.18 + exitSweep * 0.3;
          ry = -0.34;
          rz = 0.16;
          sc = isCompact ? 0.76 : 0.98;
        }
      }

      // HOVER ANIMATION: ONLY the hovered card pops forward IN FRONT of TELUGU CINEMA (z = +5.0)
      if (h > 0.001) {
        const popZ = Math.max(tz + 2.4, HERO_TEXT_Z + 1.8);
        tz = THREE.MathUtils.lerp(tz, popZ, h);
        ty += h * 0.16 + Math.sin(elapsed * 2.8) * 0.04 * h;
        rx = THREE.MathUtils.lerp(rx, -mouseY * 0.18, h);
        ry = THREE.MathUtils.lerp(ry, mouseX * 0.22, h);
        rz = THREE.MathUtils.lerp(rz, 0.015, h);
        const targetHoverScale = Math.max(sc * 1.32, 1.24);
        sc = THREE.MathUtils.lerp(sc, targetHoverScale, h);
        cardOpacity = THREE.MathUtils.lerp(cardOpacity, 1, h);
      }

      _targetPos.set(tx, ty, tz);
      _targetRot.set(rx, ry, rz);
      _targetScale.set(sc, sc, sc);

      if (didTeleport) {
        // Instant silent respawn at deep Z = -24 while opacity is 0 — NEVER flies backward!
        cardGroup.position.copy(_targetPos);
        cardGroup.rotation.copy(_targetRot);
        cardGroup.scale.copy(_targetScale);
      } else {
        const posLerp = h > 0.05 ? hoverAlpha : lerpAlpha;
        cardGroup.position.lerp(_targetPos, posLerp);
        cardGroup.rotation.x = THREE.MathUtils.lerp(cardGroup.rotation.x, _targetRot.x, posLerp);
        cardGroup.rotation.y = THREE.MathUtils.lerp(cardGroup.rotation.y, _targetRot.y, posLerp);
        cardGroup.rotation.z = THREE.MathUtils.lerp(cardGroup.rotation.z, _targetRot.z, posLerp);
        cardGroup.scale.lerp(_targetScale, posLerp);
      }

      const mat = cardMaterials[i];
      const baseEmissive = 0.42 * depthVisibility;
      const targetEmissive =
        h > 0.01
          ? THREE.MathUtils.lerp(baseEmissive, 0.98, h)
          : anyHovered
            ? baseEmissive * 0.42
            : baseEmissive;
      mat.emissiveIntensity = THREE.MathUtils.lerp(mat.emissiveIntensity, targetEmissive, hoverAlpha);

      const brightness =
        h > 0.01
          ? THREE.MathUtils.lerp(depthVisibility, 1, h)
          : anyHovered
            ? depthVisibility * 0.52
            : depthVisibility;
      mat.color.setScalar(brightness);
      mat.opacity = cardOpacity;
      mat.depthWrite = cardOpacity > 0.65;

      const glowMat = glowMaterials[i];
      glowMat.opacity = h * 0.95;
      const isPoppedInFront = h > 0.12;
      const glowMesh = glowMeshRefs.current[i];
      if (glowMesh) {
        glowMesh.visible = h > 0.01;
        glowMesh.renderOrder = isPoppedInFront ? 19 : 1;
      }
      const posterMesh = posterMeshRefs.current[i];
      if (posterMesh) {
        posterMesh.renderOrder = isPoppedInFront ? 20 : 2;
      }

      if (hoveredIdx === i) {
        _anchorWorld.set(CARD_W * 0.48, -CARD_H * 0.46, 0.08);
        cardGroup.localToWorld(_anchorWorld);
        _anchorWorld.project(state.camera);

        const sx = (_anchorWorld.x * 0.5 + 0.5) * size.width;
        const sy = (-_anchorWorld.y * 0.5 + 0.5) * size.height;
        hoverAnchorRef.current.x = sx;
        hoverAnchorRef.current.y = sy;
        hoverAnchorRef.current.visible = true;
      }
    }

    if (!anyHovered) {
      hoverAnchorRef.current.visible = false;
    }
  });

  return (
    <group ref={groupRef}>
      {/* True 3D Hero Wordmark at Z = +3.2 (ALWAYS in front of unhovered Scene 1 cards!) */}
      <mesh
        ref={heroTextMeshRef}
        position={[0, -0.05, HERO_TEXT_Z]}
        material={heroWordmarkMaterial}
        renderOrder={10}
        raycast={() => null}
      >
        <planeGeometry args={[heroPlaneW, heroPlaneH]} />
      </mesh>

      {metadata.map((meta, idx) => (
        <group
          key={meta.index}
          ref={(el) => {
            cardGroupRefs.current[idx] = el;
          }}
          position={[
            Math.cos(meta.tunnelAngle) * meta.tunnelRadius * 0.6,
            Math.sin(meta.tunnelAngle) * meta.tunnelRadius * 0.4,
            meta.tunnelInitialZ,
          ]}
        >
          {/* Crimson Hover Rim Backing Plane */}
          <mesh
            ref={(el) => {
              glowMeshRefs.current[idx] = el;
            }}
            geometry={glowGeometry}
            material={glowMaterials[idx]}
            position={[0, 0, -0.02]}
            renderOrder={1}
            visible={false}
            raycast={() => null}
          />
          {/* Interactive Rounded Movie Poster Plane */}
          <mesh
            ref={(el) => {
              posterMeshRefs.current[idx] = el;
            }}
            geometry={posterGeometry}
            material={cardMaterials[idx]}
            renderOrder={2}
            onPointerOver={handlePointerOver(idx, meta.movie)}
            onPointerOut={handlePointerOut(idx)}
            onClick={handleClick(meta.movie)}
          />
        </group>
      ))}
    </group>
  );
}

export default function Home3DCanvas({
  movies,
  scrollStateRef,
  hoverAnchorRef,
  onHoverMovie,
  onSelectMovie,
}: Home3DCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const coreMovies = useMemo(() => {
    const source = movies && movies.length > 0 ? movies : MOVIES;
    const showcaseSlugs = [
      'mayabazar',
      'shiva',
      'indra',
      'okkadu',
      'athadu',
      'pokiri',
      'bommarillu',
      'arundhati',
      'magadheera',
      'khaleja',
      'eega',
      'gabbar-singh',
      'attarintiki-daredi',
      'baahubali-2-the-conclusion',
      'fidaa',
      'rangasthalam',
      'mahanati',
      'ala-vaikunthapurramuloo',
      'rrr',
      'salaar-part-1-ceasefire',
      'hanu-man',
      'kalki-2898-ad',
      'devara-part-1',
      'pushpa-2-the-rule',
    ];
    const bySlug = new Map(source.map((m) => [m.slug, m]));
    const picked = showcaseSlugs
      .map((slug) => bySlug.get(slug))
      .filter((m): m is Movie => Boolean(m));
    return picked.length === POSTER_COUNT ? picked : source.slice(0, POSTER_COUNT);
  }, [movies]);
  const initialCamZ =
    typeof window !== 'undefined' && window.innerWidth < 768 ? MOBILE_CAMERA_Z : DESKTOP_CAMERA_Z;

  return (
    <div className="h-full w-full">
      {!contextLost && (
        <Canvas
          camera={{ fov: 45, near: 0.1, far: 100, position: [0, 0, initialCamZ] }}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          gl={{
            alpha: true,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            const canvas = gl.domElement;
            const onLost = (e: Event) => {
              e.preventDefault();
              setContextLost(true);
            };
            const onRestored = () => {
              setContextLost(false);
            };
            canvas.addEventListener('webglcontextlost', onLost, false);
            canvas.addEventListener('webglcontextrestored', onRestored, false);
          }}
          style={{ background: 'transparent' }}
        >
          {/* 3D Atmospheric Depth: posters emerging from the back fade smoothly out of pitch black */}
          <fog attach="fog" args={['#000000', 10, 32]} />

          <hemisphereLight args={['#f5f7ff', '#1b090b', 0.95]} />
          <directionalLight position={[6, 8, 12]} intensity={1.35} color="#fff3e0" />
          <directionalLight position={[-8, -4, 6]} intensity={0.65} color="#c7d8ff" />
          <pointLight position={[0, 0, 10]} intensity={0.55} color="#ffffff" />

          <PosterField
            coreMovies={coreMovies}
            scrollStateRef={scrollStateRef}
            hoverAnchorRef={hoverAnchorRef}
            onHoverMovie={onHoverMovie}
            onSelectMovie={onSelectMovie}
          />
        </Canvas>
      )}
    </div>
  );
}
