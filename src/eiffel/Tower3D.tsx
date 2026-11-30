// Procedural 3D Eiffel Tower (iron lattice, arches, three floors, antenna), 3D workers and the CC0 "RobotExpressive" guide.
import * as THREE from "three";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";

const sat = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const v = sat(x); return v * v * (3 - 2 * v); };
const rnd = (i: number, s = 1) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- geometry of the tower, in metres ---------- */
const lerpTable = (tab: [number, number][], h: number) => {
  if (h <= tab[0][0]) return tab[0][1];
  for (let i = 0; i < tab.length - 1; i++) { const [a, va] = tab[i], [b, vb] = tab[i + 1]; if (h <= b) { const u = (h - a) / (b - a); return va + (vb - va) * (u * u * (3 - 2 * u) * 0.35 + u * 0.65); } }
  return tab[tab.length - 1][1];
};
/** half-width of the tower footprint at height h */
export const W = (h: number) => lerpTable([[0, 62.5], [20, 53], [40, 43.5], [57.6, 36], [80, 29], [115.7, 21], [150, 15.5], [200, 11], [250, 8.4], [276, 7.4], [292, 5.6]], h);
/** width of one pillar at height h (the pillars merge at the second floor) */
export const LW = (h: number) => Math.min(W(h), lerpTable([[0, 25.5], [57.6, 23], [115.7, 21]], h));
export const FLOORS = [57.6, 115.7, 276];
export const TOP = 330;

type Beam = { a: THREE.Vector3; b: THREE.Vector3; r: number; h: number; ord: number };
const buildBeams = (): Beam[] => {
  const out: Beam[] = [];
  const add = (a: THREE.Vector3, b: THREE.Vector3, r: number) => out.push({ a, b, r, h: Math.min(a.y, b.y), ord: out.length });
  const box = (pts: (h: number) => [number, number][], h0: number, h1: number, n: number, r: number, rb: number) => {
    for (let i = 0; i < n; i++) {
      const ya = h0 + ((h1 - h0) * i) / n, yb = h0 + ((h1 - h0) * (i + 1)) / n, A = pts(ya), B = pts(yb);
      const v = (p: [number, number], y: number) => new THREE.Vector3(p[0], y, p[1]);
      for (let c = 0; c < 4; c++) add(v(A[c], ya), v(B[c], yb), r);                                  // corner columns
      for (let c = 0; c < 4; c++) add(v(B[c], yb), v(B[(c + 1) % 4], yb), rb);                        // horizontal ring
      for (let c = 0; c < 4; c++) { const c2 = (c + 1) % 4; add(v(A[c], ya), v(B[c2], yb), rb * 0.7); add(v(A[c2], ya), v(B[c], yb), rb * 0.7); } // X bracing
    }
  };
  // four pillars, from the ground to the second floor
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    box((h) => { const w = W(h), l = LW(h); return [[sx * w, sz * w], [sx * (w - l), sz * w], [sx * (w - l), sz * (w - l)], [sx * w, sz * (w - l)]]; }, 0, FLOORS[1], 20, 1.25, 0.55);
  }
  // single shaft up to the top
  box((h) => { const w = W(h); return [[w, w], [-w, w], [-w, -w], [w, -w]]; }, FLOORS[1], 292, 24, 1.0, 0.45);
  return out;
};

const ARCH = (face: number) => {
  const y0 = 9, apex = 50, X0 = W(y0) - LW(y0) + 1.5, pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) { const th = Math.PI * (1 - i / 40), x = X0 * Math.cos(th), y = y0 + (apex - y0) * Math.sin(th), z = W(y) + 0.5;
    const p = new THREE.Vector3(x, y, z); p.applyAxisAngle(new THREE.Vector3(0, 1, 0), (face * Math.PI) / 2); pts.push(p); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 1.1, 6, false);
};

const IRON = "#6a4e39";
export type TowerMode = { build?: number; fly?: number; glow?: number[]; scale?: number };

