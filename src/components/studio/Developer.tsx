import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { SECTIONS } from "./sections";

/**
 * Ayushi at her desk: a soft, stylized, procedural character seen from behind.
 * Never draw facial features; head yaw stays clamped so she never faces the visitor.
 */

export type DevMode = "idle" | "typing" | "music";
const store = { forced: null as DevMode | null, until: 0, nearDesk: false };
export function setDeveloperMode(m: DevMode) {
  store.forced = m;
  store.until = performance.now() + 12000;
}

const P = {
  skin: "#f6d3bb", hair: "#24150f", hair2: "#3b2319", hairShine: "#8a5a40",
  cardigan: "#f4e8d6", rib: "#e8d8c0", top: "#d99a9e", skirt: "#3b3540",
  shoe: "#5a3a2c", bud: "#ffffff",
};
const MAX_YAW = 0.2;
const HIP = new THREE.Vector3(0.5, 1.12, -2.45);

// --- materials (shared) ---
const M = {
  skin: new THREE.MeshStandardMaterial({ color: P.skin, roughness: 0.62, emissive: "#ffb08a", emissiveIntensity: 0.12 }),
  hair: new THREE.MeshPhysicalMaterial({ color: P.hair, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color(P.hairShine), sheenRoughness: 0.6 }),
  hair2: new THREE.MeshPhysicalMaterial({ color: P.hair2, roughness: 0.45, sheen: 1, sheenColor: new THREE.Color("#b07a58"), sheenRoughness: 0.3 }),
  cardigan: new THREE.MeshPhysicalMaterial({ color: P.cardigan, roughness: 0.85, sheen: 0.6, sheenColor: new THREE.Color("#fff6e8"), emissive: "#ffe6c8", emissiveIntensity: 0.05 }),
  rib: new THREE.MeshStandardMaterial({ color: P.rib, roughness: 0.9 }),
  top: new THREE.MeshStandardMaterial({ color: P.top, roughness: 0.7 }),
  skirt: new THREE.MeshStandardMaterial({ color: P.skirt, roughness: 0.75 }),
  shoe: new THREE.MeshStandardMaterial({ color: P.shoe, roughness: 0.35, metalness: 0.1 }),
  bud: new THREE.MeshStandardMaterial({ color: P.bud, roughness: 0.4 }),
};

const lathe = (pts: [number, number][], seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

/** Pleated skirt: lathe whose radius ripples around the circumference. */
function pleatedSkirt() {
  const g = lathe([[0.2, 0.12], [0.235, 0.05], [0.29, -0.06], [0.33, -0.12]], 64);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const a = Math.atan2(v.z, v.x);
    const depth = THREE.MathUtils.clamp((0.12 - v.y) / 0.24, 0, 1);
    const f = 1 + Math.abs(Math.sin(a * 9)) * 0.06 * depth;
    pos.setXYZ(i, v.x * f, v.y, v.z * f);
  }
  g.computeVertexNormals();
  return g;
}

const UP = new THREE.Vector3(0, 1, 0);
function placeLimb(m: THREE.Mesh | null, a: THREE.Vector3, b: THREE.Vector3, len: number) {
  if (!m) return;
  const d = new THREE.Vector3().subVectors(b, a);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.scale.set(1, d.length() / len, 1);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
}

