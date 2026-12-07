import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  RotateCcw,
  Navigation,
  Zap,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Compass,
} from "lucide-react";

export interface WorldCheckpoint {
  id: string;
  label: string;
  subtitle: string;
  targetSection: string;
  x: number;
  y: number;
  color: string;
  badge: string;
}

const WORLD_W = 2400;
const WORLD_H = 1400;

const CHECKPOINTS: WorldCheckpoint[] = [
  {
    id: "garage",
    label: "Start Garage",
    subtitle: "Suryaprasath P · Backend & Game-Inspired Systems",
    targetSection: "#top",
    x: 520,
    y: 410,
    color: "#38bdf8",
    badge: "01 // SPAWN",
  },
  {
    id: "about",
    label: "Origin & Work",
    subtitle: "Dwinsoft Internship · Python, MySQL & Journey",
    targetSection: "#about",
    x: 1200,
    y: 260,
    color: "#f5b454",
    badge: "02 // STORY",
  },
  {
    id: "skills",
    label: "Tech Pit-Stop",
    subtitle: "Python, Java, Node.js, Flask, React, MySQL, Canvas",
    targetSection: "#skills",
    x: 1880,
    y: 410,
    color: "#34d399",
    badge: "03 // STACK",
  },
  {
    id: "projects",
    label: "Project Plaza",
    subtitle: "Cyber Game, Online Voting, OpenChat & AI Agents",
    targetSection: "#projects",
    x: 1880,
    y: 990,
    color: "#f5b454",
    badge: "04 // BUILDS",
  },
  {
    id: "achievements",
    label: "Trophy Bay",
    subtitle: "NPTEL, Infosys Springboard, Cyber Security Club",
    targetSection: "#achievements",
    x: 1200,
    y: 1140,
    color: "#fb7185",
    badge: "05 // AWARDS",
  },
  {
    id: "contact",
    label: "Finish & Pit Radio",
    subtitle: "Community Map, Resume & Direct Contact",
    targetSection: "#contact",
    x: 520,
    y: 990,
    color: "#38bdf8",
    badge: "06 // FINISH",
  },
];