/** The tower. build: 0→1 rises from the ground; fly: 0→1 parts fly in from all around; glow: per-floor highlight 0..1 */
export const Tower: React.FC<TowerMode> = ({ build = 1, fly = 1, glow = [0, 0, 0], scale = 0.01 }) => {
  const beams = useMemo(buildBeams, []);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: IRON, metalness: 0.45, roughness: 0.55 }), []);
  const mesh = useMemo(() => { const m = new THREE.InstancedMesh(geo, mat, beams.length); m.frustumCulled = false; return m; }, [geo, mat, beams.length]);
  const arches = useMemo(() => [0, 1, 2, 3].map(ARCH), []);
  const floorMats = useMemo(() => [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: "#5a4231", metalness: 0.4, roughness: 0.6, emissive: new THREE.Color("#ffd23f"), emissiveIntensity: 0 })), []);
  const hb = build * (TOP + 20);
  useLayoutEffect(() => {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3();
    beams.forEach((bm, i) => {
      dir.subVectors(bm.b, bm.a); const len = dir.length(); dir.normalize(); q.setFromUnitVectors(up, dir); mid.addVectors(bm.a, bm.b).multiplyScalar(0.5);
      let k = sat((hb - bm.h) / 8);
      if (fly < 1) { // each part arrives at its own moment, roughly from the bottom to the top
        const at = (bm.h / 300) * 0.75 + rnd(i) * 0.2, u = sm((fly - at) / 0.12);
        const far = new THREE.Vector3(Math.cos(rnd(i, 2) * 6.283) * 260, bm.h + 80 + rnd(i, 3) * 160, Math.sin(rnd(i, 2) * 6.283) * 260);
        mid.lerpVectors(far, mid, u); k = Math.min(k, u > 0 ? 1 : 0);
        q.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i, 4) * 6, rnd(i, 5) * 6, 0)), 1 - u);
      }
      s.set(bm.r * 2 * k, len * k + 0.001, bm.r * 2 * k); m4.compose(mid, q, s); mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [beams, mesh, hb, fly]);
  floorMats.forEach((m, i) => { m.emissiveIntensity = glow[i] * 0.9; });
  const vis = (h: number) => sat((hb - h) / 10) * (fly < 1 ? sm((fly - (h / 300) * 0.75 - 0.15) / 0.1) : 1);
  const f1 = W(FLOORS[0]) + 2.5, f1i = W(FLOORS[0]) - 21, f2 = W(FLOORS[1]) + 1.5, f3 = W(FLOORS[2]) + 1.2;
  return (
    <group scale={scale}>
      <primitive object={mesh} />
      {arches.map((g, i) => <mesh key={i} geometry={g} material={mat} scale={vis(20)} />)}
      {/* first floor: a ring with its frieze */}
      {[0, 1, 2, 3].map((i) => <mesh key={i} material={floorMats[0]} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, FLOORS[0], 0]} scale={vis(FLOORS[0])}>
        <mesh position={[0, 0, (f1 + f1i) / 2]} material={floorMats[0]}><boxGeometry args={[f1 * 2, 6, f1 - f1i]} /></mesh></mesh>)}
      <mesh position={[0, FLOORS[1], 0]} material={floorMats[1]} scale={vis(FLOORS[1])}><boxGeometry args={[f2 * 2, 4, f2 * 2]} /></mesh>
      <mesh position={[0, FLOORS[2], 0]} material={floorMats[2]} scale={vis(FLOORS[2])}><boxGeometry args={[f3 * 2, 4, f3 * 2]} /></mesh>
      <mesh position={[0, 296, 0]} material={mat} scale={vis(292)}><cylinderGeometry args={[2.2, 4.2, 10, 8]} /></mesh>
      <mesh position={[0, 302, 0]} material={mat} scale={vis(300)}><sphereGeometry args={[2.6, 12, 8]} /></mesh>
      <mesh position={[0, 317, 0]} material={mat} scale={vis(305)}><cylinderGeometry args={[0.45, 0.9, 28, 6]} /></mesh>
    </group>
  );
};

