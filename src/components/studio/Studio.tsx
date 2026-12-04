import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, RoundedBox } from "@react-three/drei";
import { useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { SECTIONS, scrollToSection, type SectionId } from "./sections";
import Developer, { setDeveloperMode } from "./Developer";

// Palette for the scene (kept in one place; mirrors the site tokens).
const C = {
  wall: "#e9d9c4", wall2: "#dcc6ab", wood: "#9a6440", woodDark: "#6b4229", ink: "#2b2340",
  terracotta: "#c8643c", amber: "#f2b45a", sage: "#7f9a6e", cream: "#f6ecdc", plum: "#5a3d6b", teal: "#2f6f73",
};

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  if (g) draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function useTextures() {
  return useMemo(() => {
    const floor = canvasTex(512, 512, (g) => {
      for (let i = 0; i < 8; i++) {
        const l = 38 + ((i * 37) % 9);
        g.fillStyle = `hsl(24 42% ${l}%)`;
        g.fillRect(0, i * 64, 512, 64);
        g.fillStyle = "rgba(40,20,10,.35)";
        g.fillRect(0, i * 64, 512, 2);
        g.fillRect(((i * 173) % 400) + 50, i * 64, 2, 64);
        for (let k = 0; k < 30; k++) {
          g.fillStyle = `rgba(60,30,15,${0.05 + (k % 3) * 0.03})`;
          g.fillRect((k * 97 + i * 31) % 512, i * 64 + ((k * 13) % 60), 40 + (k % 5) * 12, 1);
        }
      }
    });
    floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
    floor.repeat.set(2, 2);

    const wall = canvasTex(256, 256, (g) => {
      g.fillStyle = C.wall; g.fillRect(0, 0, 256, 256);
      g.fillStyle = "rgba(160,110,70,.08)";
      for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 14, 256);
    });
    wall.wrapS = wall.wrapT = THREE.RepeatWrapping;
    wall.repeat.set(4, 2);

    const screen = canvasTex(512, 320, (g) => {
      g.fillStyle = "#1d1830"; g.fillRect(0, 0, 512, 320);
      g.fillStyle = "#2b2445"; g.fillRect(0, 0, 512, 26);
      ["#ff7a59", "#f2b45a", "#8fc78a"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(16 + i * 18, 13, 5, 0, 7); g.fill(); });
      g.font = "bold 15px monospace"; g.fillStyle = "#f6ecdc"; g.fillText("stride.tsx — astra-vision — alyra-lock", 80, 18);
      const cols = ["#c792ea", "#82aaff", "#f2b45a", "#8fc78a", "#ff7a59", "#e9d9c4"];
      for (let i = 0; i < 13; i++) {
        let x = 24 + (i % 4) * 18;
        for (let j = 0; j < 4; j++) {
          const w = 30 + ((i * 7 + j * 13) % 90);
          g.fillStyle = cols[(i + j) % cols.length] ?? "#fff";
          g.fillRect(x, 44 + i * 20, w, 9);
          x += w + 10;
        }
      }
      g.font = "italic bold 30px serif"; g.fillStyle = "#f2b45a"; g.fillText("hello, I'm Ayushi ✦", 230, 300);
    });

    const sky = canvasTex(256, 256, (g) => {
      const gr = g.createLinearGradient(0, 0, 0, 256);
      gr.addColorStop(0, "#1c1a3a"); gr.addColorStop(0.6, "#4b3a6b"); gr.addColorStop(1, "#d9825b");
      g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.fillStyle = "#fff";
      for (let i = 0; i < 60; i++) g.fillRect((i * 97) % 256, (i * 53) % 150, 1.5, 1.5);
      g.fillStyle = "#fbe7c6"; g.beginPath(); g.arc(180, 60, 22, 0, 7); g.fill();
      g.fillStyle = "#2a2140";
      for (let i = 0; i < 10; i++) { const h = 30 + ((i * 41) % 60); g.fillRect(i * 26, 256 - h, 22, h); }
    });

    const sign = canvasTex(512, 160, (g) => {
      g.fillStyle = C.cream; g.fillRect(0, 0, 512, 160);
      g.strokeStyle = C.ink; g.lineWidth = 6; g.strokeRect(10, 10, 492, 140);
      g.fillStyle = C.ink; g.font = "italic bold 64px Georgia, serif"; g.textAlign = "center";
      g.fillText("Ayushi's Studio", 256, 92);
      g.font = "bold 22px monospace"; g.fillStyle = C.terracotta; g.fillText("BUILDING SINCE 2025", 256, 130);
    });

    const note = (text: string, bg: string) => canvasTex(128, 128, (g) => {
      g.fillStyle = bg; g.fillRect(0, 0, 128, 128);
      g.fillStyle = C.ink; g.font = "bold 20px sans-serif"; g.textAlign = "center";
      text.split("\n").forEach((l, i) => g.fillText(l, 64, 50 + i * 26));
    });
    const notes = [note("CommBank\n2026", "#f7d77a"), note("YC\nShiptivity", "#f4a99a"), note("Walmart\nUSA", "#a9d3b5"), note("Amity\nBCA", "#b9c4f0")];
    return { floor, wall, screen, sky, sign, notes };
  }, []);
}