interface Cone {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

function createInitialCones(): Cone[] {
  const spots: [number, number][] = [
    [760, 290],
    [820, 290],
    [1560, 290],
    [1620, 290],
    [2060, 680],
    [2060, 740],
    [1560, 1110],
    [1620, 1110],
    [760, 1110],
    [820, 1110],
    [340, 680],
    [340, 740],
    [1160, 660],
    [1240, 740],
  ];
  return spots.map(([x, y]) => ({ x, y, vx: 0, vy: 0 }));
}

export default function CarArena({
  onInspectSection,
}: {
  onInspectSection?: (sectionHref: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef({
    up: false,
    down: false,
    left: false,
    right: false,
    boost: false,
    drift: false,
  });

  const carRef = useRef({
    x: 520,
    y: 410,
    vx: 0,
    vy: 0,
    angle: 0,
    steerAngle: 0,
    nitro: 100,
    distance: 0,
  });

  const camRef = useRef({ x: 520, y: 410 });
  const conesRef = useRef<Cone[]>(createInitialCones());
  const skidsRef = useRef<SkidMark[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const visitedRef = useRef<Set<string>>(new Set(["garage"]));

  const [speedKmh, setSpeedKmh] = useState(0);
  const [nitroPct, setNitroPct] = useState(100);
  const [activeZone, setActiveZone] = useState<WorldCheckpoint | null>(
    CHECKPOINTS[0]
  );
  const [visitedCount, setVisitedCount] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const jumpToCheckpoint = (cp: WorldCheckpoint) => {
    carRef.current.x = cp.x;
    carRef.current.y = cp.y + 42;
    carRef.current.vx = 0;
    carRef.current.vy = 0;
    carRef.current.angle = -Math.PI / 2;
    visitedRef.current.add(cp.id);
    setVisitedCount(visitedRef.current.size);
    setActiveZone(cp);
  };

  const resetCar = () => {
    carRef.current = {
      x: 520,
      y: 410,
      vx: 0,
      vy: 0,
      angle: 0,
      steerAngle: 0,
      nitro: 100,
      distance: 0,
    };
    conesRef.current = createInitialCones();
    skidsRef.current = [];
    particlesRef.current = [];
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const code = e.code;
      if (
        [
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
          "Space",
        ].includes(code)
      ) {
        // Only intercept arrows/space when canvas container is focused or hovered/fullscreen
        if (
          document.activeElement === canvasRef.current ||
          document.fullscreenElement === containerRef.current
        ) {
          e.preventDefault();
        }
      }
      keysRef.current[code] = true;

      if (code === "KeyE" && activeZone && onInspectSection) {
        onInspectSection(activeZone.targetSection);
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
  }, [activeZone, onInspectSection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    let lastTime: number | null = null;
    let hudTick = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = parent.getBoundingClientRect();
      canvas.width = Math.max(320, Math.floor(rect.width * dpr));
      canvas.height = Math.max(280, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const step = (now: number) => {
      if (lastTime === null) lastTime = now;
      const dt = Math.min(0.035, (now - lastTime) / 1000);
      lastTime = now;

      const keys = keysRef.current;
      const touch = touchRef.current;
      const car = carRef.current;

      const throttle =
        (keys["KeyW"] || keys["ArrowUp"] || touch.up ? 1 : 0) -
        (keys["KeyS"] || keys["ArrowDown"] || touch.down ? 1 : 0);
      const steerInput =
        (keys["KeyD"] || keys["ArrowRight"] || touch.right ? 1 : 0) -
        (keys["KeyA"] || keys["ArrowLeft"] || touch.left ? 1 : 0);
      const handbrake = Boolean(keys["Space"] || touch.drift);
      const wantBoost = Boolean(
        keys["ShiftLeft"] || keys["ShiftRight"] || touch.boost
      );

      const boosting = wantBoost && car.nitro > 4 && throttle > 0;
      if (boosting) {
        car.nitro = Math.max(0, car.nitro - 38 * dt);
      } else {
        car.nitro = Math.min(100, car.nitro + 16 * dt);
      }

      const cos = Math.cos(car.angle);
      const sin = Math.sin(car.angle);

      const forwardSpeed = car.vx * cos + car.vy * sin;
      const lateralSpeed = -car.vx * sin + car.vy * cos;

      const accelPower = boosting ? 920 : 590;
      let nextForward = forwardSpeed;
      if (throttle > 0) {
        nextForward += accelPower * dt;
      } else if (throttle < 0) {
        nextForward += (forwardSpeed > 25 ? -780 : -360) * dt;
      } else {
        nextForward *= Math.pow(0.28, dt);
      }

      if (handbrake) {
        nextForward *= Math.pow(0.18, dt);
      }

      const maxSpeed = boosting ? 690 : 470;
      nextForward = Math.max(-220, Math.min(maxSpeed, nextForward));

      const gripFactor = handbrake ? 0.48 : 0.035;
      const nextLateral = lateralSpeed * Math.pow(gripFactor, dt);

      // Steering scales with speed
      const speedFactor = Math.min(1, Math.abs(nextForward) / 140);
      const reverseFlip = nextForward >= -5 ? 1 : -1;
      const turnRate = handbrake ? 3.55 : 2.75;
      car.steerAngle = steerInput * 0.48;
      car.angle += steerInput * turnRate * speedFactor * reverseFlip * dt;

      const nCos = Math.cos(car.angle);
      const nSin = Math.sin(car.angle);
      car.vx = nextForward * nCos - nextLateral * nSin;
      car.vy = nextForward * nSin + nextLateral * nCos;

      const prevX = car.x;
      const prevY = car.y;
      car.x += car.vx * dt;
      car.y += car.vy * dt;

      // World boundaries with soft bounce
      const margin = 80;
      if (car.x < margin) {
        car.x = margin;
        car.vx *= -0.45;
      } else if (car.x > WORLD_W - margin) {
        car.x = WORLD_W - margin;
        car.vx *= -0.45;
      }
      if (car.y < margin) {
        car.y = margin;
        car.vy *= -0.45;
      } else if (car.y > WORLD_H - margin) {
        car.y = WORLD_H - margin;
        car.vy *= -0.45;
      }

      const frameDist = Math.hypot(car.x - prevX, car.y - prevY);
      car.distance += frameDist;

      // Drift skid marks
      if (Math.abs(nextLateral) > 55 || (handbrake && Math.abs(nextForward) > 90)) {
        const rearX = car.x - nCos * 18;
        const rearY = car.y - nSin * 18;
        const prevRearX = prevX - nCos * 18;
        const prevRearY = prevY - nSin * 18;
        const offsetX = -nSin * 9;
        const offsetY = nCos * 9;
        skidsRef.current.push(
          {
            x1: prevRearX + offsetX,
            y1: prevRearY + offsetY,
            x2: rearX + offsetX,
            y2: rearY + offsetY,
            alpha: 0.45,
          },
          {
            x1: prevRearX - offsetX,
            y1: prevRearY - offsetY,
            x2: rearX - offsetX,
            y2: rearY - offsetY,
            alpha: 0.45,
          }
        );
        if (skidsRef.current.length > 420) {
          skidsRef.current.splice(0, skidsRef.current.length - 420);
        }
      }

      // Boost exhaust particles
      if (boosting) {
        for (let i = 0; i < 2; i++) {
          const spread = (Math.random() - 0.5) * 0.5;
          particlesRef.current.push({
            x: car.x - nCos * 26 + (Math.random() - 0.5) * 8,
            y: car.y - nSin * 26 + (Math.random() - 0.5) * 8,
            vx: -nCos * (110 + Math.random() * 90) + Math.cos(car.angle + spread) * 20,
            vy: -nSin * (110 + Math.random() * 90) + Math.sin(car.angle + spread) * 20,
            life: 0.35,
            maxLife: 0.35,
            color: Math.random() > 0.4 ? "#38bdf8" : "#f5b454",
            size: 3 + Math.random() * 4,
          });
        }
      }

      // Update particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });

      // Cone collisions
      for (const cone of conesRef.current) {
        const dx = cone.x - car.x;
        const dy = cone.y - car.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 28 && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          const push = Math.max(120, Math.hypot(car.vx, car.vy) * 1.15);
          cone.vx += nx * push;
          cone.vy += ny * push;
          cone.x = car.x + nx * 29;
          cone.y = car.y + ny * 29;
        }
        cone.x += cone.vx * dt;
        cone.y += cone.vy * dt;
        cone.vx *= Math.pow(0.08, dt);
        cone.vy *= Math.pow(0.08, dt);
      }

      // Camera smooth follow with look-ahead
      const targetCamX = car.x + car.vx * 0.18;
      const targetCamY = car.y + car.vy * 0.18;
      camRef.current.x += (targetCamX - camRef.current.x) * Math.min(1, 7 * dt);
      camRef.current.y += (targetCamY - camRef.current.y) * Math.min(1, 7 * dt);

      // Render world
      const viewW = canvas.clientWidth;
      const viewH = canvas.clientHeight;
      ctx.clearRect(0, 0, viewW, viewH);

      // Background
      ctx.fillStyle = "#060913";
      ctx.fillRect(0, 0, viewW, viewH);

      const camLeft = Math.max(
        0,
        Math.min(WORLD_W - viewW, camRef.current.x - viewW / 2)
      );
      const camTop = Math.max(
        0,
        Math.min(WORLD_H - viewH, camRef.current.y - viewH / 2)
      );

      ctx.save();
      ctx.translate(-camLeft, -camTop);

      // Subtle tactical grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.06)";
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= WORLD_W; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, WORLD_H);
        ctx.stroke();
      }
      for (let gy = 0; gy <= WORLD_H; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(WORLD_W, gy);
        ctx.stroke();
      }

      // Outer circuit road (rounded rect loop)
      const drawCircuit = (strokeStyle: string, width: number, dash: number[] = []) => {
        ctx.save();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.setLineDash(dash);

        // Main outer loop
        ctx.beginPath();
        ctx.roundRect(360, 260, 1680, 880, 190);
        ctx.stroke();

        // Central cross connector
        ctx.beginPath();
        ctx.moveTo(360, 700);
        ctx.lineTo(2040, 700);
        ctx.moveTo(1200, 260);
        ctx.lineTo(1200, 1140);
        ctx.stroke();

        ctx.restore();
      };

      // Road outer neon shoulder, asphalt, and center lane markings
      drawCircuit("rgba(56, 189, 248, 0.22)", 172);
      drawCircuit("#10172a", 156);
      drawCircuit("rgba(245, 180, 84, 0.42)", 3, [22, 18]);

      // World boundary neon wall
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 4;
      ctx.strokeRect(48, 48, WORLD_W - 96, WORLD_H - 96);

      // Center roundabout branding
      ctx.save();
      ctx.fillStyle = "#0a1020";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1200, 700, 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(232, 238, 247, 0.85)";
      ctx.font = "700 18px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("SURYA // CIRCUIT", 1200, 694);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "500 11px 'JetBrains Mono', monospace";
      ctx.fillText("DRIVE TO EXPLORE", 1200, 718);
      ctx.restore();

      // Skid marks
      for (const s of skidsRef.current) {
        ctx.strokeStyle = `rgba(148, 163, 184, ${s.alpha * 0.45})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }

      // Checkpoints
      let nearestZone: WorldCheckpoint | null = null;
      let nearestDist = Infinity;
      for (const cp of CHECKPOINTS) {
        const d = Math.hypot(car.x - cp.x, car.y - cp.y);
        if (d < 135 && d < nearestDist) {
          nearestDist = d;
          nearestZone = cp;
        }
        const isVisited = visitedRef.current.has(cp.id);
        const pulse = 0.75 + Math.sin(now * 0.004) * 0.25;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 76, 0, Math.PI * 2);
        ctx.fillStyle = isVisited
          ? `${cp.color}1c`
          : "rgba(15, 23, 42, 0.55)";
        ctx.fill();
        ctx.lineWidth = d < 135 ? 3 : 1.8;
        ctx.strokeStyle = cp.color;
        ctx.globalAlpha = d < 135 ? 1 : pulse * 0.75;
        ctx.setLineDash([10, 6]);
        ctx.stroke();
        ctx.restore();

        // Label plate
        ctx.save();
        ctx.fillStyle = "rgba(6, 9, 19, 0.88)";
        ctx.strokeStyle = cp.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(cp.x - 84, cp.y - 108, 168, 42, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cp.color;
        ctx.font = "700 9px 'JetBrains Mono', monospace";
        ctx.textAlign = "center";
        ctx.fillText(cp.badge, cp.x, cp.y - 92);

        ctx.fillStyle = "#f1f5f9";
        ctx.font = "600 12px 'Space Grotesk', sans-serif";
        ctx.fillText(cp.label, cp.x, cp.y - 76);
        ctx.restore();
      }

      // Cones
      for (const cone of conesRef.current) {
        ctx.save();
        ctx.fillStyle = "#f5b454";
        ctx.beginPath();
        ctx.arc(cone.x, cone.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#060913";
        ctx.beginPath();
        ctx.arc(cone.x, cone.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Exhaust particles
      for (const p of particlesRef.current) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Car rendering
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(car.angle);

      // Headlight beams
      const beamGrad = ctx.createLinearGradient(22, 0, 175, 0);
      beamGrad.addColorStop(0, "rgba(56, 189, 248, 0.32)");
      beamGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(22, -10);
      ctx.lineTo(175, -52);
      ctx.lineTo(175, 52);
      ctx.lineTo(22, 10);
      ctx.closePath();
      ctx.fill();

      // Drop shadow & neon underglow
      ctx.shadowColor = boosting ? "#f5b454" : "#38bdf8";
      ctx.shadowBlur = boosting ? 24 : 14;

      // Wheels (front angled)
      ctx.fillStyle = "#0b0f1a";
      const drawWheel = (wx: number, wy: number, rot = 0) => {
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(rot);
        ctx.fillRect(-6, -3, 12, 6);
        ctx.restore();
      };
      drawWheel(-14, -14, 0);
      drawWheel(-14, 14, 0);
      drawWheel(14, -14, car.steerAngle);
      drawWheel(14, 14, car.steerAngle);

      // Car body
      ctx.fillStyle = "#e2e8f0";
      ctx.beginPath();
      ctx.roundRect(-24, -13, 48, 26, 7);
      ctx.fill();

      // Racing stripe
      ctx.fillStyle = boosting ? "#f5b454" : "#38bdf8";
      ctx.fillRect(-20, -2.5, 40, 5);

      // Windshield & cabin
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0b1220";
      ctx.beginPath();
      ctx.roundRect(-10, -9.5, 22, 19, 4);
      ctx.fill();

      // Headlights
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(21, -10, 4, 5);
      ctx.fillRect(21, 5, 4, 5);

      // Brake / tail lights
      ctx.fillStyle = throttle < 0 || handbrake ? "#fb7185" : "#9f1239";
      ctx.fillRect(-25, -10, 3, 5);
      ctx.fillRect(-25, 5, 3, 5);

      ctx.restore();
      ctx.restore();

      // Mini-map radar (bottom right inside canvas)
      const mmW = 148;
      const mmH = 88;
      const mmX = viewW - mmW - 14;
      const mmY = viewH - mmH - 14;
      if (viewW > 480) {
        ctx.save();
        ctx.fillStyle = "rgba(6, 9, 19, 0.85)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(mmX, mmY, mmW, mmH, 8);
        ctx.fill();
        ctx.stroke();

        const sx = mmW / WORLD_W;
        const sy = mmH / WORLD_H;

        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 5;
        ctx.strokeRect(
          mmX + 360 * sx,
          mmY + 260 * sy,
          1680 * sx,
          880 * sy
        );

        for (const cp of CHECKPOINTS) {
          ctx.fillStyle = cp.color;
          ctx.beginPath();
          ctx.arc(mmX + cp.x * sx, mmY + cp.y * sy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Player dot
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(mmX + car.x * sx, mmY + car.y * sy, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Throttled React HUD state updates
      hudTick += dt;
      if (hudTick > 0.08) {
        hudTick = 0;
        const kmh = Math.round(Math.hypot(car.vx, car.vy) * 0.28);
        setSpeedKmh(kmh);
        setNitroPct(Math.round(car.nitro));

        if (nearestZone) {
          if (!visitedRef.current.has(nearestZone.id)) {
            visitedRef.current.add(nearestZone.id);
            setVisitedCount(visitedRef.current.size);
          }
          setActiveZone((prev) =>
            prev?.id === nearestZone?.id ? prev : nearestZone
          );
        } else {
          setActiveZone((prev) => (prev === null ? prev : null));
        }
      }

      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const setTouch = (
    key: keyof typeof touchRef.current,
    val: boolean
  ) => {
    touchRef.current[key] = val;
  };

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl overflow-hidden border border-sky-400/30 bg-[#060913] neon-border ${
        isFullscreen ? "fixed inset-0 z-[120] rounded-none" : ""
      }`}
    >
      {/* Top HUD bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#090f1f]/95 border-b border-white/10">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[.16em] text-sky-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Neon Circuit // Playable
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Checkpoints:{" "}
            <strong className="text-amber-300">
              {visitedCount}/{CHECKPOINTS.length}
            </strong>
          </span>
        </div>

        {/* Quick checkpoint teleport pills */}
        <div className="hidden lg:flex items-center gap-1.5">
          {CHECKPOINTS.map((cp) => (
            <button
              key={cp.id}
              type="button"
              onClick={() => jumpToCheckpoint(cp)}
              className={`px-2.5 py-1 rounded font-mono text-[10px] uppercase tracking-[.12em] border transition-colors ${
                activeZone?.id === cp.id
                  ? "bg-sky-400/20 text-sky-200 border-sky-400/60"
                  : "border-white/10 text-slate-300 hover:border-sky-400/40 hover:text-white"
              }`}
            >
              {cp.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetCar}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-white/15 font-mono text-[10px] uppercase tracking-[.14em] text-slate-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors"
            title="Reset car & cones"
          >
            <RotateCcw size={12} /> Reset
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-white/15 font-mono text-[10px] uppercase tracking-[.14em] text-slate-200 hover:border-sky-400/60 hover:text-sky-300 transition-colors"
            title={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
            {isFullscreen ? "Exit" : "Fullscreen"}
          </button>
        </div>
      </div>

      {/* Canvas viewport */}
      <div
        className={`relative w-full ${
          isFullscreen ? "h-[calc(100vh-110px)]" : "h-[390px] sm:h-[460px] lg:h-[510px]"
        }`}
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          onClick={() => canvasRef.current?.focus()}
          aria-label="Playable Neon Circuit Car Driving Portfolio Canvas"
          className="w-full h-full block outline-none cursor-crosshair"
        />

        {/* Telemetry overlay (top-left) */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-3">
          <div className="glass-panel rounded-lg px-3 py-2 border border-sky-400/25">
            <div className="font-mono text-[9px] uppercase tracking-[.18em] text-slate-400">
              Speed
            </div>
            <div className="num text-xl font-bold text-white leading-tight">
              {speedKmh}{" "}
              <span className="text-[10px] font-normal text-sky-400">KM/H</span>
            </div>
          </div>

          <div className="glass-panel rounded-lg px-3 py-2 border border-amber-400/25 min-w-[106px]">
            <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[.18em] text-slate-400 mb-1">
              <span className="inline-flex items-center gap-1">
                <Zap size={10} className="text-amber-400" /> Nitro
              </span>
              <span className="text-amber-300">{nitroPct}%</span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-100"
                style={{ width: `${nitroPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Active checkpoint card (bottom-left) */}
        {activeZone && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-[360px] glass-panel rounded-xl p-3.5 border border-sky-400/35 shadow-xl">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span
                className="font-mono text-[10px] uppercase tracking-[.16em]"
                style={{ color: activeZone.color }}
              >
                {activeZone.badge}
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[.14em] text-slate-400">
                Press E or Click
              </span>
            </div>
            <div className="font-semibold text-base text-white">
              {activeZone.label}
            </div>
            <p className="text-xs text-slate-300 mt-0.5 mb-2.5">
              {activeZone.subtitle}
            </p>
            {onInspectSection && (
              <button
                type="button"
                onClick={() => onInspectSection(activeZone.targetSection)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sky-400 text-[#040711] font-mono text-[10px] font-bold uppercase tracking-[.15em] hover:bg-amber-400 transition-colors"
              >
                <Navigation size={11} />
                Open {activeZone.label}
              </button>
            )}
          </div>
        )}

        {/* Mobile / Touch controls */}
        <div className="md:hidden absolute bottom-3 right-3 flex items-end gap-2">
          <div className="grid grid-cols-3 gap-1">
            <div />
            <button
              type="button"
              onPointerDown={() => setTouch("up", true)}
              onPointerUp={() => setTouch("up", false)}
              onPointerLeave={() => setTouch("up", false)}
              className="w-10 h-10 rounded-lg bg-slate-900/85 border border-white/20 flex items-center justify-center text-white active:bg-sky-500"
              aria-label="Accelerate"
            >
              <ArrowUp size={16} />
            </button>
            <button
              type="button"
              onPointerDown={() => setTouch("boost", true)}
              onPointerUp={() => setTouch("boost", false)}
              onPointerLeave={() => setTouch("boost", false)}
              className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 active:bg-amber-400 active:text-black"
              aria-label="Nitro boost"
            >
              <Zap size={15} />
            </button>
            <button
              type="button"
              onPointerDown={() => setTouch("left", true)}
              onPointerUp={() => setTouch("left", false)}
              onPointerLeave={() => setTouch("left", false)}
              className="w-10 h-10 rounded-lg bg-slate-900/85 border border-white/20 flex items-center justify-center text-white active:bg-sky-500"
              aria-label="Steer left"
            >
              <ArrowLeft size={16} />
            </button>
            <button
              type="button"
              onPointerDown={() => setTouch("down", true)}
              onPointerUp={() => setTouch("down", false)}
              onPointerLeave={() => setTouch("down", false)}
              className="w-10 h-10 rounded-lg bg-slate-900/85 border border-white/20 flex items-center justify-center text-white active:bg-rose-500"
              aria-label="Brake or reverse"
            >
              <ArrowDown size={16} />
            </button>
            <button
              type="button"
              onPointerDown={() => setTouch("right", true)}
              onPointerUp={() => setTouch("right", false)}
              onPointerLeave={() => setTouch("right", false)}
              className="w-10 h-10 rounded-lg bg-slate-900/85 border border-white/20 flex items-center justify-center text-white active:bg-sky-500"
              aria-label="Steer right"
            >
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Controls legend bar */}
      <div className="px-4 py-2.5 bg-[#090f1f]/95 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-400">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong className="text-slate-200">Click canvas + WASD / Arrows</strong> Drive
          </span>
          <span>
            <strong className="text-amber-300">Shift</strong> Nitro
          </span>
          <span>
            <strong className="text-sky-300">Space</strong> Drift / Brake
          </span>
          <span>
            <strong className="text-emerald-300">E</strong> Open Zone
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-slate-500">
          <Compass size={12} /> 2400 × 1400 Physics Arena
        </span>
      </div>
    </div>
  );
}