/** ground, lights, and a soft horizon for the tower scenes */
export const Stage3D: React.FC<{ ground?: string }> = ({ ground = "#3c4a35" }) => <>
  <hemisphereLight args={["#dfe9ff", "#4a3c2c", 1.1]} />
  <directionalLight position={[3, 5, 4]} intensity={2.4} color="#fff1d6" />
  <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#b7c8ff" />
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}><circleGeometry args={[9, 64]} /><meshStandardMaterial color={ground} roughness={1} /></mesh>
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}><ringGeometry args={[0.9, 1.0, 64]} /><meshStandardMaterial color="#d8c9a8" roughness={1} /></mesh>
</>;

/* ---------- a low-poly 3D worker of 1888, hammering rivets ---------- */
const skin = "#e2b48c";
export const Worker: React.FC<{ x: number; z?: number; face?: number; swing: number; cap?: string; shirt?: string; tool?: "hammer" | "tongs" }> = ({ x, z = 0, face = 0, swing, cap = "#2b2b2b", shirt = "#3f5f8a", tool = "hammer" }) => {
  const arm = -1.2 - swing * 1.15; // swing 1 = hammer raised, 0 = striking the beam
  return (
    <group position={[x, 0, z]} rotation={[0, face, 0]}>
      {[-0.09, 0.09].map((lx) => <mesh key={lx} position={[lx, 0.32, 0]}><cylinderGeometry args={[0.065, 0.07, 0.64, 10]} /><meshStandardMaterial color="#3a3229" /></mesh>)}
      <mesh position={[0, 0.83, 0]}><capsuleGeometry args={[0.17, 0.36, 6, 12]} /><meshStandardMaterial color={shirt} roughness={0.9} /></mesh>
      <mesh position={[0, 0.69, 0]}><cylinderGeometry args={[0.19, 0.19, 0.06, 14]} /><meshStandardMaterial color="#5a3b23" /></mesh>
      <mesh position={[0, 1.27, 0]}><sphereGeometry args={[0.15, 16, 12]} /><meshStandardMaterial color={skin} /></mesh>
      <mesh position={[0, 1.39, 0]}><cylinderGeometry args={[0.12, 0.14, 0.07, 16]} /><meshStandardMaterial color={cap} /></mesh>
      <mesh position={[0, 1.36, 0.06]}><boxGeometry args={[0.2, 0.015, 0.14]} /><meshStandardMaterial color={cap} /></mesh>
      {[-0.05, 0.05].map((ex) => <mesh key={ex} position={[ex, 1.29, 0.135]}><sphereGeometry args={[0.018, 8, 6]} /><meshStandardMaterial color="#1a1a1a" /></mesh>)}
      <mesh position={[0, 1.215, 0.135]}><boxGeometry args={[0.11, 0.025, 0.02]} /><meshStandardMaterial color="#4a3020" /></mesh>
      {/* left arm, holding the beam */}
      <group position={[-0.22, 1.02, 0]} rotation={[-0.9, 0, 0.2]}><mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.055, 0.05, 0.46, 8]} /><meshStandardMaterial color={shirt} /></mesh>
        <mesh position={[0, -0.47, 0]}><sphereGeometry args={[0.06, 10, 8]} /><meshStandardMaterial color={skin} /></mesh></group>
      {/* right arm with its tool */}
      <group position={[0.22, 1.02, 0]} rotation={[arm, 0, -0.15]}>
        <mesh position={[0, -0.22, 0]}><cylinderGeometry args={[0.055, 0.05, 0.46, 8]} /><meshStandardMaterial color={shirt} /></mesh>
        <mesh position={[0, -0.47, 0]}><sphereGeometry args={[0.06, 10, 8]} /><meshStandardMaterial color={skin} /></mesh>
        {tool === "hammer" ? <group position={[0, -0.5, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.02, 0.02, 0.36, 8]} /><meshStandardMaterial color="#8a6a44" /></mesh>
          <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 0.2, 10]} /><meshStandardMaterial color="#555" metalness={0.8} roughness={0.3} /></mesh></group>
          : <group position={[0, -0.5, 0.05]} rotation={[Math.PI / 2, 0, 0]}><mesh position={[0, 0.2, 0]}><boxGeometry args={[0.03, 0.42, 0.03]} /><meshStandardMaterial color="#444" metalness={0.8} /></mesh></group>}
      </group>
    </group>
  );
};

