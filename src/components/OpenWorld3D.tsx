import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { education, languages } from "../lib/content";
import { usePortfolio } from "../lib/portfolioStore";
import "./openWorld3D.css";

interface LocationZone {
  x: number;
  z: number;
  r: number;
  name: string;
  type:
    | "about"
    | "experience"
    | "skills"
    | "projects"
    | "education"
    | "contact"
    | "secret";
  short: string;
  title: string;
}

const WORLD = 900;
const WATER_Y = -1.2;
const ROAD_H = 0.4;
const MAP_MINI = 140;
const MAP_BIG = 420;

const LOCATIONS: LocationZone[] = [
  {
    x: 0,
    z: 40,
    r: 24,
    name: "FOREST LOOKOUT — ABOUT ME",
    type: "about",
    short: "Forest Lookout",
    title: "About Me",
  },
  {
    x: -180,
    z: -120,
    r: 24,
    name: "WORKSHOP CABIN — EXPERIENCE",
    type: "experience",
    short: "Workshop Cabin",
    title: "Work Experience",
  },
  {
    x: 210,
    z: -200,
    r: 28,
    name: "SKILLSTONE MOUNTAIN — SKILLS",
    type: "skills",
    short: "Skillstone Mountain",
    title: "Technical Skills",
  },
  {
    x: 60,
    z: 230,
    r: 36,
    name: "PROJECT VILLAGE — PROJECTS",
    type: "projects",
    short: "Project Village",
    title: "Projects & Builds",
  },
  {
    x: -260,
    z: 150,
    r: 24,
    name: "LEARNING CAMP — EDUCATION",
    type: "education",
    short: "Learning Camp",
    title: "Education & Certifications",
  },
  {
    x: 300,
    z: 120,
    r: 24,
    name: "SIGNAL HILL — CONTACT",
    type: "contact",
    short: "Signal Hill",
    title: "Contact & Links",
  },
  {
    x: -60,
    z: -300,
    r: 22,
    name: "HIDDEN GROVE — SECRET",
    type: "secret",
    short: "Hidden Grove",
    title: "A Secret Place",
  },
];