export default function Developer() {
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const hairSwing = useRef<THREE.Group>(null);
  const shL = useRef<THREE.Object3D>(null);
  const shR = useRef<THREE.Object3D>(null);
  const earL = useRef<THREE.Object3D>(null);
  const earR = useRef<THREE.Object3D>(null);
  const limbs = useRef<Record<string, THREE.Mesh | null>>({});
  const hands = useRef<(THREE.Group | null)[]>([null, null]);
  const fingers = useRef<(THREE.Mesh | null)[]>([]);
  const cable = useRef<THREE.Mesh>(null);
  const w = useRef({ typing: 0, music: 0 });
  const spring = useRef({ x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0 });
  const tmp = useMemo(() => Array.from({ length: 8 }, () => new THREE.Vector3()), []);

  const geo = useMemo(() => {
    const cardigan = lathe([[0.0, 0], [0.19, 0], [0.205, 0.08], [0.17, 0.24], [0.18, 0.36], [0.215, 0.5], [0.2, 0.6], [0.11, 0.68], [0.05, 0.7]]);
    const hem = new THREE.TorusGeometry(0.19, 0.025, 10, 32);
    const skirt = pleatedSkirt();
    // hair locks: wavy tubes around the back/sides with curled tips
    const locks: { g: THREE.TubeGeometry; tone: number }[] = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = -1.75 + (i / (n - 1)) * 3.5; // 0 = straight back (+z)
      const r0 = 0.2;
      const len = 0.5 + Math.cos(a) * 0.12 + (i % 3) * 0.04;
      const pts: THREE.Vector3[] = [];
      const sx = Math.sin(a), cz = Math.cos(a);
      // start on the crown, follow the skull outward, then fall down the back
      pts.push(new THREE.Vector3(sx * 0.05, 0.37, cz * 0.05 + 0.03));
      pts.push(new THREE.Vector3(sx * 0.14, 0.33, cz * 0.14 + 0.04));
      pts.push(new THREE.Vector3(sx * 0.2, 0.22, cz * 0.2 + 0.05));
      for (let k = 1; k <= 8; k++) {
        const t = k / 8;
        const r = r0 * (1.02 + 0.08 * Math.sin(t * Math.PI));
        const wave = Math.sin(t * 7 + i * 1.3) * 0.022 * t;
        let x = sx * r + wave * cz;
        let z = cz * r + 0.05 - wave * sx + t * 0.04;
        let y = 0.16 - t * len;
        if (t > 0.75) { const c = (t - 0.75) / 0.25; x += sx * c * 0.04; z += cz * c * 0.04; y += c * c * 0.035; }
        pts.push(new THREE.Vector3(x, y, z));
      }
      const rad = 0.058 - (i % 4) * 0.006;
      locks.push({ g: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, rad, 8), tone: i % 3 });
    }
    return { cardigan, hem, skirt, locks };
  }, []);

  const L = (k: string) => (m: THREE.Mesh | null) => { limbs.current[k] = m; };

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? (window.scrollY / max) * (SECTIONS.length - 1) : 0;
    const desk = SECTIONS.findIndex((s) => s.id === "projects");
    const near = Math.abs(p - desk) < 0.6;
    if (store.nearDesk && !near && store.forced) store.forced = null;
    store.nearDesk = near;

    let mode: DevMode;
    if (store.forced && performance.now() < store.until) mode = store.forced;
    else {
      store.forced = null;
      const c = t % 22;
      mode = c < 11 ? "typing" : c < 17 ? "music" : "idle";
      if (!near && mode === "typing" && c > 8) mode = "idle";
    }
    const k = 1 - Math.exp(-2.5 * dt);
    w.current.typing += ((mode === "typing" ? 1 : 0) - w.current.typing) * k;
    w.current.music += ((mode === "music" ? 1 : 0) - w.current.music) * k;
    const { typing: wt, music: wm } = w.current;

    const breath = Math.sin(t * 1.6) * 0.01;
    const beat = Math.sin(t * Math.PI * 2 * 0.85);
    if (torso.current) {
      torso.current.rotation.x = -0.1 - wt * 0.05 + breath + wm * beat * 0.012;
      torso.current.rotation.z = Math.sin(t * 0.85) * 0.03 * wm + Math.sin(t * 0.23) * 0.008;
      torso.current.scale.set(1.1 + breath * 0.5, 1.1, 1.1 + breath);
    }
    if (head.current) {
      const yaw = Math.sin(t * 0.37) * 0.1 * (1 - wt * 0.6) + Math.sin(t * 0.85) * 0.05 * wm;
      head.current.rotation.y = THREE.MathUtils.clamp(yaw, -MAX_YAW, MAX_YAW);
      head.current.rotation.x = 0.1 + wt * 0.06 + wm * Math.max(0, beat) * 0.11 + Math.sin(t * 0.5) * 0.015;
      head.current.rotation.z = Math.sin(t * 0.85 + 1) * 0.05 * wm;
      // hair lags behind head motion (damped spring)
      const s = spring.current;
      const hx = head.current.rotation.x, hz = head.current.rotation.z;
      const ax = -(hx - s.px) / Math.max(dt, 1e-3) * 0.05, az = -(hz - s.pz) / Math.max(dt, 1e-3) * 0.05;
      s.px = hx; s.pz = hz;
      s.vx += (ax - s.x * 40) * dt; s.vz += (az - s.z * 40) * dt;
      s.vx *= Math.exp(-6 * dt); s.vz *= Math.exp(-6 * dt);
      s.x = THREE.MathUtils.clamp(s.x + s.vx * dt, -0.12, 0.12);
      s.z = THREE.MathUtils.clamp(s.z + s.vz * dt, -0.12, 0.12);
      if (hairSwing.current) hairSwing.current.rotation.set(s.x - hx * 0.35, 0, s.z - hz * 0.4);
    }
    torso.current?.updateWorldMatrix(true, true);

    // arms: shoulder → elbow (tucked in) → hand on keyboard
    [shL.current, shR.current].forEach((sh, i) => {
      if (!sh) return;
      const side = i === 0 ? -1 : 1;
      const s = sh.getWorldPosition(tmp[0]!);
      const tap = Math.abs(Math.sin(t * 11 + i * 2.1)) * Math.sin(t * 3.3 + i) * 0.012 * wt;
      const restX = 0.5 + side * 0.26, typeX = 0.5 + side * 0.17 + Math.sin(t * 1.3 + i * 3) * 0.035 * wt;
      const hand = tmp[1]!.set(
        THREE.MathUtils.lerp(restX, typeX, wt),
        1.655 + tap + wm * Math.max(0, beat) * 0.006,
        THREE.MathUtils.lerp(-3.36, -3.58, wt),
      );
      const elbow = tmp[2]!.set(s.x + side * 0.05, 1.48, -2.86 - wt * 0.05);
      placeLimb(limbs.current[`ua${i}`] ?? null, s, elbow, 1);
      placeLimb(limbs.current[`fa${i}`] ?? null, elbow, hand, 1);
      placeLimb(limbs.current[`cu${i}`] ?? null, tmp[3]!.lerpVectors(elbow, hand, 0.78), tmp[4]!.lerpVectors(elbow, hand, 0.9), 1);
      const h = hands.current[i];
      if (h) { h.position.copy(hand); h.rotation.set(0.12 + tap * 4, 0, side * -0.12); }
    });
    fingers.current.forEach((f, j) => {
      if (f) f.rotation.x = -Math.PI / 2 - 0.35 - Math.max(0, Math.sin(t * (13 + (j % 5) * 1.7) + j * 1.9)) * 0.6 * wt;
    });

    if (cable.current && earL.current && earR.current) {
      const a = earL.current.getWorldPosition(tmp[5]!).clone();
      const b = earR.current.getWorldPosition(tmp[6]!).clone();
      const y = a.clone().add(b).multiplyScalar(0.5);
      y.y -= 0.36; y.z -= 0.1;
      const curve = new THREE.CatmullRomCurve3([
        a, new THREE.Vector3(a.x + 0.02, a.y - 0.18, a.z - 0.08), y,
        new THREE.Vector3(y.x + 0.14, y.y - 0.14, y.z - 0.3), new THREE.Vector3(1.05, 1.575, -3.55),
      ]);
      const curve2 = new THREE.CatmullRomCurve3([b, new THREE.Vector3(b.x - 0.02, b.y - 0.18, b.z - 0.08), y.clone()]);
      const merged = mergeTubes(new THREE.TubeGeometry(curve, 40, 0.006, 4), new THREE.TubeGeometry(curve2, 16, 0.006, 4));
      cable.current.geometry.dispose();
      cable.current.geometry = merged;
    }
  });

  const onHead = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); setDeveloperMode("music"); };
  const hover = { onPointerOver: () => { document.body.style.cursor = "pointer"; }, onPointerOut: () => { document.body.style.cursor = ""; } };

  return (
    <group name="Ayushi at her desk">
      {/* soft key light so she reads clearly at dusk, plus a contact shadow on the seat */}
      <pointLight position={[1.4, 3.2, -1.5]} intensity={4} distance={4} decay={1.6} color="#ffe2c4" />
      <pointLight position={[0.5, 2.3, -1.9]} intensity={1.2} distance={2.2} color="#ffd2b0" />
      <mesh position={[0.5, 1.025, -2.55]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.34, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.22} depthWrite={false} />
      </mesh>

      {/* pleated skirt over the hips, thighs forward, bare shins, loafers */}
      <mesh geometry={geo.skirt} material={M.skirt} position={[HIP.x, HIP.y + 0.02, HIP.z]} castShadow />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={M.skirt} position={[0.5 + s * 0.11, 1.11, -2.72]} rotation-x={Math.PI / 2} castShadow>
            <capsuleGeometry args={[0.1, 0.38, 6, 14]} />
          </mesh>
          {/* skirt hem flare over the knee */}
          <mesh material={M.skirt} position={[0.5 + s * 0.11, 1.1, -2.98]} rotation-x={Math.PI / 2} scale={[1.15, 0.5, 1]}>
            <cylinderGeometry args={[0.13, 0.11, 0.1, 14, 1, true]} />
          </mesh>
          <mesh material={M.skin} position={[0.5 + s * 0.11, 0.6, -3.08]} rotation-x={-0.08} castShadow>
            <capsuleGeometry args={[0.05, 0.86, 6, 12]} />
          </mesh>
          <group position={[0.5 + s * 0.11, 0.07, -3.17]}>
            <mesh material={M.shoe} scale={[0.75, 0.55, 1.4]} castShadow><sphereGeometry args={[0.09, 14, 10]} /></mesh>
            <mesh material={M.shoe} position={[0, -0.04, 0]}><boxGeometry args={[0.13, 0.02, 0.24]} /></mesh>
          </group>
        </group>
      ))}

      {/* torso pivots at the hips */}
      <group ref={torso} position={[HIP.x, HIP.y + 0.08, HIP.z]} scale={1.1}>
        <mesh geometry={geo.cardigan} material={M.cardigan} castShadow />
        <mesh geometry={geo.hem} material={M.rib} position={[0, 0.03, 0]} rotation-x={Math.PI / 2} scale={[1.05, 1.05, 1]} />
        {/* dusty rose top at the neckline (front) */}
        <mesh material={M.top} position={[0, 0.56, -0.13]} rotation-x={0.35} scale={[1, 1, 0.5]}>
          <sphereGeometry args={[0.1, 14, 10]} />
        </mesh>
        {/* cardigan back seam + soft shoulder caps */}
        <mesh material={M.rib} position={[0, 0.32, 0.188]} rotation-x={-0.05}><boxGeometry args={[0.012, 0.5, 0.01]} /></mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} material={M.cardigan} position={[s * 0.2, 0.6, 0]} castShadow><sphereGeometry args={[0.085, 14, 10]} /></mesh>
        ))}
        <object3D ref={shL} position={[-0.21, 0.58, 0]} />
        <object3D ref={shR} position={[0.21, 0.58, 0]} />
        <mesh material={M.skin} position={[0, 0.74, 0]}><capsuleGeometry args={[0.05, 0.08, 4, 12]} /></mesh>

        <group ref={head} position={[0, 0.8, 0]} onClick={onHead} {...hover}>
          {/* plain head, no face */}
          <mesh material={M.skin} position={[0, 0.17, -0.02]} scale={[1, 1.1, 1.02]} castShadow><sphereGeometry args={[0.165, 24, 18]} /></mesh>
          {/* crown volume */}
          <mesh material={M.hair} position={[0, 0.21, 0.025]} scale={[1.16, 1.12, 1.16]} castShadow>
            <sphereGeometry args={[0.17, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          </mesh>
          <mesh material={M.hair} position={[0, 0.15, 0.06]} scale={[1.14, 1.08, 1]} castShadow><sphereGeometry args={[0.18, 22, 16]} /></mesh>
          {/* soft parting highlight */}
          <mesh material={M.hair2} position={[0.03, 0.39, 0.03]} rotation-x={Math.PI / 2} scale={[0.25, 1, 1]}><torusGeometry args={[0.1, 0.02, 6, 16, Math.PI]} /></mesh>
          {/* side layers frame and fully hide the face area */}
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh material={M.hair2} position={[s * 0.16, 0.08, -0.05]} rotation-z={s * 0.08} scale={[0.5, 1.7, 1.05]} castShadow><sphereGeometry args={[0.12, 16, 14]} /></mesh>
              <mesh material={M.hair} position={[s * 0.13, 0.18, -0.12]} rotation-z={s * 0.4} scale={[0.6, 1.2, 0.7]}><sphereGeometry args={[0.1, 14, 12]} /></mesh>
            </group>
          ))}
          <group ref={hairSwing} position={[0, 0.16, 0]}>
            <group position={[0, -0.16, 0]}>
              {geo.locks.map((l, i) => (
                <mesh key={i} geometry={l.g} material={l.tone === 1 ? M.hair2 : M.hair} castShadow />
              ))}
            </group>
          </group>
          {/* earbuds */}
          <object3D ref={earL} position={[-0.17, 0.13, -0.04]} />
          <object3D ref={earR} position={[0.17, 0.13, -0.04]} />
          {[-1, 1].map((s) => (
            <mesh key={s} material={M.bud} position={[s * 0.19, 0.13, -0.04]}><sphereGeometry args={[0.02, 10, 8]} /></mesh>
          ))}
        </group>
      </group>

      {/* arms: cardigan sleeves with ribbed cuffs, slim hands (placed every frame) */}
      {[0, 1].map((i) => (
        <group key={i}>
          <mesh ref={L(`ua${i}`)} material={M.cardigan} castShadow><cylinderGeometry args={[0.068, 0.082, 1, 14]} /></mesh>
          <mesh ref={L(`fa${i}`)} material={M.cardigan} castShadow><cylinderGeometry args={[0.052, 0.066, 1, 14]} /></mesh>
          <mesh ref={L(`cu${i}`)} material={M.rib}><cylinderGeometry args={[0.05, 0.05, 1, 12]} /></mesh>
          <group ref={(g) => { hands.current[i] = g; }}>
            <mesh material={M.skin} scale={[1, 0.42, 1.2]} castShadow><sphereGeometry args={[0.048, 14, 10]} /></mesh>
            {Array.from({ length: 4 }, (_, j) => (
              <mesh key={j} material={M.skin} ref={(m) => { fingers.current[i * 4 + j] = m; }} position={[(j - 1.5) * 0.021, 0, -0.05]}>
                <capsuleGeometry args={[0.008, 0.04, 3, 6]} />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      <mesh ref={cable} material={M.bud}><bufferGeometry /></mesh>
    </group>
  );
}

function mergeTubes(a: THREE.BufferGeometry, b: THREE.BufferGeometry) {
  const g = new THREE.BufferGeometry();
  const pa = a.getAttribute("position").array as Float32Array, pb = b.getAttribute("position").array as Float32Array;
  const na = a.getAttribute("normal").array as Float32Array, nb = b.getAttribute("normal").array as Float32Array;
  const ia = a.getIndex()!.array, ib = b.getIndex()!.array;
  const off = pa.length / 3;
  g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from([...pa, ...pb]), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(Float32Array.from([...na, ...nb]), 3));
  g.setIndex([...Array.from(ia), ...Array.from(ib, (v) => v + off)]);
  a.dispose(); b.dispose();
  return g;
}