/* ---------- the robot guide (RobotExpressive by Tomás Laulhé, CC0) ---------- */
type Gltf = { scene: THREE.Group; animations: THREE.AnimationClip[] };
let ROBOT_GLTF: Gltf | null = null;
/** call once in the composition: blocks the first frame until the robot model is loaded */
export const useRobotModel = () => {
  const [h] = useState(() => (ROBOT_GLTF ? null : delayRender("robot model")));
  useEffect(() => { if (h === null) return; (new GLTFLoader().loadAsync(staticFile("eiffel/robot.glb")) as Promise<Gltf>).then((g) => { ROBOT_GLTF = g; continueRender(h); }); }, [h]);
};
export type Act = { clip: string; at: number };
/** plays the clips of `acts` (each from its start time), cross-fading 0.35 s; t in seconds */
export const Robot: React.FC<{ t: number; acts: Act[]; position?: [number, number, number]; rotY?: number; size?: number }> = ({ t, acts, position = [0, 0, 0], rotY = 0, size = 1 }) => {
  const g = ROBOT_GLTF;
  const inst = useMemo(() => {
    if (!g) return null;
    const root = cloneSkinned(g.scene) as THREE.Group, box = new THREE.Box3();
    root.updateMatrixWorld(true);   // skinned meshes report an empty box before their first skeleton update: measure the bind-pose geometry
    root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrixWorld)); } });
    let hgt = box.max.y - box.min.y; if (!isFinite(hgt) || hgt < 1e-3) { hgt = 4.6; box.min.y = 0; }
    const mixer = new THREE.AnimationMixer(root), actions: Record<string, THREE.AnimationAction> = {};
    for (const c of g.animations) { const a = mixer.clipAction(c); a.play(); a.setEffectiveWeight(0); actions[c.name] = a; }
    return { root, mixer, actions, k: 1 / hgt, y0: -box.min.y };
  }, [g]);
  if (!inst) return null;
  const sorted = [...acts].sort((a, b) => a.at - b.at);
  let cur = 0; sorted.forEach((a, i) => { if (t >= a.at) cur = i; });
  const once = new Set(["Wave", "ThumbsUp", "Yes", "No", "Jump", "Punch"]);
  Object.values(inst.actions).forEach((a) => a.setEffectiveWeight(0));
  const weightOf = (i: number) => (i === cur ? sat((t - sorted[i].at) / 0.35) : i === cur - 1 ? 1 - sat((t - sorted[cur].at) / 0.35) : 0);
  for (const i of [cur - 1, cur]) {
    if (i < 0) continue; const a = inst.actions[sorted[i].clip]; if (!a) continue;
    const d = a.getClip().duration, lt = Math.max(0, t - sorted[i].at);
    a.time = once.has(sorted[i].clip) ? Math.min(lt, d - 0.01) : lt % d; a.setEffectiveWeight(Math.max(a.getEffectiveWeight(), i === 0 && cur === 0 && t < sorted[0].at ? 1 : weightOf(i)));
  }
  inst.mixer.update(0);
  return <group position={position} rotation={[0, rotY, 0]} scale={size * inst.k}><primitive object={inst.root} position={[0, inst.y0, 0]} /></group>;
};