const LAKE = { x: 150, z: 20, r: 120 };
const POND = { x: -300, z: -40, r: 48 };
const MOUNTAINS = [
  { x: 250, z: -280, r: 150, h: 60 },
  { x: -380, z: -300, r: 170, h: 48 },
  { x: 420, z: 330, r: 160, h: 40 },
  { x: -420, z: 380, r: 150, h: 44 },
  { x: 380, z: -40, r: 90, h: 30 },
];
const ROADS: [number, number][] = [
  [0, 1],
  [0, 3],
  [3, 5],
  [5, 2],
  [2, 0],
  [1, 4],
  [1, 6],
  [4, 0],
];
const VX = 60;
const VZ = 230;
const PATHS: [number, number, number, number][] = [
  [VX - 80, VZ, VX + 80, VZ],
  [VX, VZ - 80, VX, VZ + 80],
];
const THS: [number, number][] = [
  [-95, 45],
  [200, -150],
  [-200, -250],
];
const CAMPS: [number, number][] = [
  [30, 90],
  [-250, -20],
];
const FARM = { x: 150, z: 300 };
const MILL = { x: -40, z: 130 };
const KEEPOUT = [
  { x: VX, z: VZ, r: 95 },
  { x: FARM.x, z: FARM.z, r: 32 },
  { x: MILL.x, z: MILL.z, r: 22 },
  { x: THS[0][0], z: THS[0][1], r: 12 },
  { x: THS[1][0], z: THS[1][1], r: 12 },
  { x: THS[2][0], z: THS[2][1], r: 12 },
  { x: CAMPS[0][0], z: CAMPS[0][1], r: 15 },
  { x: CAMPS[1][0], z: CAMPS[1][1], r: 15 },
];

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function segDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
) {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

function roadDist(x: number, z: number) {
  let d = 1e9;
  for (const [a, b] of ROADS) {
    const A = LOCATIONS[a];
    const B = LOCATIONS[b];
    d = Math.min(d, segDist(x, z, A.x, A.z, B.x, B.z));
  }
  for (const p of PATHS) {
    d = Math.min(d, segDist(x, z, p[0], p[1], p[2], p[3]));
  }
  return d;
}

function baseHeight(x: number, z: number) {
  let h =
    Math.sin(x * 0.013) * Math.cos(z * 0.015) * 5 +
    Math.sin(x * 0.05 + 2) * Math.sin(z * 0.047) * 1.6 +
    Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.5;
  for (const m of MOUNTAINS) {
    const d = Math.hypot(x - m.x, z - m.z) / m.r;
    if (d < 1.4) h += m.h * Math.exp(-d * d * 2.2);
  }
  for (const w of [LAKE, POND]) {
    const d = Math.hypot(x - w.x, z - w.z) / w.r;
    if (d < 1.3) h -= 10 * Math.exp(-d * d * 2.5);
  }
  return h;
}

function heightAt(x: number, z: number) {
  let h = baseHeight(x, z);
  const road = roadDist(x, z);
  if (road < 26) {
    const t = Math.min(1, Math.max(0, (road - 7) / 19));
    const s = t * t * (3 - 2 * t);
    h = ROAD_H * (1 - s) + h * s;
  }
  for (const L of LOCATIONS) {
    const d = Math.hypot(x - L.x, z - L.z);
    if (d < L.r + 16) {
      const t = Math.min(1, Math.max(0, (d - L.r) / 16));
      const s = t * t * (3 - 2 * t);
      h = ROAD_H * (1 - s) + h * s;
    }
  }
  return h;
}

function worldToMap(x: number, z: number, size: number): [number, number] {
  return [(x / WORLD * 0.5 + 0.5) * size, (z / WORLD * 0.5 + 0.5) * size];
}

export default function OpenWorld3D({
  onSwitchFullView,
  onOpenResume,
}: {
  onSwitchFullView: () => void;
  onOpenResume: () => void;
}) {
  const { state } = usePortfolio();
  const { profile, social, about, skills, projects } = state;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const bigmapRef = useRef<HTMLCanvasElement | null>(null);

  const [isMobileDevice] = useState(
    () =>
      typeof window !== "undefined" &&
      "matchMedia" in window &&
      window.matchMedia("(pointer:coarse)").matches
  );
  const ultra = !isMobileDevice;

  const [loadPct, setLoadPct] = useState(0);
  const [loadMsg, setLoadMsg] = useState(
    ultra ? "PAINTING ULTRA TEXTURES…" : "GENERATING WORLD…"
  );
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [night, setNight] = useState(false);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [nearLoc, setNearLoc] = useState<LocationZone | null>(null);
  const [activePanel, setActivePanel] = useState<LocationZone | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [discoveredCount, setDiscoveredCount] = useState(0);
  const [orbCount, setOrbCount] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Refs shared with the animation loop
  const runningRef = useRef(false);
  const startedRef = useRef(false);
  const nightRef = useRef(false);
  const nearLocRef = useRef<LocationZone | null>(null);
  const discoveredRef = useRef<Set<string>>(new Set());
  const seenToastRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef({ l: false, r: false, g: false, b: false });

  const worldActionsRef = useRef<{
    applyTime: (isNight: boolean) => void;
    fastTravel: (loc: LocationZone) => void;
    drawBigMap: () => void;
    startAudio: () => void;
    openZonePanel: (loc: LocationZone) => void;
    closeOverlays: () => void;
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let rafId = 0;

    const TEX = ultra ? 2048 : 1024;
    const TSEG = ultra ? 220 : 140;
    const TREE_N = ultra ? 950 : 600;
    const GRASS_N = ultra ? 2600 : 1000;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xd6e4cc, 110, 560);
    scene.background = new THREE.Color(0xa8cdb6);

    const camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.1,
      3200
    );

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ultra ? 2.2 : 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.id = "ow-game";
    mount.appendChild(renderer.domElement);

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    const hemi = new THREE.HemisphereLight(0xdff2e0, 0x2a3a26, 0.9);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff2d4, 1.25);
    sun.castShadow = true;
    const SM = ultra ? 4096 : 2048;
    sun.shadow.mapSize.set(SM, SM);
    sun.shadow.camera.left = -180;
    sun.shadow.camera.right = 180;
    sun.shadow.camera.top = 180;
    sun.shadow.camera.bottom = -180;
    sun.shadow.camera.far = 900;
    sun.shadow.bias = -0.0006;
    sun.shadow.camera.updateProjectionMatrix();
    scene.add(sun, sun.target);

    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(16, 20, 20),
      new THREE.MeshBasicMaterial({ color: 0xfff6dd, fog: false })
    );
    const sunGlow = new THREE.Mesh(
      new THREE.SphereGeometry(52, 20, 20),
      new THREE.MeshBasicMaterial({
        color: 0xffedb8,
        transparent: true,
        opacity: 0.22,
        fog: false,
        depthWrite: false,
      })
    );
    scene.add(sunDisc, sunGlow);

    const skyGeo = new THREE.SphereGeometry(1600, 24, 16);
    skyGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(
        new Float32Array(skyGeo.attributes.position.count * 3),
        3
      )
    );
    const sky = new THREE.Mesh(
      skyGeo,
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    scene.add(sky);

    const C_DT = new THREE.Color(0x7fb7dd);
    const C_DB = new THREE.Color(0xeaf2dc);
    const C_NT = new THREE.Color(0x060b18);
    const C_NB = new THREE.Color(0x17243c);
    const paintSky = (nm: boolean) => {
      const pos = skyGeo.attributes.position;
      const col = skyGeo.attributes.color;
      const top = nm ? C_NT : C_DT;
      const bot = nm ? C_NB : C_DB;
      const tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const t = Math.max(0, Math.min(1, (pos.getY(i) + 1600) / 3200));
        tmp.copy(bot).lerp(top, t);
        col.setXYZ(i, tmp.r, tmp.g, tmp.b);
      }
      col.needsUpdate = true;
    };
    paintSky(false);

    const colliders: { x: number; z: number; r: number }[] = [];
    const addCollider = (x: number, z: number, r: number) =>
      colliders.push({ x, z, r });

    const lamps: THREE.Mesh[] = [];
    const winMats: THREE.MeshLambertMaterial[] = [];
    const fires: THREE.Mesh[] = [];
    const clusters: { x: number; z: number; r: number }[] = [];
    const orbs: THREE.Mesh[] = [];

    let beaconMesh: THREE.Mesh | null = null;
    let millHub: THREE.Group | null = null;
    let boatGroup: THREE.Group | null = null;
    let headlight: THREE.SpotLight | null = null;
    let fireflies: THREE.Points | null = null;
    let ffBase: Float32Array | null = null;
    let cloudMat: THREE.MeshLambertMaterial | null = null;

    const applyTime = (isNight: boolean) => {
      nightRef.current = isNight;
      if (!isNight) {
        (scene.fog as THREE.Fog).color.set(0xd6e4cc);
        (scene.fog as THREE.Fog).far = 560;
        hemi.intensity = 0.9;
        sun.intensity = 1.25;
        sun.color.set(0xfff2d4);
        if (headlight) headlight.intensity = 0;
      } else {
        (scene.fog as THREE.Fog).color.set(0x0e1928);
        (scene.fog as THREE.Fog).far = 400;
        hemi.intensity = 0.28;
        sun.intensity = 0.4;
        sun.color.set(0x9db8e8);
        if (headlight) headlight.intensity = 2.4;
      }
      sunDisc.visible = sunGlow.visible = !isNight;
      paintSky(isNight);
      if (cloudMat) cloudMat.color.set(isNight ? 0x2a3850 : 0xffffff);
      for (const bulb of lamps) {
        (bulb.material as THREE.MeshLambertMaterial).emissiveIntensity = isNight
          ? 1
          : 0.05;
      }
      for (const m of winMats) m.emissiveIntensity = isNight ? 1.15 : 0.35;
      if (fireflies) fireflies.visible = isNight;
    };

    const buildTerrain = () =>
      new Promise<void>((resolve) => {
        const geo = new THREE.PlaneGeometry(WORLD * 2, WORLD * 2, TSEG, TSEG);
        geo.rotateX(-Math.PI / 2);
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          pos.setY(i, heightAt(pos.getX(i), pos.getZ(i)));
        }
        geo.computeVertexNormals();

        const c = document.createElement("canvas");
        c.width = c.height = TEX;
        const ctx = c.getContext("2d")!;
        const img = ctx.createImageData(TEX, TEX);
        let row = 0;
        const CHUNK = TEX > 1024 ? 32 : 64;

        const paintRows = () => {
          if (disposed) {
            resolve();
            return;
          }
          const end = Math.min(TEX, row + CHUNK);
          for (let py = row; py < end; py++) {
            for (let px = 0; px < TEX; px++) {
              const x = (px / TEX - 0.5) * WORLD * 2;
              const z = (py / TEX - 0.5) * WORLD * 2;
              const h = heightAt(x, z);
              let r: number;
              let g: number;
              let b: number;
              const n = Math.sin(x * 0.7) * Math.cos(z * 0.8) * 0.5 + 0.5;
              const n2 = Math.sin(x * 2.3) * Math.cos(z * 2.1) * 0.5 + 0.5;
              if (h < WATER_Y + 0.6) {
                r = 178 + n2 * 12;
                g = 160 + n2 * 10;
                b = 120;
              } else if (h > 26) {
                const t = Math.min(1, (h - 26) / 34);
                r = 110 + t * 60;
                g = 112 + t * 60;
                b = 108 + t * 62;
              } else {
                const v = 32 + n * 26 + n2 * 10;
                r = 52 + v * 0.4;
                g = 92 + v;
                b = 44 + v * 0.3;
              }
              const road = roadDist(x, z);
              if (road < 6) {
                r = 146 + n2 * 8;
                g = 116 + n2 * 6;
                b = 78;
              } else if (road < 9) {
                const t = (road - 6) / 3;
                r = r * t + 146 * (1 - t);
                g = g * t + 116 * (1 - t);
                b = b * t + 78 * (1 - t);
              }
              const i = (py * TEX + px) * 4;
              img.data[i] = r;
              img.data[i + 1] = g;
              img.data[i + 2] = b;
              img.data[i + 3] = 255;
            }
          }
          row = end;
          setLoadPct(Math.round((0.03 + (row / TEX) * 0.42) * 100));
          if (row < TEX) {
            window.setTimeout(paintRows, 0);
          } else {
            ctx.putImageData(img, 0, 0);
            const tex = new THREE.CanvasTexture(c);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            const mesh = new THREE.Mesh(
              geo,
              new THREE.MeshLambertMaterial({ map: tex })
            );
            mesh.receiveShadow = true;
            scene.add(mesh);
            resolve();
          }
        };
        paintRows();
      });

    // Water & animated waves
    const waterMat = new THREE.MeshPhongMaterial({
      color: 0x3f9db4,
      transparent: true,
      opacity: 0.78,
      shininess: 160,
      specular: 0x9fdcff,
    });
    const fallMat = new THREE.MeshPhongMaterial({
      color: 0xbfe8f5,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const waveGeo = new THREE.PlaneGeometry(
      LAKE.r * 2.3,
      LAKE.r * 2.3,
      ultra ? 44 : 28,
      ultra ? 44 : 28
    );

    const buildWater = () => {
      const w = new THREE.Mesh(
        new THREE.PlaneGeometry(WORLD * 2, WORLD * 2),
        waterMat
      );
      w.rotation.x = -Math.PI / 2;
      w.position.y = WATER_Y;
      scene.add(w);

      waveGeo.rotateX(-Math.PI / 2);
      const waveMesh = new THREE.Mesh(waveGeo, waterMat.clone());
      (waveMesh.material as THREE.MeshPhongMaterial).opacity = 0.55;
      waveMesh.position.set(LAKE.x, WATER_Y + 0.03, LAKE.z);
      scene.add(waveMesh);

      const fall = new THREE.Mesh(new THREE.PlaneGeometry(14, 22), fallMat);
      fall.position.set(LAKE.x - LAKE.r * 0.9, WATER_Y + 11, LAKE.z + 30);
      fall.rotation.y = Math.PI / 2.4;
      scene.add(fall);
    };

    const treeSpot = (x: number, z: number) => {
      if (Math.abs(x) > WORLD - 15 || Math.abs(z) > WORLD - 15) return false;
      if (heightAt(x, z) < WATER_Y + 0.7) return false;
      if (roadDist(x, z) < 9) return false;
      for (const L of LOCATIONS)
        if (Math.hypot(x - L.x, z - L.z) < L.r + 4) return false;
      for (const k of KEEPOUT)
        if (Math.hypot(x - k.x, z - k.z) < k.r) return false;
      return true;
    };

    const buildVegetation = () => {
      let tries = 0;
      while (clusters.length < 44 && tries++ < 600) {
        const x = rand(-WORLD + 40, WORLD - 40);
        const z = rand(-WORLD + 40, WORLD - 40);
        if (!treeSpot(x, z)) continue;
        let ok = true;
        for (const c of clusters) {
          if (Math.hypot(x - c.x, z - c.z) < 52) {
            ok = false;
            break;
          }
        }
        if (ok) clusters.push({ x, z, r: rand(24, 40) });
      }

      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const s = new THREE.Vector3();
      const s2 = new THREE.Vector3();
      const p = new THREE.Vector3();

      const trunk = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.35, 0.6, 5, 7),
        new THREE.MeshLambertMaterial({ color: 0x6b4a2e }),
        TREE_N
      );
      const lowC = new THREE.InstancedMesh(
        new THREE.ConeGeometry(3.3, 8.5, 8),
        new THREE.MeshLambertMaterial({ color: 0x2f6b34 }),
        TREE_N
      );
      const topC = new THREE.InstancedMesh(
        new THREE.ConeGeometry(2.3, 6, 8),
        new THREE.MeshLambertMaterial({ color: 0x3d7c3a }),
        TREE_N
      );
      trunk.castShadow = lowC.castShadow = topC.castShadow = true;

      let i = 0;
      const placeTree = (x: number, z: number) => {
        if (i >= TREE_N) return;
        const y = heightAt(x, z);
        const sc = rand(0.7, 1.5);
        q.setFromEuler(new THREE.Euler(0, rand(0, 6.28), 0));
        s.set(sc, sc, sc);
        m.compose(p.set(x, y + 2.5 * sc, z), q, s);
        trunk.setMatrixAt(i, m);
        m.compose(p.set(x, y + 7.8 * sc, z), q, s);
        lowC.setMatrixAt(i, m);
        s2.set(sc * 0.72, sc * 0.75, sc * 0.72);
        m.compose(p.set(x, y + 10.6 * sc, z), q, s2);
        topC.setMatrixAt(i, m);
        addCollider(x, z, 0.85 * sc);
        i++;
      };

      for (const c of clusters) {
        const n = 9 + Math.floor(rand(0, 10));
        for (let k = 0; k < n; k++) {
          const a = rand(0, 6.28);
          const rr = Math.sqrt(Math.random()) * c.r;
          const x = c.x + Math.cos(a) * rr;
          const z = c.z + Math.sin(a) * rr;
          if (treeSpot(x, z)) placeTree(x, z);
        }
      }
      let guard = 0;
      while (i < TREE_N && guard++ < 6000) {
        const x = rand(-WORLD, WORLD);
        const z = rand(-WORLD, WORLD);
        if (treeSpot(x, z)) placeTree(x, z);
      }
      trunk.count = lowC.count = topC.count = i;
      scene.add(trunk, lowC, topC);

      const B = 220;
      const bush = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1.1, 7, 6),
        new THREE.MeshLambertMaterial({ color: 0x3d7a3a }),
        B
      );
      const rock = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(1.2, 0),
        new THREE.MeshLambertMaterial({ color: 0x8b8f8a }),
        B
      );
      bush.castShadow = rock.castShadow = true;

      const scatter = (fn: (k: number, x: number, z: number) => void) => {
        let k = 0;
        let g = 0;
        while (k < B && g++ < B * 14) {
          const x = rand(-WORLD, WORLD);
          const z = rand(-WORLD, WORLD);
          if (heightAt(x, z) < WATER_Y + 0.6 || roadDist(x, z) < 8) continue;
          fn(k, x, z);
          k++;
        }
      };

      scatter((k, x, z) => {
        const scl = rand(0.5, 1.5);
        q.setFromEuler(new THREE.Euler(0, rand(0, 6), 0));
        s.set(scl, scl * 0.8, scl);
        m.compose(p.set(x, heightAt(x, z) + 0.4 * scl, z), q, s);
        bush.setMatrixAt(k, m);
      });
      scatter((k, x, z) => {
        const rs = rand(0.6, 2);
        q.setFromEuler(new THREE.Euler(rand(0, 3), rand(0, 3), rand(0, 3)));
        m.compose(p.set(x, heightAt(x, z) + 0.3, z), q, s.set(rs, rand(0.5, 1.4), rs));
        rock.setMatrixAt(k, m);
        if (rs > 1.1) addCollider(x, z, rs * 0.95);
      });
      scene.add(bush, rock);

      const F = 340;
      const fl = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.26, 6, 5),
        new THREE.MeshLambertMaterial({ color: 0xe8b4c8 }),
        F
      );
      let fk = 0;
      let fg = 0;
      while (fk < F && fg++ < F * 14) {
        const x = rand(-WORLD, WORLD);
        const z = rand(-WORLD, WORLD);
        if (heightAt(x, z) < WATER_Y + 0.6 || roadDist(x, z) < 8) continue;
        m.compose(p.set(x, heightAt(x, z) + 0.25, z), q.identity(), s.set(1, 1, 1));
        fl.setMatrixAt(fk++, m);
      }
      fl.count = fk;
      scene.add(fl);

      const gr = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.32, 1, 4),
        new THREE.MeshLambertMaterial({ color: 0x4a8a3f }),
        GRASS_N
      );
      let gk = 0;
      let gg = 0;
      while (gk < GRASS_N && gg++ < GRASS_N * 10) {
        const x = rand(-WORLD, WORLD);
        const z = rand(-WORLD, WORLD);
        if (heightAt(x, z) < WATER_Y + 0.5 || roadDist(x, z) < 5) continue;
        const scl = rand(0.6, 1.3);
        q.setFromEuler(new THREE.Euler(0, rand(0, 6), rand(-0.1, 0.1)));
        m.compose(p.set(x, heightAt(x, z) + 0.45 * scl, z), q, s.set(scl, scl, scl));
        gr.setMatrixAt(gk++, m);
      }
      gr.count = gk;
      scene.add(gr);
    };

    // Props & Architecture builders
    const F_P: THREE.Matrix4[] = [];
    const F_R: THREE.Matrix4[] = [];
    const B_L: THREE.Matrix4[] = [];
    const C_L: THREE.Matrix4[] = [];
    const _m4 = new THREE.Matrix4();
    const _q = new THREE.Quaternion();
    const _s1 = new THREE.Vector3(1, 1, 1);
    const _p = new THREE.Vector3();

    const makeInstanced = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      list: THREE.Matrix4[],
      shadow: boolean
    ) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((mat4, idx) => im.setMatrixAt(idx, mat4));
      im.castShadow = shadow;
      scene.add(im);
    };

    const cabin = (
      x: number,
      z: number,
      w: number,
      d: number,
      h: number,
      color: number,
      ry = 0
    ) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshLambertMaterial({ color })
      );
      body.position.y = h / 2;
      body.castShadow = body.receiveShadow = true;
      g.add(body);

      const roof = new THREE.Mesh(
        new THREE.CylinderGeometry(0, w * 0.78, 2.6, 4),
        new THREE.MeshLambertMaterial({ color: 0x4a3320 })
      );
      roof.position.y = h + 1.3;
      roof.rotation.y = Math.PI / 4;
      roof.scale.z = d / w;
      roof.castShadow = true;
      g.add(roof);

      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 2.2, 0.2),
        new THREE.MeshLambertMaterial({ color: 0x2e2015 })
      );
      door.position.set(0, 1.1, d / 2 + 0.05);
      g.add(door);

      const winM = new THREE.MeshLambertMaterial({
        color: 0xffe9b0,
        emissive: 0xffd890,
        emissiveIntensity: 0.35,
      });
      winMats.push(winM);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.1, 0.15), winM);
      win.position.set((w / 2) * 0.5, h * 0.58, d / 2 + 0.05);
      g.add(win);

      if (w >= 6.5) {
        const chim = new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 2.2, 0.8),
          new THREE.MeshLambertMaterial({ color: 0x7d7468 })
        );
        chim.position.set(w * 0.28, h + 1.6, -d * 0.22);
        chim.castShadow = true;
        g.add(chim);
      }

      g.position.set(x, heightAt(x, z), z);
      g.rotation.y = ry;
      scene.add(g);
      addCollider(x, z, Math.max(w, d) * 0.62 + 0.4);
    };

    const lamp = (x: number, z: number, fy?: number) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 6),
        new THREE.MeshLambertMaterial({ color: 0x333940 })
      );
      pole.position.y = 3;
      pole.castShadow = true;
      g.add(pole);

      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.45, 10, 10),
        new THREE.MeshLambertMaterial({
          color: 0xfff3c0,
          emissive: 0xffd890,
          emissiveIntensity: 0.05,
        })
      );
      bulb.position.y = 6.1;
      g.add(bulb);
      lamps.push(bulb);
      g.position.set(x, fy !== undefined ? fy : heightAt(x, z), z);
      scene.add(g);
      if (fy === undefined) addCollider(x, z, 0.45);
    };

    const signpost = (x: number, z: number, text: string, ry = 0) => {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 3),
        new THREE.MeshLambertMaterial({ color: 0x5c3f26 })
      );
      pole.position.y = 1.5;
      g.add(pole);

      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#3a2a18";
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = "#c9b470";
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = "#f0e6c4";
      ctx.font = "700 46px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(text, 256, 82);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      const bm = new THREE.MeshLambertMaterial({ map: tex });
      const dm = new THREE.MeshLambertMaterial({ color: 0x3a2a18 });
      const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.9, 0.12), [
        dm,
        dm,
        dm,
        dm,
        bm,
        dm,
      ]);
      board.position.y = 2.6;
      g.add(board);
      g.position.set(x, heightAt(x, z), z);
      g.rotation.y = ry;
      scene.add(g);
      addCollider(x, z, 0.4);
    };

    const fenceSeg = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 1) return;
      const n = Math.max(1, Math.round(len / 2.4));
      const ux = (x2 - x1) / len;
      const uz = (z2 - z1) / len;
      const ry = Math.atan2(ux, uz);
      _q.setFromEuler(new THREE.Euler(0, ry, 0));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = x1 + (x2 - x1) * t;
        const z = z1 + (z2 - z1) * t;
        _m4.compose(_p.set(x, heightAt(x, z) + 0.6, z), _q, _s1);
        F_P.push(_m4.clone());
        addCollider(x, z, 0.22);
      }
      const mx = (x1 + x2) / 2;
      const mz = (z1 + z2) / 2;
      const my = heightAt(mx, mz);
      const sl = new THREE.Vector3(1, 1, len);
      for (const h of [0.5, 0.9]) {
        _m4.compose(_p.set(mx, my + h, mz), _q, sl);
        F_R.push(_m4.clone());
      }
    };

    const fenceRect = (cx: number, cz: number, hw: number, hd: number) => {
      fenceSeg(cx - hw, cz - hd, cx + hw, cz - hd);
      fenceSeg(cx + hw, cz - hd, cx + hw, cz + hd);
      fenceSeg(cx + hw, cz + hd, cx - hw, cz + hd);
      fenceSeg(cx - hw, cz + hd, cx - hw, cz - hd);
    };

    const barrel = (x: number, z: number) => {
      _q.setFromEuler(new THREE.Euler(0, rand(0, 6), 0));
      _m4.compose(_p.set(x, heightAt(x, z) + 0.45, z), _q, _s1);
      B_L.push(_m4.clone());
      addCollider(x, z, 0.55);
    };

    const crate = (x: number, z: number, ry = 0) => {
      _q.setFromEuler(new THREE.Euler(0, ry, 0));
      _m4.compose(_p.set(x, heightAt(x, z) + 0.45, z), _q, _s1);
      C_L.push(_m4.clone());
      addCollider(x, z, 0.6);
    };

    const buildPlaces = () => {
      // 0: Forest Lookout
      const lg = new THREE.Group();
      for (const [lx, lz] of [
        [-2.5, -2.5],
        [2.5, -2.5],
        [-2.5, 2.5],
        [2.5, 2.5],
      ]) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.25, 0.3, 7),
          new THREE.MeshLambertMaterial({ color: 0x5c3f26 })
        );
        leg.position.set(lx, 3.5, lz);
        leg.castShadow = true;
        lg.add(leg);
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.14, 3.6),
          new THREE.MeshLambertMaterial({ color: 0x5c3f26 })
        );
        post.position.set(lx * 0.95, 9, lz * 0.95);
        lg.add(post);
      }
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(7, 0.4, 7),
        new THREE.MeshLambertMaterial({ color: 0x8a6138 })
      );
      deck.position.y = 7;
      deck.castShadow = true;
      lg.add(deck);
      const lroof = new THREE.Mesh(
        new THREE.ConeGeometry(5.6, 2.6, 4),
        new THREE.MeshLambertMaterial({ color: 0x4a3320 })
      );
      lroof.position.y = 11.4;
      lroof.rotation.y = Math.PI / 4;
      lroof.castShadow = true;
      lg.add(lroof);
      lg.position.set(LOCATIONS[0].x, heightAt(LOCATIONS[0].x, LOCATIONS[0].z), LOCATIONS[0].z);
      scene.add(lg);
      addCollider(LOCATIONS[0].x, LOCATIONS[0].z, 3.6);

      // 1: Workshop Cabin (Dwinsoft Internship)
      cabin(LOCATIONS[1].x, LOCATIONS[1].z, 10, 8, 4.5, 0x4a5568);

      // 2: Skillstone Mountain
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.28;
        const sx = LOCATIONS[2].x + Math.cos(a) * 8;
        const sz = LOCATIONS[2].z + Math.sin(a) * 8;
        const st = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 3.4 + i * 0.4, 1),
          new THREE.MeshLambertMaterial({
            color: 0x6f7d8c,
            emissive: 0xc9b470,
            emissiveIntensity: 0.15,
          })
        );
        st.position.set(sx, heightAt(sx, sz) + 2, sz);
        st.rotation.y = -a;
        st.castShadow = true;
        scene.add(st);
        addCollider(sx, sz, 1.5);
      }

      // 3: Project Village
      const pal = [0x8a6138, 0x7a5230, 0x6b5a3a, 0x5c4a32, 0x9a7a48, 0x8a5a3a];
      for (const dx of [-60, -40, -20, 20, 40, 60]) {
        cabin(
          VX + dx,
          VZ - 14,
          6 + rand(0, 2),
          5 + rand(0, 1.5),
          3.5 + rand(0, 0.7),
          pal[Math.floor(rand(0, pal.length))],
          0
        );
        cabin(
          VX + dx,
          VZ + 14,
          6 + rand(0, 2),
          5 + rand(0, 1.5),
          3.5 + rand(0, 0.7),
          pal[Math.floor(rand(0, pal.length))],
          Math.PI
        );
      }
      for (const dz of [-60, -40, -20, 20, 40, 60]) {
        cabin(
          VX - 14,
          VZ + dz,
          6 + rand(0, 2),
          5 + rand(0, 1.5),
          3.5 + rand(0, 0.7),
          pal[Math.floor(rand(0, pal.length))],
          Math.PI / 2
        );
        cabin(
          VX + 14,
          VZ + dz,
          6 + rand(0, 2),
          5 + rand(0, 1.5),
          3.5 + rand(0, 0.7),
          pal[Math.floor(rand(0, pal.length))],
          -Math.PI / 2
        );
      }
      fenceRect(VX - 46, VZ - 14, 8, 7);
      fenceRect(VX + 46, VZ + 14, 8, 7);
      fenceRect(VX - 14, VZ - 46, 7, 8);
      fenceRect(VX + 14, VZ + 46, 7, 8);

      // Well
      const wg = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 1.4, 1.1, 14),
        new THREE.MeshLambertMaterial({ color: 0x8b8f8a })
      );
      ring.position.y = 0.55;
      ring.castShadow = true;
      wg.add(ring);
      for (const lx of [-1.1, 1.1]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 2.4),
          new THREE.MeshLambertMaterial({ color: 0x5c3f26 })
        );
        post.position.set(lx, 1.7, 0);
        wg.add(post);
      }
      const wroof = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, 1, 4),
        new THREE.MeshLambertMaterial({ color: 0x4a3320 })
      );
      wroof.position.y = 3.3;
      wroof.rotation.y = Math.PI / 4;
      wroof.castShadow = true;
      wg.add(wroof);
      wg.position.set(VX + 8, heightAt(VX + 8, VZ + 8), VZ + 8);
      scene.add(wg);
      addCollider(VX + 8, VZ + 8, 1.9);

      barrel(VX - 11, VZ + 6);
      barrel(VX + 6, VZ + 11);
      crate(VX + 12, VZ + 4, 0.4);
      crate(VX - 6, VZ - 12, 0.2);

      // Village gates & signs
      for (const [gx, gz, gry] of [
        [VX - 80, VZ, 0],
        [VX, VZ - 80, Math.PI / 2],
      ]) {
        const gg = new THREE.Group();
        const wmat = new THREE.MeshLambertMaterial({ color: 0x5c3f26 });
        for (const side of [-5, 5]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5), wmat);
          p.position.set(0, 2.5, side);
          p.castShadow = true;
          gg.add(p);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 10.6), wmat);
        beam.position.y = 4.7;
        gg.add(beam);
        const groof = new THREE.Mesh(
          new THREE.BoxGeometry(1.6, 0.22, 11.4),
          new THREE.MeshLambertMaterial({ color: 0x4a3320 })
        );
        groof.position.y = 5.15;
        groof.castShadow = true;
        gg.add(groof);
        gg.position.set(gx, heightAt(gx, gz), gz);
        gg.rotation.y = gry;
        scene.add(gg);
        addCollider(gx + Math.sin(gry) * -5, gz + Math.cos(gry) * -5, 0.5);
        addCollider(gx + Math.sin(gry) * 5, gz + Math.cos(gry) * 5, 0.5);
      }

      signpost(VX - 72, VZ - 9, "PROJECT VILLAGE", Math.PI / 2);
      signpost(VX - 9, VZ - 72, "PLAZA ->", 0);

      for (const p of PATHS) {
        const len = Math.hypot(p[2] - p[0], p[3] - p[1]);
        const n = Math.floor(len / 40);
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const x = p[0] + (p[2] - p[0]) * t;
          const z = p[1] + (p[3] - p[1]) * t;
          const off = i % 2 ? 5.5 : -5.5;
          const ux = (p[2] - p[0]) / len;
          const uz = (p[3] - p[1]) / len;
          const lx = x - uz * off;
          const lz = z + ux * off;
          if (heightAt(lx, lz) > WATER_Y + 0.4) lamp(lx, lz);
        }
      }

      makeInstanced(
        new THREE.CylinderGeometry(0.09, 0.11, 1.3, 6),
        new THREE.MeshLambertMaterial({ color: 0x5c3f26 }),
        F_P,
        true
      );
      makeInstanced(
        new THREE.BoxGeometry(0.09, 0.09, 1),
        new THREE.MeshLambertMaterial({ color: 0x6b4a2e }),
        F_R,
        false
      );
      makeInstanced(
        new THREE.CylinderGeometry(0.42, 0.42, 0.9, 12),
        new THREE.MeshLambertMaterial({ color: 0x7a5230 }),
        B_L,
        true
      );
      makeInstanced(
        new THREE.BoxGeometry(0.9, 0.9, 0.9),
        new THREE.MeshLambertMaterial({ color: 0x9a7a48 }),
        C_L,
        true
      );

      // 4: Learning Camp
      cabin(LOCATIONS[4].x, LOCATIONS[4].z, 12, 9, 5, 0x8a6138);
      const fx = LOCATIONS[4].x + 10;
      const fz = LOCATIONS[4].z + 8;
      const fire = new THREE.Mesh(
        new THREE.ConeGeometry(0.8, 1.6, 6),
        new THREE.MeshLambertMaterial({
          color: 0xff8c3a,
          emissive: 0xff6a20,
          emissiveIntensity: 1,
        })
      );
      fire.position.set(fx, heightAt(fx, fz) + 0.8, fz);
      scene.add(fire);
      fires.push(fire);
      addCollider(fx, fz, 0.8);

      // 5: Signal Tower (Contact)
      const sg = new THREE.Group();
      const smat = new THREE.MeshLambertMaterial({ color: 0xb8433a });
      for (let i = 0; i < 4; i++) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 26), smat);
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        leg.position.set(Math.cos(a) * 2.4, 13, Math.sin(a) * 2.4);
        leg.rotation.z = Math.cos(a) * 0.14;
        leg.rotation.x = -Math.sin(a) * 0.14;
        leg.castShadow = true;
        sg.add(leg);
      }
      beaconMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.9, 10, 10),
        new THREE.MeshLambertMaterial({
          color: 0xffd8d0,
          emissive: 0xff4433,
          emissiveIntensity: 1,
        })
      );
      beaconMesh.position.y = 26.5;
      sg.add(beaconMesh);
      const dish = new THREE.Mesh(
        new THREE.SphereGeometry(2, 12, 12, 0, 6.28, 0, 1.1),
        smat
      );
      dish.position.set(0, 20, 2.6);
      dish.rotation.x = 1.2;
      sg.add(dish);
      sg.position.set(LOCATIONS[5].x, heightAt(LOCATIONS[5].x, LOCATIONS[5].z), LOCATIONS[5].z);
      scene.add(sg);
      addCollider(LOCATIONS[5].x, LOCATIONS[5].z, 3);

      // 6: Hidden Grove
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28;
        const sx = LOCATIONS[6].x + Math.cos(a) * 6;
        const sz = LOCATIONS[6].z + Math.sin(a) * 6;
        const st = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.9),
          new THREE.MeshLambertMaterial({
            color: 0x9db8e8,
            emissive: 0x6f8fe8,
            emissiveIntensity: 0.7,
          })
        );
        st.position.set(sx, heightAt(sx, sz) + 0.7, sz);
        scene.add(st);
        addCollider(sx, sz, 1);
      }

      // Windmill
      const mg = new THREE.Group();
      const cream = new THREE.MeshLambertMaterial({ color: 0xd8cdb4 });
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(1.8, 3, 14, 10),
        cream
      );
      tower.position.y = 7;
      tower.castShadow = true;
      mg.add(tower);
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(3.2, 2.6, 10),
        new THREE.MeshLambertMaterial({ color: 0x8a3a2e })
      );
      cap.position.y = 15.2;
      cap.castShadow = true;
      mg.add(cap);
      millHub = new THREE.Group();
      millHub.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(0.55, 10, 10),
          new THREE.MeshLambertMaterial({ color: 0x5c3f26 })
        )
      );
      for (let i = 0; i < 4; i++) {
        const bl = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 7.2, 0.12),
          new THREE.MeshLambertMaterial({ color: 0xe8dfc8 })
        );
        bl.position.y = 3.6;
        const arm = new THREE.Group();
        arm.add(bl);
        arm.rotation.z = (i * Math.PI) / 2;
        millHub.add(arm);
      }
      millHub.position.set(0, 13.4, 2.6);
      mg.add(millHub);
      mg.position.set(MILL.x, heightAt(MILL.x, MILL.z), MILL.z);
      scene.add(mg);
      addCollider(MILL.x, MILL.z, 3.3);
      signpost(MILL.x + 6, MILL.z + 8, "WINDMILL");

      // Tree houses
      for (const [tx, tz] of THS) {
        const g = new THREE.Group();
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.7, 11, 10),
          new THREE.MeshLambertMaterial({ color: 0x6b4a2e })
        );
        trunk.position.y = 5.5;
        trunk.castShadow = true;
        g.add(trunk);
        const plat = new THREE.Mesh(
          new THREE.BoxGeometry(5.4, 0.35, 5.4),
          new THREE.MeshLambertMaterial({ color: 0x8a6138 })
        );
        plat.position.y = 7.2;
        plat.castShadow = true;
        g.add(plat);
        const hut = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 2.4, 3.4),
          new THREE.MeshLambertMaterial({ color: 0x7a5230 })
        );
        hut.position.set(0, 8.6, -0.6);
        hut.castShadow = true;
        g.add(hut);
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(4.6, 5, 8),
          new THREE.MeshLambertMaterial({ color: 0x2f6b34 })
        );
        canopy.position.y = 13.4;
        canopy.castShadow = true;
        g.add(canopy);
        g.position.set(tx, heightAt(tx, tz), tz);
        scene.add(g);
        addCollider(tx, tz, 1.9);
      }

      // Campsites
      for (const [cx, cz] of CAMPS) {
        for (let k = 0; k < 2; k++) {
          const a = k * 2.4 + rand(0, 0.8);
          const tx = cx + Math.cos(a) * 5;
          const tz = cz + Math.sin(a) * 5;
          const tent = new THREE.Mesh(
            new THREE.ConeGeometry(2.2, 2.1, 4),
            new THREE.MeshLambertMaterial({ color: 0xd9cba8 })
          );
          tent.position.set(tx, heightAt(tx, tz) + 1.05, tz);
          tent.rotation.y = rand(0, 3);
          tent.castShadow = true;
          scene.add(tent);
          addCollider(tx, tz, 1.5);
        }
        const y0 = heightAt(cx, cz);
        const cfire = new THREE.Mesh(
          new THREE.ConeGeometry(0.7, 1.5, 6),
          new THREE.MeshLambertMaterial({
            color: 0xff8c3a,
            emissive: 0xff6a20,
            emissiveIntensity: 1,
          })
        );
        cfire.position.set(cx, y0 + 0.85, cz);
        scene.add(cfire);
        fires.push(cfire);
        addCollider(cx, cz, 1.15);
      }

      // Dock & boat
      const ux = -0.394;
      const uz = 0.919;
      const sx = LAKE.x + ux * (LAKE.r - 4);
      const sz = LAKE.z + uz * (LAKE.r - 4);
      const ex = sx + ux * 18;
      const ez = sz + uz * 18;
      const mx = (sx + ex) / 2;
      const mz = (sz + ez) / 2;
      const len = Math.hypot(ex - sx, ez - sz);
      const ry = Math.atan2(ux, uz);
      const ddeck = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.28, len),
        new THREE.MeshLambertMaterial({ color: 0x8a6138 })
      );
      ddeck.position.set(mx, WATER_Y + 0.65, mz);
      ddeck.rotation.y = ry;
      ddeck.castShadow = true;
      scene.add(ddeck);
      lamp(ex, ez, WATER_Y + 1.2);

      boatGroup = new THREE.Group();
      const hull = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 10),
        new THREE.MeshLambertMaterial({ color: 0x6b4a2e })
      );
      hull.scale.set(0.9, 0.5, 2.2);
      hull.castShadow = true;
      boatGroup.add(hull);
      boatGroup.position.set(ex + 3.5, WATER_Y + 0.25, ez + 1);
      boatGroup.rotation.y = ry + 0.4;
      scene.add(boatGroup);

      // Farm
      cabin(FARM.x, FARM.z, 10, 8, 5, 0x8a3a2e, Math.PI / 2);
      for (const [hx, hz] of [
        [FARM.x - 14, FARM.z + 8],
        [FARM.x - 10, FARM.z + 14],
        [FARM.x + 12, FARM.z + 10],
        [FARM.x + 16, FARM.z + 2],
      ]) {
        const h = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(1.5, 1.5, 1.9, 10),
          new THREE.MeshLambertMaterial({ color: 0xd9b64e })
        );
        body.position.y = 0.95;
        body.castShadow = true;
        h.add(body);
        h.position.set(hx, heightAt(hx, hz), hz);
        scene.add(h);
        addCollider(hx, hz, 1.6);
      }

      // Street lamps along roads
      for (const [a, b] of ROADS) {
        const A = LOCATIONS[a];
        const B = LOCATIONS[b];
        const rlen = Math.hypot(B.x - A.x, B.z - A.z);
        const n = Math.floor(rlen / 70);
        for (let i = 1; i < n; i++) {
          const t = i / n;
          const rux = (B.x - A.x) / rlen;
          const ruz = (B.z - A.z) / rlen;
          const off = i % 2 ? 8 : -8;
          const px = A.x + (B.x - A.x) * t - ruz * off;
          const pz = A.z + (B.z - A.z) * t + rux * off;
          let near = false;
          for (const L of LOCATIONS) {
            if (Math.hypot(px - L.x, pz - L.z) < L.r + 2) near = true;
          }
          if (!near && heightAt(px, pz) > WATER_Y + 0.4) lamp(px, pz);
        }
      }
      signpost(8, 62, "LOOKOUT ->");
      signpost(-158, -98, "DWINSOFT CABIN");
    };

    const buildOrbs = () => {
      const g = new THREE.SphereGeometry(0.7, 12, 12);
      const m = new THREE.MeshLambertMaterial({
        color: 0xf0e6c4,
        emissive: 0xc9b470,
        emissiveIntensity: 1,
      });
      for (const [x, z] of [
        [-90, -40],
        [120, -120],
        [-200, 60],
        [250, -80],
        [-40, 180],
        [180, 180],
        [-320, -60],
        [80, -260],
      ]) {
        const o = new THREE.Mesh(g, m);
        o.position.set(x, heightAt(x, z) + 1.6, z);
        scene.add(o);
        orbs.push(o);
      }
    };

    // Car & Dust
    const car = new THREE.Group();
    const wheels: THREE.Mesh[] = [];
    const buildCar = () => {
      const gold = new THREE.MeshStandardMaterial({
        color: 0xd4b45a,
        metalness: 0.65,
        roughness: 0.28,
      });
      const dark = new THREE.MeshStandardMaterial({
        color: 0x1c222a,
        metalness: 0.4,
        roughness: 0.35,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 4.4), gold);
      body.position.y = 0.95;
      body.castShadow = true;
      car.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.75, 2.1), dark);
      cab.position.set(0, 1.65, -0.2);
      cab.castShadow = true;
      car.add(cab);
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.5, 1.9),
        new THREE.MeshStandardMaterial({
          color: 0x9db8e8,
          transparent: true,
          opacity: 0.55,
          metalness: 0.9,
          roughness: 0.08,
        })
      );
      glass.position.set(0, 1.72, -0.2);
      car.add(glass);

      const wgeo = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 18);
      wgeo.rotateZ(Math.PI / 2);
      for (const [wx, wz] of [
        [-1.05, 1.45],
        [1.05, 1.45],
        [-1.05, -1.45],
        [1.05, -1.45],
      ]) {
        const w = new THREE.Mesh(
          wgeo,
          new THREE.MeshStandardMaterial({
            color: 0x14181e,
            metalness: 0.3,
            roughness: 0.6,
          })
        );
        w.rotation.order = "YXZ";
        w.position.set(wx, 0.48, wz);
        w.castShadow = true;
        car.add(w);
        wheels.push(w);
      }

      for (const lx of [-0.7, 0.7]) {
        const hl = new THREE.Mesh(
          new THREE.SphereGeometry(0.16, 10, 10),
          new THREE.MeshLambertMaterial({
            color: 0xffffff,
            emissive: 0xffe9b0,
            emissiveIntensity: 1,
          })
        );
        hl.position.set(lx, 0.95, 2.22);
        car.add(hl);
      }
      headlight = new THREE.SpotLight(0xffedc0, 0, 60, 0.5, 0.5);
      headlight.position.set(0, 1.4, 2);
      car.add(headlight, headlight.target);
      headlight.target.position.set(0, 0, 16);
      scene.add(car);
    };

    const dust = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(60 * 3).fill(-999), 3)
      ),
      new THREE.PointsMaterial({
        color: 0xb9a27a,
        size: 0.8,
        transparent: true,
        opacity: 0.5,
      })
    );
    const dustLife = new Float32Array(60).fill(0);
    scene.add(dust);

    // Ambient particles
    let leaves: THREE.Points | null = null;
    const leafData: { sp: number; ph: number }[] = [];
    const butterflies: {
      group: THREE.Group;
      w1: THREE.Mesh;
      w2: THREE.Mesh;
      cx: number;
      cz: number;
      ph: number;
      r: number;
      sp: number;
      h: number;
    }[] = [];
    const clouds = new THREE.Group();
    const birds: {
      group: THREE.Group;
      w1: THREE.Mesh;
      w2: THREE.Mesh;
      a: number;
      r: number;
      h: number;
      sp: number;
      ph: number;
    }[] = [];

    const buildParticles = () => {
      const LN = 140;
      const lArr = new Float32Array(LN * 3);
      for (let i = 0; i < LN; i++) {
        const x = rand(-WORLD, WORLD);
        const z = rand(-WORLD, WORLD);
        lArr[i * 3] = x;
        lArr[i * 3 + 1] = heightAt(x, z) + rand(2, 12);
        lArr[i * 3 + 2] = z;
        leafData.push({ sp: rand(0.6, 1.4), ph: rand(0, 9) });
      }
      const lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.BufferAttribute(lArr, 3));
      leaves = new THREE.Points(
        lg,
        new THREE.PointsMaterial({
          color: 0xa8c76a,
          size: 0.5,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        })
      );
      scene.add(leaves);

      const FN = 130;
      const fArr = new Float32Array(FN * 3);
      for (let i = 0; i < FN; i++) {
        const x = rand(-WORLD, WORLD);
        const z = rand(-WORLD, WORLD);
        fArr[i * 3] = x;
        fArr[i * 3 + 1] = heightAt(x, z) + rand(1, 4);
        fArr[i * 3 + 2] = z;
      }
      const fg = new THREE.BufferGeometry();
      fg.setAttribute("position", new THREE.BufferAttribute(fArr, 3));
      fireflies = new THREE.Points(
        fg,
        new THREE.PointsMaterial({
          color: 0xffe9a0,
          size: 0.9,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      fireflies.visible = false;
      scene.add(fireflies);
      ffBase = Float32Array.from(fArr);

      const wingGeo = new THREE.PlaneGeometry(0.5, 0.35);
      for (let i = 0; i < 10; i++) {
        const b = new THREE.Group();
        const m = new THREE.MeshBasicMaterial({
          color: [0xff9a5a, 0xf0e6c4, 0xe8b4c8][i % 3],
          side: THREE.DoubleSide,
        });
        const w1 = new THREE.Mesh(wingGeo, m);
        const w2 = new THREE.Mesh(wingGeo, m);
        w1.position.x = -0.22;
        w2.position.x = 0.22;
        b.add(w1, w2);
        scene.add(b);
        butterflies.push({
          group: b,
          w1,
          w2,
          cx: rand(-700, 700),
          cz: rand(-700, 700),
          ph: rand(0, 9),
          r: rand(4, 10),
          sp: rand(0.5, 1.1),
          h: rand(1.5, 3),
        });
      }

      cloudMat = new THREE.MeshLambertMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.82,
      });
      const cg = new THREE.SphereGeometry(1, 8, 6);
      for (let i = 0; i < 14; i++) {
        const c = new THREE.Mesh(cg, cloudMat);
        c.scale.set(rand(14, 30), rand(4, 7), rand(10, 20));
        c.position.set(rand(-WORLD, WORLD), rand(120, 190), rand(-WORLD, WORLD));
        clouds.add(c);
      }
      scene.add(clouds);

      for (let i = 0; i < 9; i++) {
        const b = new THREE.Group();
        const m = new THREE.MeshBasicMaterial({
          color: 0x2a3328,
          side: THREE.DoubleSide,
        });
        const w1 = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.4), m);
        const w2 = w1.clone();
        w1.position.x = -0.6;
        w2.position.x = 0.6;
        b.add(w1, w2);
        scene.add(b);
        birds.push({
          group: b,
          w1,
          w2,
          a: rand(0, 6.28),
          r: rand(60, 260),
          h: rand(28, 60),
          sp: rand(0.2, 0.45),
          ph: rand(0, 9),
        });
      }
    };

    // Audio
    let audioCtx: AudioContext | null = null;
    let audioOsc: OscillatorNode | null = null;
    let audioGain: GainNode | null = null;
    const startAudio = () => {
      if (audioCtx) return;
      try {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        const c = new Ctx();
        const g = c.createGain();
        g.gain.value = 0;
        g.connect(c.destination);
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = 60;
        o.connect(g);
        o.start();
        audioCtx = c;
        audioOsc = o;
        audioGain = g;
      } catch {
        // Audio optional
      }
    };

    const vel = { speed: 0, heading: 0 };
    let pitchS = 0;
    let rollS = 0;
    let steerVis = 0;
    let shake = 0;
    let lastWaterToast = 0;
    let lastHudUpdate = 0;

    const drawMap = (
      ctx: CanvasRenderingContext2D,
      size: number,
      detail: boolean
    ) => {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = "#d5dfc0";
      ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#b9d2a0";
      for (const c of clusters) {
        const [x, z] = worldToMap(c.x, c.z, size);
        ctx.beginPath();
        ctx.arc(x, z, (c.r * size) / (2 * WORLD), 0, 7);
        ctx.fill();
      }
      for (const w of [LAKE, POND]) {
        const [cx, cz] = worldToMap(w.x, w.z, size);
        ctx.fillStyle = "#c8c3a8";
        ctx.beginPath();
        ctx.arc(cx, cz, ((w.r + 8) * size) / (2 * WORLD), 0, 7);
        ctx.fill();
        ctx.fillStyle = "#7fb3c4";
        ctx.beginPath();
        ctx.arc(cx, cz, (w.r * size) / (2 * WORLD), 0, 7);
        ctx.fill();
      }
      const line = (
        x1: number,
        z1: number,
        x2: number,
        z2: number,
        w1: number,
        c1: string,
        w2: number,
        c2: string
      ) => {
        const [ax, az] = worldToMap(x1, z1, size);
        const [bx, bz] = worldToMap(x2, z2, size);
        ctx.strokeStyle = c1;
        ctx.lineWidth = w1;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(ax, az);
        ctx.lineTo(bx, bz);
        ctx.stroke();
        ctx.strokeStyle = c2;
        ctx.lineWidth = w2;
        ctx.beginPath();
        ctx.moveTo(ax, az);
        ctx.lineTo(bx, bz);
        ctx.stroke();
      };
      for (const [a, b] of ROADS) {
        line(
          LOCATIONS[a].x,
          LOCATIONS[a].z,
          LOCATIONS[b].x,
          LOCATIONS[b].z,
          detail ? 5 : 3,
          "#a98f5e",
          detail ? 3 : 1.8,
          "#e6d9b8"
        );
      }
      for (const p of PATHS) {
        line(
          p[0],
          p[1],
          p[2],
          p[3],
          detail ? 3.4 : 2,
          "#a98f5e",
          detail ? 2 : 1.2,
          "#e6d9b8"
        );
      }
      ctx.fillStyle = "#5a5244";
      ctx.font = `700 ${detail ? 12 : 9}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText("N", size / 2, detail ? 16 : 12);

      LOCATIONS.forEach((L) => {
        const [x, z] = worldToMap(L.x, L.z, size);
        const found = discoveredRef.current.has(L.type);
        ctx.fillStyle = found ? "#c9a53e" : "#8b9086";
        ctx.strokeStyle = "#3e3a30";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, z, detail ? 6 : 3.6, 0, 7);
        ctx.fill();
        ctx.stroke();
        if (found) {
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(x, z, detail ? 2.4 : 1.4, 0, 7);
          ctx.fill();
        }
        if (detail) {
          ctx.fillStyle = "#3e3a30";
          ctx.font = "600 9px Inter, sans-serif";
          ctx.fillText(L.short, x, z - 10);
        }
      });

      orbs.forEach((o) => {
        if (o.visible) {
          const [x, z] = worldToMap(o.position.x, o.position.z, size);
          ctx.fillStyle = "#c9a53e";
          ctx.beginPath();
          ctx.arc(x, z, detail ? 2 : 1.4, 0, 7);
          ctx.fill();
        }
      });

      const [cx, cz] = worldToMap(car.position.x, car.position.z, size);
      ctx.strokeStyle = "#c9a53e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cz);
      ctx.lineTo(
        cx + Math.sin(vel.heading) * (detail ? 13 : 9),
        cz + Math.cos(vel.heading) * (detail ? 9 : 7)
      );
      ctx.stroke();
      ctx.fillStyle = "#1d5acc";
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cz, detail ? 5 : 3.8, 0, 7);
      ctx.fill();
      ctx.stroke();
    };

    const openZonePanel = (loc: LocationZone) => {
      runningRef.current = false;
      nearLocRef.current = null;
      setNearLoc(null);
      discoveredRef.current.add(loc.type);
      setDiscoveredCount(discoveredRef.current.size);
      setActivePanel(loc);
    };

    const closeOverlays = () => {
      setActivePanel(null);
      setMapOpen(false);
      if (startedRef.current) runningRef.current = true;
    };

    worldActionsRef.current = {
      applyTime,
      fastTravel: (loc) => {
        car.position.set(loc.x + 16, heightAt(loc.x + 16, loc.z), loc.z);
        vel.speed = 0;
        showToast("Fast-traveled to " + loc.short);
        closeOverlays();
      },
      drawBigMap: () => {
        const ctx = bigmapRef.current?.getContext("2d");
        if (ctx) drawMap(ctx, MAP_BIG, true);
      },
      startAudio,
      openZonePanel,
      closeOverlays,
    };

    (async () => {
      setLoadPct(3);
      await new Promise((r) => window.setTimeout(r, 40));
      await buildTerrain();
      if (disposed) return;

      setLoadMsg("PLACING FOREST…");
      setLoadPct(52);
      buildWater();
      buildVegetation();
      await new Promise((r) => window.setTimeout(r, 20));
      if (disposed) return;

      setLoadMsg("BUILDING THE VILLAGE…");
      setLoadPct(68);
      buildPlaces();
      buildOrbs();
      buildCar();
      await new Promise((r) => window.setTimeout(r, 20));
      if (disposed) return;

      setLoadMsg("SEEDING PARTICLES…");
      setLoadPct(88);
      buildParticles();
      car.position.set(0, heightAt(0, 10), 10);
      camera.position.set(0, heightAt(0, 10) + 8, -6);
      applyTime(false);
      setLoadMsg("READY");
      setLoadPct(100);
      await new Promise((r) => window.setTimeout(r, 220));
      if (disposed) return;

      setReady(true);

      let lastTime: number | null = null;
      const loop = (now: number) => {
        if (disposed) return;
        rafId = requestAnimationFrame(loop);
        if (lastTime === null) lastTime = now;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const t = now / 1000;

        if (runningRef.current) {
          const keys = keysRef.current;
          const touch = touchRef.current;
          const up = Boolean(keys["KeyW"] || keys["ArrowUp"] || touch.g);
          const dn = Boolean(keys["KeyS"] || keys["ArrowDown"]);
          const lf = Boolean(keys["KeyA"] || keys["ArrowLeft"] || touch.l);
          const rt = Boolean(keys["KeyD"] || keys["ArrowRight"] || touch.r);
          const br = Boolean(keys["Space"] || touch.b);

          if (up) vel.speed += 22 * dt;
          else if (dn) vel.speed -= 14 * dt;
          else vel.speed *= 1 - 0.6 * dt;
          if (br) vel.speed *= 1 - 3.2 * dt;
          vel.speed = Math.max(-12, Math.min(34, vel.speed));

          const steer = (lf ? 1 : 0) - (rt ? 1 : 0);
          const sf = Math.min(1, Math.abs(vel.speed) / 10);
          vel.heading +=
            steer *
            1.9 *
            dt *
            sf *
            (vel.speed < 0 ? -1 : 1) *
            (vel.speed !== 0 ? 1 : 0);

          const dx = Math.sin(vel.heading);
          const dz = Math.cos(vel.heading);
          const prevX = car.position.x;
          const prevZ = car.position.z;
          let nx = Math.max(
            -WORLD + 10,
            Math.min(WORLD - 10, car.position.x + dx * vel.speed * dt)
          );
          let nz = Math.max(
            -WORLD + 10,
            Math.min(WORLD - 10, car.position.z + dz * vel.speed * dt)
          );

          const gy = heightAt(nx, nz);
          let blocked = false;
          if (gy < WATER_Y - 2.5) {
            nx = prevX;
            nz = prevZ;
            vel.speed = 0;
            blocked = true;
            if (now - lastWaterToast > 3000) {
              showToast("Too deep — turn back!");
              lastWaterToast = now;
            }
          }
          if (!blocked) {
            const CR = 1.35;
            for (const c of colliders) {
              const rr = c.r + CR;
              const ddx = nx - c.x;
              const ddz = nz - c.z;
              if (ddx * ddx + ddz * ddz < rr * rr) {
                nx = prevX;
                nz = prevZ;
                if (Math.abs(vel.speed) > 3) {
                  vel.speed *= -0.28;
                  shake = Math.min(0.7, 0.2 + Math.abs(vel.speed) * 0.02);
                } else {
                  vel.speed = 0;
                }
                break;
              }
            }
          }

          car.position.x = nx;
          car.position.z = nz;

          const rx = dz;
          const rzn = -dx;
          const hF = heightAt(nx + dx * 2.2, nz + dz * 2.2);
          const hB = heightAt(nx - dx * 2.2, nz - dz * 2.2);
          const hR = heightAt(nx + rx * 1.3, nz + rzn * 1.3);
          const hL = heightAt(nx - rx * 1.3, nz - rzn * 1.3);
          const yBase = Math.max((hF + hB + hL + hR) / 4, WATER_Y - 0.45);
          car.position.y += (yBase - car.position.y) * Math.min(1, 10 * dt);
          const pT = -Math.atan2(hF - hB, 4.4);
          const rT = Math.atan2(hR - hL, 2.6);
          pitchS += (pT - pitchS) * Math.min(1, 8 * dt);
          rollS += (rT - rollS) * Math.min(1, 8 * dt);
          car.rotation.set(pitchS, vel.heading, rollS);

          steerVis += (steer * 0.5 * sf - steerVis) * Math.min(1, 10 * dt);
          for (const w of wheels) w.rotation.x += (vel.speed * dt) / 0.48;
          if (wheels[0]) wheels[0].rotation.y = steerVis;
          if (wheels[1]) wheels[1].rotation.y = steerVis;

          if (Math.abs(vel.speed) > 7 && Math.random() < 0.35) {
            const dpos = dust.geometry.attributes.position as THREE.BufferAttribute;
            for (let i = 0; i < dustLife.length; i++) {
              if (dustLife[i] <= 0) {
                dpos.setXYZ(
                  i,
                  car.position.x + rand(-0.8, 0.8),
                  car.position.y + 0.2,
                  car.position.z - dz * 2 + rand(-0.5, 0.5)
                );
                dustLife[i] = 1;
                break;
              }
            }
          }

          const camX = car.position.x - dx * 13;
          const camZ = car.position.z - dz * 13;
          camera.position.x += (camX - camera.position.x) * Math.min(1, 4 * dt);
          camera.position.z += (camZ - camera.position.z) * Math.min(1, 4 * dt);
          camera.position.y +=
            (car.position.y + 6.5 - camera.position.y) * Math.min(1, 4 * dt);
          camera.lookAt(car.position.x, car.position.y + 2, car.position.z);
          if (shake > 0.003) {
            camera.position.x += rand(-shake, shake);
            camera.position.y += rand(-shake, shake);
            shake *= 1 - 4 * dt;
          }
          const tFov = 62 + Math.min(12, Math.abs(vel.speed) * 0.35);
          camera.fov += (tFov - camera.fov) * Math.min(1, 3 * dt);
          camera.updateProjectionMatrix();

          sun.position.set(car.position.x + 120, 180, car.position.z + 80);
          sun.target.position.copy(car.position);
          sunDisc.position.set(car.position.x + 520, 760, car.position.z + 340);
          sunGlow.position.copy(sunDisc.position);

          if (audioOsc && audioGain) {
            audioOsc.frequency.value = 55 + Math.abs(vel.speed) * 4.5;
            audioGain.gain.value =
              0.024 + Math.abs(vel.speed) * 0.0014;
          }

          // Proximity & Orbs
          let best: LocationZone | null = null;
          let bd = 1e9;
          for (const L of LOCATIONS) {
            const d = Math.hypot(car.position.x - L.x, car.position.z - L.z);
            if (d < L.r && d < bd) {
              bd = d;
              best = L;
            }
          }
          if (best !== nearLocRef.current) {
            nearLocRef.current = best;
            setNearLoc(best);
            if (best && !seenToastRef.current.has(best.type)) {
              seenToastRef.current.add(best.type);
              showToast("◆ Location discovered: " + best.short);
            }
          }
          for (const o of orbs) {
            if (o.visible && car.position.distanceTo(o.position) < 3.5) {
              o.visible = false;
              setOrbCount((c) => {
                const next = c + 1;
                showToast(`◈ Forest gem collected! ${next} / 8`);
                return next;
              });
            }
          }

          if (now - lastHudUpdate > 80) {
            lastHudUpdate = now;
            setSpeedKmh(Math.round(Math.abs(vel.speed) * 3.2));
            const mmCtx = minimapRef.current?.getContext("2d");
            if (mmCtx) drawMap(mmCtx, MAP_MINI, false);
          }
        } else if (audioGain) {
          audioGain.gain.value = 0;
        }

        // Dust update
        const dpos = dust.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < dustLife.length; i++) {
          if (dustLife[i] > 0) {
            dustLife[i] -= dt * 1.2;
            dpos.setY(i, dpos.getY(i) + dt * 1.5);
          } else {
            dpos.setY(i, -999);
          }
        }
        dpos.needsUpdate = true;

        // Ambient animations
        if (leaves) {
          const lpos = leaves.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < lpos.count; i++) {
            let y = lpos.getY(i) - leafData[i].sp * dt;
            if (y < heightAt(lpos.getX(i), lpos.getZ(i)) + 0.2) {
              y += rand(9, 15);
              lpos.setX(i, lpos.getX(i) + rand(-4, 4));
              lpos.setZ(i, lpos.getZ(i) + rand(-4, 4));
            }
            lpos.setY(i, y);
            lpos.setX(i, lpos.getX(i) + Math.sin(y * 2 + leafData[i].ph) * dt * 0.9);
          }
          lpos.needsUpdate = true;
        }

        if (fireflies && fireflies.visible && ffBase) {
          const fpos = fireflies.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < fpos.count; i++) {
            fpos.setX(i, ffBase[i * 3] + Math.sin(t * 0.7 + i) * 2);
            fpos.setY(i, ffBase[i * 3 + 1] + Math.sin(t * 1.1 + i * 1.7) * 0.8);
            fpos.setZ(i, ffBase[i * 3 + 2] + Math.cos(t * 0.5 + i * 0.6) * 2);
          }
          fpos.needsUpdate = true;
        }

        for (const b of butterflies) {
          b.group.visible = !nightRef.current;
          const a = t * b.sp + b.ph;
          const bx = b.cx + Math.cos(a) * b.r;
          const bz = b.cz + Math.sin(a * 0.8) * b.r;
          b.group.position.set(
            bx,
            heightAt(bx, bz) + b.h + Math.sin(t * 3 + b.ph) * 0.5,
            bz
          );
          b.group.rotation.y = -a;
          const f = Math.sin(t * 14 + b.ph) * 0.7;
          b.w1.rotation.y = f;
          b.w2.rotation.y = -f;
        }

        for (const c of clouds.children) {
          c.position.x += dt * 2.5;
          if (c.position.x > WORLD + 40) c.position.x = -WORLD - 40;
        }

        for (const b of birds) {
          b.a += b.sp * 0.016;
          b.group.position.set(
            Math.cos(b.a) * b.r,
            b.h + Math.sin(t * 2 + b.ph) * 2,
            Math.sin(b.a) * b.r
          );
          b.group.rotation.y = -b.a;
          const f = Math.sin(t * 9 + b.ph) * 0.55;
          b.w1.rotation.z = f;
          b.w2.rotation.z = -f;
        }

        const wpos = waveGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < wpos.count; i++) {
          const wx = wpos.getX(i);
          const wz = wpos.getZ(i);
          wpos.setY(
            i,
            Math.sin(wx * 0.08 + t * 1.5) * 0.18 +
              Math.cos(wz * 0.07 + t * 1.15) * 0.14
          );
        }
        wpos.needsUpdate = true;
        waveGeo.computeVertexNormals();

        waterMat.opacity = 0.75 + Math.sin(t * 1.5) * 0.04;
        fallMat.opacity = 0.6 + Math.sin(t * 6) * 0.08;
        if (beaconMesh) {
          (beaconMesh.material as THREE.MeshLambertMaterial).emissiveIntensity =
            nightRef.current ? 1 + Math.sin(t * 4) * 0.8 : 0.4;
        }
        fires.forEach((f, idx) => {
          f.scale.y = 1 + Math.sin(t * 11 + idx * 2) * 0.2;
          f.rotation.y += dt * 2;
        });
        if (millHub) millHub.rotation.z += dt * 1.1;
        if (boatGroup) boatGroup.position.y = WATER_Y + 0.25 + Math.sin(t * 1.3) * 0.08;

        renderer.render(scene, camera);
      };

      rafId = requestAnimationFrame(loop);
    })();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      if (audioCtx) {
        audioCtx.close().catch(() => {});
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [ultra]);

  // Keyboard listener for Enter / Escape / M / N & driving keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.repeat) return;

      if (e.code === "Enter") {
        if (activePanel || mapOpen) {
          worldActionsRef.current?.closeOverlays();
        } else if (startedRef.current && runningRef.current && nearLocRef.current) {
          worldActionsRef.current?.openZonePanel(nearLocRef.current);
        }
      }
      if (e.code === "Escape") {
        worldActionsRef.current?.closeOverlays();
      }
      if (e.code === "KeyM" && startedRef.current) {
        if (mapOpen) {
          worldActionsRef.current?.closeOverlays();
        } else {
          runningRef.current = false;
          setMapOpen(true);
          window.setTimeout(() => worldActionsRef.current?.drawBigMap(), 16);
        }
      }
      if (e.code === "KeyN") {
        setNight((prev) => {
          const next = !prev;
          worldActionsRef.current?.applyTime(next);
          return next;
        });
      }
      if (["ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [activePanel, mapOpen]);

  const handleStartEngine = () => {
    worldActionsRef.current?.startAudio();
    startedRef.current = true;
    runningRef.current = true;
    setStarted(true);
    showToast(
      ultra
        ? "Ultra fidelity enabled — enjoy the 3D open world!"
        : "Mobile HD mode — exploring smoothly"
    );
  };

  const handleToggleMap = () => {
    if (!startedRef.current) return;
    if (mapOpen) {
      worldActionsRef.current?.closeOverlays();
    } else {
      runningRef.current = false;
      setMapOpen(true);
      window.setTimeout(() => worldActionsRef.current?.drawBigMap(), 16);
    }
  };

  const handleBigMapClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * MAP_BIG;
    const mz = ((e.clientY - rect.top) / rect.height) * MAP_BIG;
    let best: LocationZone | null = null;
    let bd = 1e9;
    for (const L of LOCATIONS) {
      const [x, z] = worldToMap(L.x, L.z, MAP_BIG);
      const d = Math.hypot(mx - x, mz - z);
      if (d < bd) {
        bd = d;
        best = L;
      }
    }
    if (best && bd < 38) {
      worldActionsRef.current?.fastTravel(best);
    }
  };

  const toggleFs = () => {
    try {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen();
      } else {
        document.exitFullscreen();
      }
    } catch {
      // fullscreen blocked
    }
  };

  return (
    <div className="ow-root">
      <div ref={mountRef} className="w-full h-full" />

      {/* Loading screen */}
      {!ready && (
        <div className="ow-loading">
          <h1>SURYA</h1>
          <p>Prasath · Open World Portfolio</p>
          <div className="ow-loadbar">
            <i style={{ transform: `scaleX(${loadPct / 100})` }} />
          </div>
          <div className="ow-loadpct">
            {loadMsg} {loadPct}%
          </div>
        </div>
      )}

      {/* Welcome card */}
      {ready && !started && (
        <div className="ow-welcome">
          <div className="ow-wcard">
            <img src="/profile-avatar.svg" alt={profile.name} />
            <h2>{profile.name.toUpperCase()}</h2>
            <div className="ow-sub">{profile.role}</div>
            <p>
              Welcome to my 3D open world — drive through the forest, visit
              Dwinsoft Workshop Cabin, explore Project Village, and discover my
              engineering journey.
            </p>
            <div className="ow-keys">
              <span>W / ↑ Drive</span>
              <span>A D / ← → Steer</span>
              <span>SPACE Brake</span>
              <span>ENTER Explore</span>
              <span>M Map</span>
              <span>N Day/Night</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                className="ow-btn"
                onClick={handleStartEngine}
              >
                Start Engine
              </button>
              <button
                type="button"
                className="ow-btn-ghost"
                onClick={onSwitchFullView}
              >
                Full Portfolio
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="ow-vignette" />

      {/* HUD */}
      {started && (
        <div className="ow-hud">
          <div className="ow-topbar">
            <div className="ow-logo">
              SUR<b>YA</b>
            </div>
            <div className="ow-locname">
              {nearLoc ? nearLoc.short.toUpperCase() : "OPEN WORLD FOREST"}
            </div>
            <div className="ow-stats">
              <div className="ow-pill gold">
                {ultra ? "8K ULTRA" : "HD MOBILE"}
              </div>
              <div className="ow-pill">
                {discoveredCount} / {LOCATIONS.length} DISCOVERED
              </div>
              <div className="ow-pill">◈ {orbCount} / 8</div>
              <button
                type="button"
                className="ow-hudbtn"
                onClick={handleToggleMap}
              >
                MAP
              </button>
              <button
                type="button"
                className="ow-hudbtn"
                onClick={() => {
                  const next = !night;
                  setNight(next);
                  worldActionsRef.current?.applyTime(next);
                }}
              >
                {night ? "DAY" : "NIGHT"}
              </button>
              <button
                type="button"
                className="ow-hudbtn"
                onClick={onOpenResume}
              >
                RESUME
              </button>
              <button
                type="button"
                className="ow-hudbtn gold"
                onClick={onSwitchFullView}
              >
                FULL VIEW
              </button>
              <button
                type="button"
                className="ow-hudbtn"
                onClick={toggleFs}
                title="Fullscreen"
              >
                ⛶
              </button>
            </div>
          </div>

          {nearLoc && !activePanel && (
            <div
              className="ow-prompt"
              onClick={() => worldActionsRef.current?.openZonePanel(nearLoc)}
            >
              <h3>{nearLoc.name}</h3>
              <p>PRESS ENTER OR CLICK TO EXPLORE</p>
            </div>
          )}

          {toastMsg && <div className="ow-toast">{toastMsg}</div>}

          <div className="ow-speedo">
            <b>{speedKmh}</b>
            <span>KM/H</span>
          </div>

          <canvas
            ref={minimapRef}
            className="ow-minimap"
            width={MAP_MINI}
            height={MAP_MINI}
            onClick={handleToggleMap}
          />
        </div>
      )}

      {/* Mobile touch buttons */}
      {started && isMobileDevice && (
        <div className="ow-touch">
          <div
            className="ow-tbtn"
            id="ow-tL"
            onTouchStart={(e) => {
              e.preventDefault();
              touchRef.current.l = true;
            }}
            onTouchEnd={() => {
              touchRef.current.l = false;
            }}
          >
            ◀
          </div>
          <div
            className="ow-tbtn"
            id="ow-tR"
            onTouchStart={(e) => {
              e.preventDefault();
              touchRef.current.r = true;
            }}
            onTouchEnd={() => {
              touchRef.current.r = false;
            }}
          >
            ▶
          </div>
          <div
            className="ow-tbtn"
            id="ow-tG"
            onTouchStart={(e) => {
              e.preventDefault();
              touchRef.current.g = true;
            }}
            onTouchEnd={() => {
              touchRef.current.g = false;
            }}
          >
            ▲
          </div>
          <div
            className="ow-tbtn"
            id="ow-tB"
            onTouchStart={(e) => {
              e.preventDefault();
              touchRef.current.b = true;
            }}
            onTouchEnd={() => {
              touchRef.current.b = false;
            }}
          >
            ■
          </div>
          {nearLoc && (
            <div
              className="ow-tbtn"
              id="ow-tE"
              onTouchStart={(e) => {
                e.preventDefault();
                worldActionsRef.current?.openZonePanel(nearLoc);
              }}
            >
              EXPLORE
            </div>
          )}
        </div>
      )}

      {/* Discovery Panel */}
      {activePanel && (
        <div
          className="ow-panel"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              worldActionsRef.current?.closeOverlays();
            }
          }}
        >
          <div className="ow-pcard">
            <div className="ow-paccent" />
            <div className="ow-phead">
              <div>
                <div className="ow-pkicker">{activePanel.short}</div>
                <h2>{activePanel.title}</h2>
              </div>
              <button
                type="button"
                className="ow-pclose"
                title="Close"
                onClick={() => worldActionsRef.current?.closeOverlays()}
              >
                <b>✕</b>
                <span>ESC</span>
              </button>
            </div>

            <div className="ow-pbody">
              {activePanel.type === "about" && (
                <>
                  <div className="ow-about-row">
                    <div className="ow-frame">
                      <img src="/profile-avatar.svg" alt={profile.name} />
                    </div>
                    <div className="flex-1 min-w-[220px]">
                      <h3 className="ow-pname">{profile.fullName}</h3>
                      <div className="ow-prole">{profile.role}</div>
                      <p className="ow-lead">{about.intro}</p>
                      <div className="ow-chips">
                        {about.interests.map((item) => (
                          <span key={item} className="ow-chip">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="ow-sect">
                    <h4>Engineering Journey</h4>
                    <p>{about.journey}</p>
                  </div>
                  <div className="ow-sect">
                    <h4>Professional Goals</h4>
                    <p>{about.goals}</p>
                  </div>
                </>
              )}

              {activePanel.type === "experience" && (
                <div className="ow-tl">
                  <div className="ow-titem">
                    <h3>Backend Development Intern</h3>
                    <div className="ow-meta">
                      Dwinsoft Technologies India Pvt. Ltd. · Dec 2024 – Jan 2025
                    </div>
                    <p>
                      Developed backend modules, designed relational database
                      schemas, and integrated production-ready application
                      features with the engineering team.
                    </p>
                    <div className="ow-chips">
                      {[
                        "Python",
                        "MySQL",
                        "SQL Query Optimization",
                        "Schema Design",
                        "REST APIs",
                      ].map((t) => (
                        <span key={t} className="ow-chip">
                          {t}
                        </span>
                      ))}
                    </div>
                    <ul className="ow-ach">
                      <li>
                        Developed backend modules and optimized SQL queries using
                        Python and MySQL, improving application response time and
                        data retrieval efficiency.
                      </li>
                      <li>
                        Designed and maintained relational database schemas,
                        applying query optimization techniques to strengthen
                        backend performance.
                      </li>
                      <li>
                        Collaborated with the development team to build and
                        integrate production-ready application features.
                      </li>
                    </ul>
                  </div>

                  <div className="ow-titem">
                    <h3>Active Member — Cyber Security Club</h3>
                    <div className="ow-meta">
                      Dept. of Computer Science &amp; Business Systems · VSBEC
                    </div>
                    <p>
                      Contributing to department cyber security initiatives and
                      built the open-source Cyber Game web application.
                    </p>
                    <div className="ow-pactions">
                      <a
                        className="ow-linkbtn"
                        href="https://github.com/Suryaprasath-41/Cyber-game"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        GitHub Repo ↗
                      </a>
                      <a
                        className="ow-linkbtn"
                        href="https://cyber-game-g44y.onrender.com"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Play Live ↗
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {activePanel.type === "skills" &&
                skills.map((group) => (
                  <div key={group.category} className="ow-scat">
                    <div className="ow-shead">
                      <span className="ow-sdia" />
                      <h4>{group.category}</h4>
                      <span className="ow-count">{group.items.length}</span>
                    </div>
                    <div className="ow-chips">
                      {group.items.map((item) => (
                        <span key={item} className="ow-chip">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}

              {activePanel.type === "projects" &&
                projects.map((p, idx) => (
                  <div key={p.id} className="ow-proj">
                    <div className="ow-projtop">
                      <span className="ow-num">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <h3>{p.title}</h3>
                        <div className="ow-chips">
                          {p.stack.map((tech) => (
                            <span key={tech} className="ow-chip">
                              {tech}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <p>{p.description}</p>
                    <ul className="ow-ach">
                      {p.features.map((f, fIdx) => (
                        <li key={fIdx}>{f}</li>
                      ))}
                    </ul>
                    <div className="ow-pactions">
                      {p.github && (
                        <a
                          className="ow-linkbtn"
                          href={p.github}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          GitHub ↗
                        </a>
                      )}
                      {p.live && !p.live.startsWith("#") && (
                        <a
                          className="ow-linkbtn"
                          href={p.live}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Live Demo ↗
                        </a>
                      )}
                    </div>
                  </div>
                ))}

              {activePanel.type === "education" && (
                <>
                  <div className="ow-tl">
                    {education.map((edu) => (
                      <div key={edu.school} className="ow-titem">
                        <h3>{edu.degree}</h3>
                        <div className="ow-meta">
                          {edu.school} · {edu.period} · {edu.scoreLabel}:{" "}
                          {edu.score}
                        </div>
                        <p>
                          Coursework in data structures, relational database
                          systems, web engineering, and software architecture.
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="ow-sect">
                    <h4>Certifications &amp; Languages</h4>
                    <div className="ow-chips">
                      <span className="ow-chip">
                        NPTEL — Full Stack Development
                      </span>
                      <span className="ow-chip">
                        Infosys Springboard — Java Foundation
                      </span>
                      {languages.map((lang) => (
                        <span key={lang} className="ow-chip">
                          Language: {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {activePanel.type === "contact" && (
                <>
                  <div className="ow-about-row">
                    <div className="ow-frame">
                      <img src="/profile-avatar.svg" alt={profile.name} />
                    </div>
                    <div className="flex-1 min-w-[220px]">
                      <p className="ow-lead">
                        The Signal Tower is lit. Open to backend, full-stack,
                        and interactive engineering roles.
                      </p>
                      <div className="ow-pactions">
                        <a
                          className="ow-linkbtn"
                          href={`mailto:${social.email}`}
                        >
                          Email ↗
                        </a>
                        <a
                          className="ow-linkbtn"
                          href={`tel:${social.phone.replace(/\s/g, "")}`}
                        >
                          Phone ↗
                        </a>
                        <a
                          className="ow-linkbtn"
                          href={social.github}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          GitHub ↗
                        </a>
                        <a
                          className="ow-linkbtn"
                          href={social.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          LinkedIn ↗
                        </a>
                        <button
                          type="button"
                          className="ow-linkbtn"
                          onClick={onOpenResume}
                        >
                          View Resume
                        </button>
                        <button
                          type="button"
                          className="ow-linkbtn"
                          onClick={onSwitchFullView}
                        >
                          Open Full Contact Form
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="ow-sect">
                    <h4>Direct Details</h4>
                    <p>
                      {social.email} · {social.phone} · {social.location}
                    </p>
                  </div>
                </>
              )}

              {activePanel.type === "secret" && (
                <>
                  <p className="ow-lead">
                    Most visitors stick to the main roads — you didn&apos;t.
                    That&apos;s the exact engineering curiosity I bring to
                    debugging SQL bottlenecks, building secure voting backends,
                    and crafting interactive worlds.
                  </p>
                  <div className="ow-achv">
                    ◆ Achievement Unlocked — PATH FINDER
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* World Fast-Travel Map */}
      {mapOpen && (
        <div className="ow-mapview">
          <h2>WORLD MAP</h2>
          <p>CLICK NEAR A DESTINATION TO FAST-TRAVEL · ESC TO CLOSE</p>
          <canvas
            ref={bigmapRef}
            className="ow-bigmap"
            width={MAP_BIG}
            height={MAP_BIG}
            onClick={handleBigMapClick}
          />
          <button
            type="button"
            className="ow-btn"
            style={{ marginTop: 16 }}
            onClick={() => worldActionsRef.current?.closeOverlays()}
          >
            Back to Driving
          </button>
        </div>
      )}
    </div>
  );
}