/** Hover lift + click → scroll to its section. */
function Hotspot({ id, children, label, onSelect }: { id: SectionId; children: ReactNode; label: string; onSelect?: () => void }) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  useFrame((_, d) => {
    const g = ref.current;
    if (!g) return;
    const k = 1 - Math.exp(-10 * Math.min(d, 0.05));
    g.position.y += ((hover ? 0.08 : 0) - g.position.y) * k;
  });
  return (
    <group
      ref={ref}
      name={label}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); setHover(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={() => { setHover(false); document.body.style.cursor = ""; }}
      onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSelect?.(); scrollToSection(id); }}
    >
      {children}
    </group>
  );
}

function Room() {
  const t = useTextures();
  const books = useMemo(() => {
    const cols = [C.terracotta, C.teal, C.amber, C.plum, C.sage, C.cream, C.ink];
    const out: { y: number; z: number; h: number; w: number; c: string; tilt: number }[] = [];
    [0.55, 1.45, 2.35, 3.15].forEach((y, row) => {
      let z = -1.85;
      let i = 0;
      while (z < -0.25 + (row % 2) * -0.4) {
        const w = 0.1 + ((row * 7 + i * 5) % 4) * 0.03;
        const h = 0.5 + ((row * 3 + i * 7) % 5) * 0.06;
        out.push({ y, z: z + w / 2, h, w, c: cols[(row * 3 + i) % cols.length] ?? C.ink, tilt: i % 9 === 8 ? 0.25 : 0 });
        z += w + 0.015; i++;
      }
    });
    return out;
  }, []);

  return (
    <group>
      {/* floor + walls */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow position={[0, 0, 0]}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial map={t.floor} roughness={0.7} />
      </mesh>
      <mesh position={[0, 3, -5]} receiveShadow>
        <boxGeometry args={[10, 6, 0.1]} />
        <meshStandardMaterial map={t.wall} roughness={0.95} />
      </mesh>
      <mesh position={[-5, 3, 0]} rotation-y={Math.PI / 2} receiveShadow>
        <boxGeometry args={[10, 6, 0.1]} />
        <meshStandardMaterial map={t.wall} roughness={0.95} />
      </mesh>
      {/* baseboards */}
      <mesh position={[0, 0.1, -4.93]}><boxGeometry args={[10, 0.2, 0.06]} /><meshStandardMaterial color={C.woodDark} /></mesh>
      <mesh position={[-4.93, 0.1, 0]}><boxGeometry args={[0.06, 0.2, 10]} /><meshStandardMaterial color={C.woodDark} /></mesh>
      {/* rug */}
      <mesh rotation-x={-Math.PI / 2} position={[0.4, 0.012, -1.2]} receiveShadow>
        <circleGeometry args={[2.3, 48]} />
        <meshStandardMaterial color={C.terracotta} roughness={1} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.4, 0.016, -1.2]}>
        <ringGeometry args={[1.6, 1.8, 48]} />
        <meshStandardMaterial color={C.cream} roughness={1} />
      </mesh>
      {/* sign */}
      <mesh position={[2.6, 4.4, -4.93]}>
        <planeGeometry args={[2.6, 0.81]} />
        <meshStandardMaterial map={t.sign} roughness={0.8} />
      </mesh>

      {/* DESK → projects */}
      <Hotspot id="projects" label="Desk and monitor" onSelect={() => setDeveloperMode("typing")}>
        <RoundedBox args={[3.4, 0.12, 1.4]} radius={0.04} position={[0.5, 1.5, -4]} castShadow receiveShadow>
          <meshStandardMaterial color={C.wood} roughness={0.6} />
        </RoundedBox>
        {[[-1.1, -4.6], [2.1, -4.6], [-1.1, -3.4], [2.1, -3.4]].map(([x, z], i) => (
          <mesh key={i} position={[x ?? 0, 0.72, z ?? 0]} castShadow><boxGeometry args={[0.1, 1.44, 0.1]} /><meshStandardMaterial color={C.ink} /></mesh>
        ))}
        {/* monitor */}
        <RoundedBox args={[1.9, 1.2, 0.08]} radius={0.04} position={[0.5, 2.4, -4.3]} castShadow>
          <meshStandardMaterial color={C.ink} />
        </RoundedBox>
        <mesh position={[0.5, 2.4, -4.255]}>
          <planeGeometry args={[1.78, 1.1]} />
          <meshStandardMaterial map={t.screen} emissive="#ffffff" emissiveMap={t.screen} emissiveIntensity={0.9} toneMapped={false} />
        </mesh>
        <mesh position={[0.5, 1.7, -4.35]}><boxGeometry args={[0.1, 0.4, 0.08]} /><meshStandardMaterial color={C.ink} /></mesh>
        <mesh position={[0.5, 1.57, -4.3]}><boxGeometry args={[0.5, 0.03, 0.3]} /><meshStandardMaterial color={C.ink} /></mesh>
        {/* keyboard */}
        <RoundedBox args={[1.1, 0.05, 0.36]} radius={0.02} position={[0.5, 1.585, -3.65]} castShadow>
          <meshStandardMaterial color={C.cream} />
        </RoundedBox>
        {/* mug */}
        <mesh position={[1.75, 1.7, -3.6]} castShadow><cylinderGeometry args={[0.12, 0.11, 0.26, 20]} /><meshStandardMaterial color={C.terracotta} /></mesh>
        <mesh position={[1.88, 1.7, -3.6]} rotation-z={Math.PI / 2}><torusGeometry args={[0.07, 0.022, 8, 16]} /><meshStandardMaterial color={C.terracotta} /></mesh>
        {/* lamp */}
        <group position={[-0.75, 1.56, -4.2]}>
          <mesh><cylinderGeometry args={[0.2, 0.22, 0.05, 20]} /><meshStandardMaterial color={C.amber} metalness={0.3} roughness={0.4} /></mesh>
          <mesh position={[0.1, 0.4, 0.05]} rotation-z={-0.3}><cylinderGeometry args={[0.025, 0.025, 0.85]} /><meshStandardMaterial color={C.amber} /></mesh>
          <mesh position={[0.3, 0.8, 0.2]} rotation-x={0.5} rotation-z={-0.6}><coneGeometry args={[0.22, 0.32, 20, 1, true]} /><meshStandardMaterial color={C.amber} side={THREE.DoubleSide} /></mesh>
          <pointLight position={[0.35, 0.65, 0.35]} intensity={6} distance={5} color="#ffbe72" castShadow />
        </group>
      </Hotspot>

      {/* CHAIR */}
      <group position={[0.5, 0, -2.6]}>
        <RoundedBox args={[0.9, 0.14, 0.85]} radius={0.05} position={[0, 0.95, 0]} castShadow><meshStandardMaterial color={C.teal} /></RoundedBox>
        <RoundedBox args={[0.9, 1, 0.12]} radius={0.05} position={[0, 1.55, 0.42]} rotation-x={-0.1} castShadow><meshStandardMaterial color={C.teal} /></RoundedBox>
        <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.05, 0.05, 0.85]} /><meshStandardMaterial color={C.ink} /></mesh>
        <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.45, 0.45, 0.06, 5]} /><meshStandardMaterial color={C.ink} /></mesh>
      </group>

      <Developer />

      {/* BOOKSHELF → skills */}
      <Hotspot id="skills" label="Bookshelf">
        <group position={[-4.6, 0, 0]}>
          <mesh position={[-0.27, 1.9, -1]} castShadow><boxGeometry args={[0.06, 3.8, 2.1]} /><meshStandardMaterial color="#4a2d1c" /></mesh>
          <mesh position={[0, 1.9, -2.02]} castShadow><boxGeometry args={[0.6, 3.8, 0.06]} /><meshStandardMaterial color={C.woodDark} /></mesh>
          <mesh position={[0, 1.9, 0.02]} castShadow><boxGeometry args={[0.6, 3.8, 0.06]} /><meshStandardMaterial color={C.woodDark} /></mesh>
          <mesh position={[0, 3.78, -1]}><boxGeometry args={[0.6, 0.06, 2.1]} /><meshStandardMaterial color={C.woodDark} /></mesh>
          {[0.5, 1.4, 2.3, 3.1].map((y) => (
            <mesh key={y} position={[0.06, y, -1]}><boxGeometry args={[0.56, 0.05, 1.98]} /><meshStandardMaterial color={C.wood} /></mesh>
          ))}
          {books.map((b, i) => (
            <mesh key={i} position={[0.05, b.y + b.h / 2 + 0.03, b.z]} rotation-x={b.tilt} castShadow>
              <boxGeometry args={[0.42, b.h, b.w]} /><meshStandardMaterial color={b.c} roughness={0.7} />
            </mesh>
          ))}
          <mesh position={[0.05, 3.42, -0.55]}><icosahedronGeometry args={[0.2, 0]} /><meshStandardMaterial color={C.amber} flatShading /></mesh>
        </group>
      </Hotspot>

      {/* CORKBOARD → experience */}
      <Hotspot id="experience" label="Pinboard">
        <group position={[-2.6, 3.1, -4.92]}>
          <RoundedBox args={[2.2, 1.5, 0.06]} radius={0.03} castShadow><meshStandardMaterial color={C.woodDark} /></RoundedBox>
          <mesh position={[0, 0, 0.035]}><planeGeometry args={[2.04, 1.34]} /><meshStandardMaterial color="#c49a6c" roughness={1} /></mesh>
          {t.notes.map((n, i) => (
            <group key={i} position={[-0.72 + i * 0.48, (i % 2) * 0.25 - 0.1, 0.045]} rotation-z={((i % 3) - 1) * 0.12}>
              <mesh><planeGeometry args={[0.42, 0.42]} /><meshStandardMaterial map={n} /></mesh>
              <mesh position={[0, 0.17, 0.02]}><sphereGeometry args={[0.03]} /><meshStandardMaterial color={C.terracotta} /></mesh>
            </group>
          ))}
        </group>
      </Hotspot>

      {/* WINDOW + PLANT → about */}
      <Hotspot id="about" label="Window">
        <group position={[-4.93, 3, 2]} rotation-y={Math.PI / 2}>
          <mesh><boxGeometry args={[2.3, 2, 0.08]} /><meshStandardMaterial color={C.cream} /></mesh>
          <mesh position={[0, 0, 0.05]}><planeGeometry args={[2.1, 1.8]} /><meshBasicMaterial map={t.sky} toneMapped={false} /></mesh>
          <mesh position={[0, 0, 0.07]}><boxGeometry args={[0.06, 1.8, 0.04]} /><meshStandardMaterial color={C.cream} /></mesh>
          <mesh position={[0, 0, 0.07]}><boxGeometry args={[2.1, 0.06, 0.04]} /><meshStandardMaterial color={C.cream} /></mesh>
          <mesh position={[0, -1.05, 0.15]}><boxGeometry args={[2.5, 0.08, 0.3]} /><meshStandardMaterial color={C.wood} /></mesh>
        </group>
        <group position={[-4.1, 0, 3.6]}>
          <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.35, 0.28, 0.7, 20]} /><meshStandardMaterial color={C.terracotta} /></mesh>
          {Array.from({ length: 9 }, (_, i) => (
            <mesh key={i} position={[Math.cos(i * 0.7) * 0.15, 1.05 + (i % 3) * 0.18, Math.sin(i * 0.7) * 0.15]} rotation={[Math.cos(i) * 0.6, i * 0.7, Math.sin(i) * 0.6]} castShadow>
              <sphereGeometry args={[0.28, 8, 6]} /><meshStandardMaterial color={i % 2 ? C.sage : "#5f7f52"} flatShading />
            </mesh>
          ))}
        </group>
      </Hotspot>

      {/* SIDE TABLE + paper plane → contact */}
      <Hotspot id="contact" label="Letters side table">
        <group position={[3.4, 0, -4]}>
          <mesh position={[0, 1, 0]} castShadow><cylinderGeometry args={[0.6, 0.6, 0.08, 28]} /><meshStandardMaterial color={C.wood} /></mesh>
          <mesh position={[0, 0.5, 0]}><cylinderGeometry args={[0.06, 0.06, 1]} /><meshStandardMaterial color={C.ink} /></mesh>
          <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.35, 0.35, 0.05, 20]} /><meshStandardMaterial color={C.ink} /></mesh>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0.05 * i - 0.05, 1.07 + i * 0.025, 0]} rotation-y={i * 0.3}>
              <boxGeometry args={[0.55, 0.02, 0.36]} /><meshStandardMaterial color={i === 2 ? C.amber : C.cream} />
            </mesh>
          ))}
          <PaperPlane />
        </group>
      </Hotspot>
    </group>
  );
}

