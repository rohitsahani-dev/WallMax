"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  BedDouble,
  Camera,
  Eye,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Sofa,
  Sparkles,
  Sun,
  Tv
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { STANDARD_ROLL_USABLE_SQFT, STANDARD_ROLL_WIDTH_M } from "@/lib/constants";
import { getSameOriginImageUrl } from "@/lib/room-visualizer-cv";

type LightingMode = "daylight" | "warm" | "spotlight";
type RoomPropMode = "lounge" | "tv" | "bedroom" | "bare";
type CameraPreset = "angle" | "front" | "closeup" | "wide";
type WallWrapMode = "single" | "corner" | "alcove";
type FinishMode = "matte" | "satin" | "metallic";

const WALL_SIZE_PRESETS = [
  { id: "compact", label: "10×8 ft", widthFt: 10, heightFt: 8 },
  { id: "standard", label: "12×9.5 ft", widthFt: 12, heightFt: 9.5 },
  { id: "living", label: "16×10 ft", widthFt: 16, heightFt: 10 },
  { id: "grand", label: "20×11 ft", widthFt: 20, heightFt: 11 }
] as const;

function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#b38f6a";
    ctx.fillRect(0, 0, 512, 512);
    const planks = 8;
    const plankH = 512 / planks;
    for (let i = 0; i < planks; i++) {
      const shade = (i % 3) * 8 - 8;
      ctx.fillStyle = `rgb(${176 + shade}, ${139 + shade}, ${102 + shade})`;
      ctx.fillRect(0, i * plankH, 512, plankH - 2);
      ctx.fillStyle = "rgba(62,38,16,0.24)";
      ctx.fillRect(0, (i + 1) * plankH - 2, 512, 2);
      for (let g = 0; g < 18; g++) {
        ctx.fillStyle = "rgba(85,55,25,0.08)";
        ctx.fillRect(0, i * plankH + Math.random() * plankH, 512, 1.5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 3.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildReliefTexturesFromImage(img: HTMLImageElement): {
  bumpTex: THREE.CanvasTexture;
  normalTex: THREE.CanvasTexture;
} {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const heightMap = new Float32Array(size * size);

  if (ctx) {
    ctx.drawImage(img, 0, 0, size, size);
    const frame = ctx.getImageData(0, 0, size, size);
    const d = frame.data;
    for (let i = 0; i < size * size; i++) {
      const p = i * 4;
      const lum = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
      heightMap[i] = lum / 255;
      const v = Math.round(lum);
      d[p] = v;
      d[p + 1] = v;
      d[p + 2] = v;
    }
    ctx.putImageData(frame, 0, 0);
  }

  const bumpTex = new THREE.CanvasTexture(canvas);
  bumpTex.wrapS = THREE.RepeatWrapping;
  bumpTex.wrapT = THREE.RepeatWrapping;

  const normCanvas = document.createElement("canvas");
  normCanvas.width = size;
  normCanvas.height = size;
  const nCtx = normCanvas.getContext("2d");
  if (nCtx) {
    const normData = nCtx.createImageData(size, size);
    const nd = normData.data;
    const strength = 2.8;
    const sample = (x: number, y: number) =>
      heightMap[((y + size) % size) * size + ((x + size) % size)];

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tl = sample(x - 1, y - 1);
        const t = sample(x, y - 1);
        const tr = sample(x + 1, y - 1);
        const l = sample(x - 1, y);
        const r = sample(x + 1, y);
        const bl = sample(x - 1, y + 1);
        const b = sample(x, y + 1);
        const br = sample(x + 1, y + 1);

        const dX = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
        const dY = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
        const nx = -dX;
        const ny = -dY;
        const nz = 1.0;
        const len = Math.hypot(nx, ny, nz);

        const p = (y * size + x) * 4;
        nd[p] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
        nd[p + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
        nd[p + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
        nd[p + 3] = 255;
      }
    }
    nCtx.putImageData(normData, 0, 0);
  }

  const normalTex = new THREE.CanvasTexture(normCanvas);
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;

  return { bumpTex, normalTex };
}

export function Wallpaper3DViewer({
  textureUrl,
  wallpaperName,
  category,
  defaultWallWidthFt = 12,
  defaultWallHeightFt = 9.5,
  large = true
}: {
  textureUrl: string;
  wallpaperName: string;
  category: string;
  defaultWallWidthFt?: number;
  defaultWallHeightFt?: number;
  large?: boolean;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [lighting, setLighting] = useState<LightingMode>("daylight");
  const [ledCoveOn, setLedCoveOn] = useState<boolean>(true);
  const [propMode, setPropMode] = useState<RoomPropMode>("lounge");
  const [wrapMode, setWrapMode] = useState<WallWrapMode>("corner");
  const [finishMode, setFinishMode] = useState<FinishMode>(
    category === "Luxury" ? "metallic" : category === "3D" ? "satin" : "matte"
  );
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("angle");
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [wallPresetIdx, setWallPresetIdx] = useState<number>(() => {
    const match = WALL_SIZE_PRESETS.findIndex(
      (p) => Math.abs(p.widthFt - defaultWallWidthFt) < 1 && Math.abs(p.heightFt - defaultWallHeightFt) < 2
    );
    return match >= 0 ? match : 1;
  });
  const [reliefDepth, setReliefDepth] = useState<number>(category === "3D" ? 2.0 : 1.15);
  const [patternScale, setPatternScale] = useState<number>(1);
  const patternScaleRef = useRef(patternScale);
  patternScaleRef.current = patternScale;
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeSize = WALL_SIZE_PRESETS[wallPresetIdx] ?? WALL_SIZE_PRESETS[1];
  const estimatedRolls = Math.max(
    1,
    Math.ceil((activeSize.widthFt * activeSize.heightFt) / STANDARD_ROLL_USABLE_SQFT)
  );

  const sceneRefs = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    wallpaperMat?: THREE.MeshStandardMaterial;
    sidePlainMat?: THREE.MeshStandardMaterial;
    leftWallMesh?: THREE.Mesh;
    rightWallMesh?: THREE.Mesh;
    colorTex?: THREE.Texture;
    bumpTex?: THREE.Texture;
    normalTex?: THREE.Texture;
    ambientLight?: THREE.AmbientLight;
    keyLight?: THREE.DirectionalLight;
    spotLight?: THREE.SpotLight;
    lampLight?: THREE.PointLight;
    coveLight?: THREE.PointLight;
    sconceLightL?: THREE.PointLight;
    sconceLightR?: THREE.PointLight;
    coveStripMat?: THREE.MeshStandardMaterial;
    loungeGroup?: THREE.Group;
    tvGroup?: THREE.Group;
    bedroomGroup?: THREE.Group;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    wallWidthM: number;
    wallHeightM: number;
  }>({
    wallWidthM: activeSize.widthFt * 0.3048,
    wallHeightM: activeSize.heightFt * 0.3048
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setLoading(true);
    setError(null);

    const width = container.clientWidth || 880;
    const height = container.clientHeight || 540;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      preserveDrawingBuffer: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#ece8e0");

    const wallW = activeSize.widthFt * 0.3048;
    const wallH = activeSize.heightFt * 0.3048;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 45);
    camera.position.set(2.35, 1.6, Math.max(3.6, wallW * 0.96));

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotateSpeed = 0.9;
    controls.target.set(0, wallH * 0.48, -0.35);
    controls.minDistance = 1.05;
    controls.maxDistance = Math.max(6.5, wallW * 1.65);
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minAzimuthAngle = -Math.PI * 0.44;
    controls.maxAzimuthAngle = Math.PI * 0.44;
    controls.update();

    const refsSnapshot = sceneRefs.current;
    refsSnapshot.renderer = renderer;
    refsSnapshot.scene = scene;
    refsSnapshot.wallWidthM = wallW;
    refsSnapshot.wallHeightM = wallH;
    refsSnapshot.camera = camera;
    refsSnapshot.controls = controls;

    // Studio Lighting Rig
    const ambientLight = new THREE.AmbientLight("#fffbf5", 0.72);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight("#fffaf0", 1.45);
    keyLight.position.set(3.1, 4.1, 3.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const spotLight = new THREE.SpotLight("#fff3dc", 0, 10, Math.PI / 4, 0.55, 1.2);
    spotLight.position.set(0, wallH + 0.2, 1.8);
    spotLight.target.position.set(0, wallH * 0.52, -0.8);
    scene.add(spotLight);
    scene.add(spotLight.target);

    const lampLight = new THREE.PointLight("#ffbe6b", 0.4, 5.0, 1.4);
    lampLight.position.set(-wallW * 0.36, 1.45, -0.2);
    scene.add(lampLight);

    // Grazing ceiling LED cove wash + twin brass wall sconces
    const coveLight = new THREE.PointLight("#ffe2b0", 1.1, 5.5, 1.6);
    coveLight.position.set(0, wallH - 0.16, -0.58);
    scene.add(coveLight);

    const sconceLightL = new THREE.PointLight("#ffd699", 0.65, 3.5, 1.6);
    sconceLightL.position.set(-wallW * 0.34, wallH * 0.62, -0.62);
    scene.add(sconceLightL);

    const sconceLightR = new THREE.PointLight("#ffd699", 0.65, 3.5, 1.6);
    sconceLightR.position.set(wallW * 0.34, wallH * 0.62, -0.62);
    scene.add(sconceLightR);

    refsSnapshot.ambientLight = ambientLight;
    refsSnapshot.keyLight = keyLight;
    refsSnapshot.spotLight = spotLight;
    refsSnapshot.lampLight = lampLight;
    refsSnapshot.coveLight = coveLight;
    refsSnapshot.sconceLightL = sconceLightL;
    refsSnapshot.sconceLightR = sconceLightR;

    const roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const floorTex = createFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.48,
      metalness: 0.06
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(wallW + 2.4, 5.4), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 1.8);
    floor.receiveShadow = true;
    roomGroup.add(floor);

    const wallpaperMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.68,
      metalness: 0.08,
      bumpScale: 0.035,
      normalScale: new THREE.Vector2(1.4, 1.4)
    });
    refsSnapshot.wallpaperMat = wallpaperMat;

    const sidePlainMat = new THREE.MeshStandardMaterial({ color: "#e8e3da", roughness: 0.9 });
    refsSnapshot.sidePlainMat = sidePlainMat;

    const featureWall = new THREE.Mesh(new THREE.PlaneGeometry(wallW, wallH), wallpaperMat);
    featureWall.position.set(0, wallH / 2, -0.8);
    featureWall.receiveShadow = true;
    roomGroup.add(featureWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(5.4, wallH), wallpaperMat);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.position.set(-wallW / 2, wallH / 2, 1.9);
    leftWall.receiveShadow = true;
    roomGroup.add(leftWall);
    refsSnapshot.leftWallMesh = leftWall;

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(5.4, wallH), sidePlainMat);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.position.set(wallW / 2, wallH / 2, 1.9);
    rightWall.receiveShadow = true;
    roomGroup.add(rightWall);
    refsSnapshot.rightWallMesh = rightWall;

    // Skirting / Baseboard, Crown Molding & Recessed LED Cove Strip
    const trimMat = new THREE.MeshStandardMaterial({ color: "#f6f3ed", roughness: 0.42 });
    const baseboard = new THREE.Mesh(new THREE.BoxGeometry(wallW, 0.12, 0.032), trimMat);
    baseboard.position.set(0, 0.06, -0.785);
    baseboard.castShadow = true;
    roomGroup.add(baseboard);

    const sideBaseboard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 5.4), trimMat);
    sideBaseboard.position.set(-wallW / 2 + 0.016, 0.06, 1.9);
    roomGroup.add(sideBaseboard);

    const crown = new THREE.Mesh(new THREE.BoxGeometry(wallW, 0.09, 0.07), trimMat);
    crown.position.set(0, wallH - 0.045, -0.765);
    roomGroup.add(crown);

    const coveStripMat = new THREE.MeshStandardMaterial({
      color: "#fff4de",
      emissive: "#ffd28c",
      emissiveIntensity: 1.5,
      roughness: 0.3
    });
    refsSnapshot.coveStripMat = coveStripMat;
    const coveStrip = new THREE.Mesh(new THREE.BoxGeometry(wallW - 0.12, 0.018, 0.02), coveStripMat);
    coveStrip.position.set(0, wallH - 0.095, -0.75);
    roomGroup.add(coveStrip);

    // Architectural Brass Wall Sconces
    const brassMat = new THREE.MeshStandardMaterial({ color: "#c4945a", metalness: 0.78, roughness: 0.25 });
    for (const sx of [-wallW * 0.34, wallW * 0.34]) {
      const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 18), brassMat);
      mount.rotation.x = Math.PI / 2;
      mount.position.set(sx, wallH * 0.62, -0.79);
      roomGroup.add(mount);

      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 16), brassMat);
      tube.position.set(sx, wallH * 0.62, -0.74);
      roomGroup.add(tube);
    }

    // Lounge Furniture Group (Sofa + Side Table + Coffee Table + Floor Lamp)
    const loungeGroup = new THREE.Group();
    const fabricMat = new THREE.MeshStandardMaterial({ color: "#d5cec2", roughness: 0.88 });
    const darkWoodMat = new THREE.MeshStandardMaterial({ color: "#4d3625", roughness: 0.48 });

    const sofaBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.32, 0.84), fabricMat);
    sofaBase.position.set(0.15, 0.22, -0.24);
    sofaBase.castShadow = true;
    sofaBase.receiveShadow = true;
    loungeGroup.add(sofaBase);

    const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.44, 0.18), fabricMat);
    sofaBack.position.set(0.15, 0.54, -0.57);
    sofaBack.castShadow = true;
    loungeGroup.add(sofaBack);

    const armLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.84), fabricMat);
    armLeft.position.set(-0.82, 0.34, -0.24);
    armLeft.castShadow = true;
    loungeGroup.add(armLeft);

    const armRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.46, 0.84), fabricMat);
    armRight.position.set(1.12, 0.34, -0.24);
    armRight.castShadow = true;
    loungeGroup.add(armRight);

    const coffeeTable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.04, 28),
      new THREE.MeshStandardMaterial({ color: "#e9e3d9", roughness: 0.35 })
    );
    coffeeTable.position.set(0.15, 0.34, 0.85);
    coffeeTable.castShadow = true;
    loungeGroup.add(coffeeTable);

    const tableBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.32, 20), darkWoodMat);
    tableBase.position.set(0.15, 0.16, 0.85);
    tableBase.castShadow = true;
    loungeGroup.add(tableBase);

    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.48, 16), brassMat);
    lampStem.position.set(-wallW * 0.38, 0.74, -0.32);
    lampStem.castShadow = true;
    loungeGroup.add(lampStem);

    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.23, 0.28, 24),
      new THREE.MeshStandardMaterial({ color: "#fff5e4", emissive: "#ffd599", emissiveIntensity: 0.55, roughness: 0.55 })
    );
    lampShade.position.set(-wallW * 0.38, 1.48, -0.32);
    loungeGroup.add(lampShade);

    roomGroup.add(loungeGroup);
    refsSnapshot.loungeGroup = loungeGroup;

    // TV Console Group
    const tvGroup = new THREE.Group();
    const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 0.44), darkWoodMat);
    consoleBody.position.set(0, 0.25, -0.52);
    consoleBody.castShadow = true;
    consoleBody.receiveShadow = true;
    tvGroup.add(consoleBody);

    const tvBezel = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.88, 0.04),
      new THREE.MeshStandardMaterial({ color: "#121514", roughness: 0.22, metalness: 0.45 })
    );
    tvBezel.position.set(0, 1.28, -0.74);
    tvBezel.castShadow = true;
    tvGroup.add(tvBezel);
    tvGroup.visible = false;
    roomGroup.add(tvGroup);
    refsSnapshot.tvGroup = tvGroup;

    // Bedroom Group
    const bedroomGroup = new THREE.Group();
    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.96, 0.12),
      new THREE.MeshStandardMaterial({ color: "#cfc6b8", roughness: 0.85 })
    );
    headboard.position.set(0, 0.58, -0.68);
    headboard.castShadow = true;
    bedroomGroup.add(headboard);

    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.34, 1.9),
      new THREE.MeshStandardMaterial({ color: "#f6f3ed", roughness: 0.9 })
    );
    mattress.position.set(0, 0.26, 0.25);
    mattress.castShadow = true;
    mattress.receiveShadow = true;
    bedroomGroup.add(mattress);

    for (const nx of [-1.24, 1.24]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.38), darkWoodMat);
      stand.position.set(nx, 0.23, -0.54);
      stand.castShadow = true;
      bedroomGroup.add(stand);
    }
    bedroomGroup.visible = false;
    roomGroup.add(bedroomGroup);
    refsSnapshot.bedroomGroup = bedroomGroup;

    let animId = 0;
    const animate = () => {
      animId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const resizeObserver = new ResizeObserver(() => {
      if (!container) return;
      const nextW = container.clientWidth || 880;
      const nextH = container.clientHeight || 540;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.dispose();
      floorTex.dispose();
      refsSnapshot.colorTex?.dispose();
      refsSnapshot.bumpTex?.dispose();
      refsSnapshot.normalTex?.dispose();
      wallpaperMat.dispose();
      sidePlainMat.dispose();
      coveStripMat.dispose();
      floorMat.dispose();
      renderer.dispose();
    };
  }, [activeSize.heightFt, activeSize.widthFt]);

  // Swap wallpaper texture & 3D normal map without recreating the WebGL context
  useEffect(() => {
    const refs = sceneRefs.current;
    const renderer = refs.renderer;
    const wallpaperMat = refs.wallpaperMat;
    if (!renderer || !wallpaperMat) return;

    let active = true;
    setLoading(true);
    setError(null);

    const proxiedUrl = getSameOriginImageUrl(textureUrl);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!active) return;
      refs.colorTex?.dispose();
      refs.bumpTex?.dispose();
      refs.normalTex?.dispose();

      const colorTex = new THREE.Texture(img);
      colorTex.wrapS = THREE.RepeatWrapping;
      colorTex.wrapT = THREE.RepeatWrapping;
      colorTex.colorSpace = THREE.SRGBColorSpace;
      colorTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      colorTex.needsUpdate = true;

      const { bumpTex, normalTex } = buildReliefTexturesFromImage(img);
      const scale = patternScaleRef.current;
      const rollsAcross = Math.max(1.5, ((refs.wallWidthM / STANDARD_ROLL_WIDTH_M) * 0.65) / scale);
      const rollsDown = Math.max(1.2, ((refs.wallHeightM / STANDARD_ROLL_WIDTH_M) * 0.65) / scale);

      colorTex.repeat.set(rollsAcross, rollsDown);
      bumpTex.repeat.set(rollsAcross, rollsDown);
      normalTex.repeat.set(rollsAcross, rollsDown);

      wallpaperMat.map = colorTex;
      wallpaperMat.bumpMap = bumpTex;
      wallpaperMat.normalMap = normalTex;
      wallpaperMat.needsUpdate = true;

      refs.colorTex = colorTex;
      refs.bumpTex = bumpTex;
      refs.normalTex = normalTex;
      setLoading(false);
    };
    img.onerror = () => {
      if (!active) return;
      setError("Could not load wallpaper texture into 3D studio.");
      setLoading(false);
    };
    img.src = proxiedUrl;

    return () => {
      active = false;
    };
  }, [activeSize.heightFt, activeSize.widthFt, textureUrl]);

  useEffect(() => {
    const refs = sceneRefs.current;
    if (refs.wallpaperMat) {
      refs.wallpaperMat.bumpScale = reliefDepth * 0.032;
      refs.wallpaperMat.normalScale.set(reliefDepth * 0.95, reliefDepth * 0.95);
      if (finishMode === "matte") {
        refs.wallpaperMat.roughness = 0.85;
        refs.wallpaperMat.metalness = 0.03;
      } else if (finishMode === "satin") {
        refs.wallpaperMat.roughness = 0.52;
        refs.wallpaperMat.metalness = 0.14;
      } else {
        refs.wallpaperMat.roughness = 0.34;
        refs.wallpaperMat.metalness = 0.38;
      }
      refs.wallpaperMat.needsUpdate = true;
    }

    if (refs.colorTex && refs.bumpTex && refs.normalTex) {
      const rollsAcross = Math.max(1.5, ((refs.wallWidthM / STANDARD_ROLL_WIDTH_M) * 0.65) / patternScale);
      const rollsDown = Math.max(1.2, ((refs.wallHeightM / STANDARD_ROLL_WIDTH_M) * 0.65) / patternScale);
      refs.colorTex.repeat.set(rollsAcross, rollsDown);
      refs.bumpTex.repeat.set(rollsAcross, rollsDown);
      refs.normalTex.repeat.set(rollsAcross, rollsDown);
    }

    if (refs.leftWallMesh && refs.rightWallMesh && refs.wallpaperMat && refs.sidePlainMat) {
      refs.leftWallMesh.material = wrapMode === "single" ? refs.sidePlainMat : refs.wallpaperMat;
      refs.rightWallMesh.material = wrapMode === "alcove" ? refs.wallpaperMat : refs.sidePlainMat;
    }

    if (refs.controls) {
      refs.controls.autoRotate = autoRotate;
    }

    if (refs.coveLight && refs.sconceLightL && refs.sconceLightR && refs.coveStripMat) {
      refs.coveLight.intensity = ledCoveOn ? 1.15 : 0;
      refs.sconceLightL.intensity = ledCoveOn ? 0.65 : 0;
      refs.sconceLightR.intensity = ledCoveOn ? 0.65 : 0;
      refs.coveStripMat.emissiveIntensity = ledCoveOn ? 1.6 : 0;
    }

    if (refs.ambientLight && refs.keyLight && refs.spotLight && refs.lampLight) {
      if (lighting === "daylight") {
        refs.ambientLight.intensity = 0.78;
        refs.keyLight.color.set("#fffaf2");
        refs.keyLight.intensity = 1.4;
        refs.keyLight.position.set(3.0, 4.0, 3.3);
        refs.spotLight.intensity = 0;
        refs.lampLight.intensity = 0.25;
      } else if (lighting === "warm") {
        refs.ambientLight.intensity = 0.36;
        refs.keyLight.color.set("#ffd9a8");
        refs.keyLight.intensity = 0.75;
        refs.keyLight.position.set(-2.5, 2.8, 2.5);
        refs.spotLight.intensity = 0.6;
        refs.lampLight.intensity = 1.75;
      } else {
        refs.ambientLight.intensity = 0.32;
        refs.keyLight.color.set("#ffffff");
        refs.keyLight.intensity = 0.9;
        refs.keyLight.position.set(1.2, 4.2, 2.4);
        refs.spotLight.intensity = 2.9;
        refs.lampLight.intensity = 0.15;
      }
    }

    if (refs.loungeGroup && refs.tvGroup && refs.bedroomGroup) {
      refs.loungeGroup.visible = propMode === "lounge";
      refs.tvGroup.visible = propMode === "tv";
      refs.bedroomGroup.visible = propMode === "bedroom";
    }
  }, [autoRotate, finishMode, ledCoveOn, lighting, patternScale, propMode, reliefDepth, wrapMode]);

  // Trigger resize when toggling fullscreen
  useEffect(() => {
    const { renderer, camera } = sceneRefs.current;
    const container = mountRef.current;
    if (!renderer || !camera || !container) return;
    const id = requestAnimationFrame(() => {
      const nextW = container.clientWidth || 880;
      const nextH = container.clientHeight || 540;
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    return () => cancelAnimationFrame(id);
  }, [isFullscreen]);

  function applyCameraPreset(preset: CameraPreset) {
    setCameraPreset(preset);
    const { camera, controls, wallWidthM, wallHeightM } = sceneRefs.current;
    if (!camera || !controls) return;
    if (preset === "angle") {
      camera.position.set(2.35, 1.6, Math.max(3.6, wallWidthM * 0.96));
      controls.target.set(0, wallHeightM * 0.48, -0.35);
    } else if (preset === "front") {
      camera.position.set(0, wallHeightM * 0.5, Math.max(3.8, wallWidthM * 1.02));
      controls.target.set(0, wallHeightM * 0.48, -0.75);
    } else if (preset === "wide") {
      camera.position.set(-2.6, 1.9, Math.max(4.4, wallWidthM * 1.25));
      controls.target.set(0, wallHeightM * 0.45, -0.2);
    } else {
      camera.position.set(0.85, wallHeightM * 0.54, 1.1);
      controls.target.set(0, wallHeightM * 0.52, -0.8);
    }
    controls.update();
  }

  function download3DSnapshot() {
    const { renderer, scene, camera } = sceneRefs.current;
    if (!renderer || !scene || !camera) return;
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${wallpaperName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-3d-view.png`;
    a.click();
    toast.success("3D wall snapshot saved.");
  }

  const stageHeightClass = isFullscreen
    ? "h-[calc(100vh-230px)] min-h-[340px]"
    : large
      ? "h-[360px] sm:h-[490px] lg:h-[580px]"
      : "h-[320px] sm:h-[420px] lg:h-[480px]";

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background p-3 sm:p-5"
          : "overflow-hidden rounded-2xl border bg-card shadow-premium"
      }
    >
      {/* Top Studio Bar */}
      <div className="flex flex-col gap-2.5 border-b bg-muted/45 px-3 py-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="gold" className="gap-1">
            <Sparkles className="h-3 w-3" />
            3D Architectural Studio
          </Badge>
          <span className="text-xs font-semibold text-muted-foreground">
            {activeSize.label} ({estimatedRolls} rolls) · Drag to orbit
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="grid flex-1 grid-cols-4 gap-1 sm:flex sm:flex-none">
            {(
              [
                ["angle", "3D"],
                ["front", "Front"],
                ["wide", "Wide"],
                ["closeup", "Zoom"]
              ] as const
            ).map(([id, label]) => (
              <Button
                key={id}
                type="button"
                size="sm"
                variant={cameraPreset === id ? "default" : "outline"}
                className="h-8 px-2 text-[11px] sm:h-7 sm:px-2.5 sm:text-xs"
                onClick={() => applyCameraPreset(id)}
              >
                {label}
              </Button>
            ))}
          </div>

          <Button
            type="button"
            size="sm"
            variant={autoRotate ? "gold" : "outline"}
            className="h-8 px-2.5 text-xs sm:h-7"
            onClick={() => setAutoRotate((v) => !v)}
            title="Toggle auto-orbit"
          >
            {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{autoRotate ? "Spinning" : "Spin"}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 px-2.5 text-xs sm:h-7"
            onClick={download3DSnapshot}
            title="Download 3D snapshot"
          >
            <Camera className="h-3.5 w-3.5" />
          </Button>

          <Button
            type="button"
            size="sm"
            variant={isFullscreen ? "default" : "outline"}
            className="h-8 px-2.5 text-xs sm:h-7"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? "Exit fullscreen" : "Expand 3D studio"}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{isFullscreen ? "Exit" : "Expand"}</span>
          </Button>
        </div>
      </div>

      {/* Main 3D WebGL Canvas */}
      <div className={`relative w-full bg-[#ece8e0] ${stageHeightClass}`}>
        <div
          ref={mountRef}
          aria-label={`${wallpaperName} interactive 3D room preview`}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        />
        {loading ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/75 backdrop-blur-sm">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />
            <p className="mt-3 text-xs font-semibold">Building 3D wall geometry &amp; surface normals...</p>
          </div>
        ) : null}
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background/85 p-6 text-center text-sm text-destructive">
            {error}
          </div>
        ) : null}
      </div>

      {/* Expanded Multi-Function Controls Dock */}
      <div className="grid grid-cols-1 gap-3 border-t bg-muted/25 p-3 sm:grid-cols-2 sm:gap-4 sm:p-4 lg:grid-cols-3 xl:grid-cols-6">
        {/* 1. Lighting + LED Cove */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              <Lightbulb className="h-3.5 w-3.5 text-gold-500" />
              Lighting
            </p>
            <button
              type="button"
              onClick={() => setLedCoveOn((v) => !v)}
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                ledCoveOn ? "bg-gold-500 text-white" : "bg-muted text-muted-foreground"
              }`}
            >
              <Sun className="h-2.5 w-2.5" />
              LED {ledCoveOn ? "On" : "Off"}
            </button>
          </div>
          <div className="flex gap-1">
            {(
              [
                ["daylight", "Day"],
                ["warm", "Warm"],
                ["spotlight", "Spot"]
              ] as const
            ).map(([mode, label]) => (
              <Button
                key={mode}
                type="button"
                size="sm"
                variant={lighting === mode ? "gold" : "outline"}
                className="h-7 flex-1 px-1.5 text-[11px]"
                onClick={() => setLighting(mode)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* 2. Room Furniture Staging */}
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Sofa className="h-3.5 w-3.5 text-gold-500" />
            Staging
          </p>
          <div className="grid grid-cols-4 gap-1">
            <Button
              type="button"
              size="sm"
              variant={propMode === "lounge" ? "default" : "outline"}
              className="h-7 px-1 text-[11px]"
              onClick={() => setPropMode("lounge")}
            >
              Sofa
            </Button>
            <Button
              type="button"
              size="sm"
              variant={propMode === "tv" ? "default" : "outline"}
              className="h-7 px-1 text-[11px]"
              onClick={() => setPropMode("tv")}
              title="TV Media Wall"
            >
              <Tv className="h-3 w-3" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant={propMode === "bedroom" ? "default" : "outline"}
              className="h-7 px-1 text-[11px]"
              onClick={() => setPropMode("bedroom")}
              title="Master Bedroom"
            >
              <BedDouble className="h-3 w-3" />
            </Button>
            <Button
              type="button"
              size="sm"
              variant={propMode === "bare" ? "default" : "outline"}
              className="h-7 px-1 text-[11px]"
              onClick={() => setPropMode("bare")}
            >
              Wall
            </Button>
          </div>
        </div>

        {/* 3. Wall Wrap Layout */}
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Layers className="h-3.5 w-3.5 text-gold-500" />
            Wall Wrap
          </p>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ["single", "1 Wall"],
                ["corner", "2 Walls"],
                ["alcove", "3 Walls"]
              ] as const
            ).map(([mode, label]) => (
              <Button
                key={mode}
                type="button"
                size="sm"
                variant={wrapMode === mode ? "default" : "outline"}
                className="h-7 px-1 text-[11px]"
                onClick={() => setWrapMode(mode)}
              >
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* 4. Real Wall Size in 3D */}
        <div>
          <p className="mb-1.5 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            <Ruler className="h-3.5 w-3.5 text-gold-500" />
            Wall Size
          </p>
          <div className="grid grid-cols-4 gap-1">
            {WALL_SIZE_PRESETS.map((preset, idx) => (
              <Button
                key={preset.id}
                type="button"
                size="sm"
                variant={wallPresetIdx === idx ? "default" : "outline"}
                className="h-7 px-1 text-[10px]"
                onClick={() => setWallPresetIdx(idx)}
              >
                {preset.widthFt}ft
              </Button>
            ))}
          </div>
        </div>

        {/* 5. Finish Sheen + 3D Relief */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
            <span className="uppercase tracking-wider">Relief {Math.round((reliefDepth / 2.5) * 100)}%</span>
            <div className="flex gap-1">
              {(["matte", "satin", "metallic"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFinishMode(f)}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold capitalize ${
                    finishMode === f ? "bg-foreground text-background" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {f === "metallic" ? "Foil" : f}
                </button>
              ))}
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={2.5}
            step={0.1}
            value={reliefDepth}
            onChange={(e) => setReliefDepth(Number(e.target.value))}
            className="w-full accent-[#a86b34]"
          />
        </div>

        {/* 6. Pattern Scale & Reset */}
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
            <span className="flex items-center gap-1 uppercase tracking-wider">
              <Eye className="h-3 w-3 text-gold-500" />
              Scale {patternScale.toFixed(1)}×
            </span>
            <button
              type="button"
              onClick={() => {
                setPatternScale(1);
                setReliefDepth(category === "3D" ? 2.0 : 1.15);
                setWrapMode("corner");
                setLedCoveOn(true);
                setAutoRotate(false);
                applyCameraPreset("angle");
              }}
              className="inline-flex items-center gap-1 text-[10px] font-bold text-gold-500 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.8}
            step={0.05}
            value={patternScale}
            onChange={(e) => setPatternScale(Number(e.target.value))}
            className="w-full accent-[#a86b34]"
          />
        </div>
      </div>
    </div>
  );
}