function PaperPlane() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = clock.elapsedTime;
    m.position.set(Math.cos(t * 0.6) * 0.9, 2 + Math.sin(t * 1.2) * 0.15, Math.sin(t * 0.6) * 0.9);
    m.rotation.set(0, -t * 0.6, Math.sin(t * 1.2) * 0.2);
  });
  return (
    <mesh ref={ref} castShadow>
      <coneGeometry args={[0.14, 0.45, 3]} />
      <meshStandardMaterial color={C.cream} flatShading />
    </mesh>
  );
}

const smooth = (x: number) => x * x * (3 - 2 * x);
function CameraRig() {
  const { camera, size } = useThree();
  const look = useRef(new THREE.Vector3(0, 1, 0));
  const tp = new THREE.Vector3();
  const tt = new THREE.Vector3();
  useFrame((state, delta) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? (window.scrollY / max) * (SECTIONS.length - 1) : 0;
    const i = Math.min(Math.floor(p), SECTIONS.length - 2);
    const a = SECTIONS[i];
    const b = SECTIONS[i + 1];
    if (!a || !b) return;
    const f = smooth(Math.min(Math.max(p - i, 0), 1));
    tp.set(...a.pos).lerp(tt.set(...b.pos), f);
    const target = new THREE.Vector3(...a.target).lerp(new THREE.Vector3(...b.target), f);
    // gentle parallax from the pointer
    tp.x += state.pointer.x * 0.25;
    tp.y += state.pointer.y * 0.15;
    // pull back on narrow screens
    if (size.width < 700) tp.lerp(target, -0.35);
    const k = 1 - Math.exp(-4 * Math.min(delta, 0.05));
    camera.position.lerp(tp, k);
    look.current.lerp(target, k);
    camera.lookAt(look.current);
  });
  return null;
}

export default function Studio() {
  const [ready, setReady] = useState(false);
  return (
    <div className="h-full w-full" data-scene-ready={ready ? "" : undefined}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [9.5, 6.8, 9.5], fov: 38 }}
        onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; requestAnimationFrame(() => setReady(true)); }}
      >
        <color attach="background" args={["#241d33"]} />
        <fog attach="fog" args={["#241d33", 16, 30]} />
        <ambientLight intensity={0.35} color="#ffd9b0" />
        <hemisphereLight args={["#ffe2bf", "#3a2a4a", 0.6]} />
        <directionalLight position={[6, 9, 5]} intensity={1.6} color="#ffd6a8" castShadow shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
        <Environment resolution={64}>
          <Lightformer intensity={1.5} position={[0, 5, 5]} scale={[10, 5, 1]} color="#ffe6c8" />
          <Lightformer intensity={0.8} color="#9b7cc4" position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
        </Environment>
        <Room />
        <ContactShadows position={[0, 0.02, 0]} opacity={0.35} scale={12} blur={2.5} far={4} />
        <CameraRig />
      </Canvas>
    </div>
  );
}
