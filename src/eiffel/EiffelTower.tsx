// "The Eiffel Tower" — a 3-minute explainer in English: real photographs (Wikimedia Commons), a procedural 3D tower,
// 3D workers and a 3D robot guide, an English voice-over with captions. 1920x1080, 30 fps.
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFontFaces } from "../components/FontFaces";
import { Cam } from "../terre/world3d";
import { Act, FLOORS, LW, Robot, Stage3D, Tower, useRobotModel, W as TW, Worker } from "./Tower3D";
import TM from "./timing.json";

const FPS = 30;
export const EIFFEL_FRAMES = Math.round(TM.total * FPS);
const S = (i: number) => TM.S[i], E = (i: number) => TM.E[i];
const mid = (i: number, f: number) => S(i) + (E(i) - S(i)) * f;
const sc = (i: number) => S(i) - 0.5;
const sat = (x: number) => Math.min(1, Math.max(0, x));
const eo = (x: number) => 1 - Math.pow(1 - sat(x), 3);
const sm = (x: number) => { const v = sat(x); return v * v * (3 - 2 * v); };
const k = (t: number, at: number, d = 0.45) => eo((t - at) / d);
const pp = (t: number, at: number, d = 0.4) => { const x = sat((t - at) / d); if (x <= 0) return 0; const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const fade = (t: number, a: number, b: number, d = 0.4) => k(t, a, d) * (1 - k(t, b - d, d));
const GOLD = "#ffcf5a", INK = "#14110d", CREAM = "#f3ead7";
const ph = (n: string) => staticFile(`eiffel/photos/${n}.jpg`);

/* ---------- small building blocks ---------- */
const Big: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ children, size = 120, color = "#fff", style }) => (
  <div style={{ fontFamily: "Anton", fontSize: size, lineHeight: 1.02, color, textTransform: "uppercase", letterSpacing: 1, whiteSpace: "nowrap", textShadow: "0 6px 30px rgba(0,0,0,0.55)", ...style }}>{children}</div>);
const Small: React.FC<{ children: React.ReactNode; size?: number; color?: string; style?: React.CSSProperties }> = ({ children, size = 36, color = "#fff", style }) => (
  <div style={{ fontFamily: "InterX", fontWeight: 600, fontSize: size, lineHeight: 1.3, color, textShadow: "0 3px 16px rgba(0,0,0,0.6)", ...style }}>{children}</div>);
/** fades/slides its children in at `at` */
const In: React.FC<{ t: number; at: number; dx?: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, at, dx = 0, dy = 26, style, children }) => {
  const o = k(t, at, 0.5); return o <= 0.001 ? null : <div style={{ position: "absolute", opacity: o, transform: `translate(${dx * (1 - o)}px, ${dy * (1 - o)}px)`, ...style }}>{children}</div>; };
const Counter: React.FC<{ t: number; a: number; d: number; to: number; fmt?: (n: number) => string }> = ({ t, a, d, to, fmt = (n) => Math.round(n).toLocaleString("en-US") }) =>
  <>{fmt(to * eo((t - a) / d))}</>;
/** full-bleed photograph with a slow camera move (Ken Burns) */
const Photo: React.FC<{ n: string; t: number; a: number; b: number; z?: [number, number]; x?: [number, number]; y?: [number, number]; pos?: string; dim?: number; filter?: string }> = ({ n, t, a, b, z = [1.05, 1.16], x = [0, 0], y = [0, 0], pos = "50% 50%", dim = 0.25, filter }) => {
  const p = sm((t - a) / (b - a)), s = z[0] + (z[1] - z[0]) * p, tx = x[0] + (x[1] - x[0]) * p, ty = y[0] + (y[1] - y[0]) * p;
  return <AbsoluteFill style={{ overflow: "hidden" }}>
    <Img src={ph(n)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transform: `scale(${s}) translate(${tx}%, ${ty}%)`, filter }} />
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(0,0,0,${dim * 0.8}) 0%, rgba(0,0,0,${dim * 0.3}) 40%, rgba(0,0,0,${dim + 0.25}) 100%)` }} />
  </AbsoluteFill>; };
/** a portrait photograph shown as a framed print over a blurred copy of itself */
const Print: React.FC<{ n: string; t: number; at: number; x: number; y: number; h: number; ar: number; rot?: number; cap?: string; bg?: boolean; zoom?: number; children?: React.ReactNode }> = ({ n, t, at, x, y, h, ar, rot = 0, cap, bg = true, zoom = 1, children }) => {
  const p = pp(t, at, 0.55), w = h * ar;
  return <>
    {bg && <AbsoluteFill style={{ overflow: "hidden" }}><Img src={ph(n)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(28px) brightness(0.45) saturate(0.8)", transform: "scale(1.2)" }} /></AbsoluteFill>}
    {p > 0.001 && <div style={{ position: "absolute", left: x - w / 2, top: y - h / 2, width: w, height: h, transform: `rotate(${rot}deg) scale(${0.85 + 0.15 * p})`, opacity: Math.min(1, p * 1.4),
      background: "#f4efe4", padding: 12, boxShadow: "0 30px 70px rgba(0,0,0,0.65)" }}>
      <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
        <Img src={ph(n)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }} />{children}</div>
      {cap && <div style={{ position: "absolute", left: 0, right: 0, bottom: -52, textAlign: "center", fontFamily: "InterX", fontWeight: 600, fontSize: 24, color: "rgba(255,255,255,0.85)" }}>{cap}</div>}
    </div>}
  </>; };
const Sky: React.FC<{ top: string; mid: string; low: string }> = ({ top, mid, low }) => <AbsoluteFill style={{ background: `linear-gradient(180deg, ${top} 0%, ${mid} 62%, ${low} 100%)` }} />;
const Tag: React.FC<{ text: string; color?: string; style?: React.CSSProperties }> = ({ text, color = GOLD, style }) => (
  <div style={{ display: "inline-block", fontFamily: "InterX", fontWeight: 800, fontSize: 26, letterSpacing: 5, color: INK, background: color, padding: "8px 18px", borderRadius: 8, ...style }}>{text}</div>);

/* ---------- 3D helpers ---------- */
type CamK = { pos: [number, number, number]; look: [number, number, number]; fov: number };
const orbit = (ang: number, r: number, h: number, ly: number, fov = 38): CamK => ({ pos: [Math.sin(ang) * r, h, Math.cos(ang) * r], look: [0, ly, 0], fov });
/** screen position (px) of a 3D point for a given camera, to place 2D labels on the 3D tower */
const project = (p: [number, number, number], c: CamK, w = 1920, h = 1080): [number, number] => {
  const cam = new THREE.PerspectiveCamera(c.fov, w / h, 0.01, 100); cam.position.set(...c.pos); cam.lookAt(...c.look); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  const v = new THREE.Vector3(...p).project(cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h];
};
const TowerView: React.FC<{ c: CamK; build?: number; fly?: number; glow?: number[]; ground?: string }> = ({ c, build, fly, glow, ground }) => (
  <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, alpha: true }} style={{ position: "absolute", inset: 0 }}>
    <Cam pos={c.pos} look={c.look} fov={c.fov} />
    <Stage3D ground={ground} />
    <Tower build={build} fly={fly} glow={glow} />
  </ThreeCanvas>);

/* ======================= SCENES ======================= */
type Sc = { a: number; tag: string; r: (t: number, a: number, b: number) => React.ReactNode };

/* A · a tower of iron rises (3D) */
const Rise = (t: number, a: number, b: number) => { const c = orbit(0.55 + t * 0.045, 6.6 - t * 0.1, 0.35 + t * 0.07, 1.05 + t * 0.05, 44);
  return <>
    <Sky top="#1d2b52" mid="#e79a62" low="#f6d3a0" />
    <TowerView c={c} build={sm((t - 0.5) / 7.4)} ground="#2f3a2c" />
    <In t={t} at={S(0) - 0.1} style={{ left: 110, top: 120 }}><Big size={150}>Paris, 1889</Big></In>
    <In t={t} at={mid(0, 0.35)} style={{ left: 116, top: 290 }}><Small size={40} color={CREAM}>A tower of iron rises…</Small></In>
  </>; };

/* B · today: one of the most famous monuments */
const Today = (t: number, a: number, b: number) => <>
  <Photo n="spring" t={t} a={a} b={b} z={[1.18, 1.04]} pos="60% 40%" dim={0.35} />
  <In t={t} at={mid(1, 0.55)} style={{ left: 110, top: 300 }}><Tag text="LA TOUR EIFFEL · PARIS" /></In>
  <In t={t} at={mid(1, 0.6)} style={{ left: 104, top: 360 }}><Big size={170} style={{ whiteSpace: "normal" }}>The Eiffel<br />Tower</Big></In>
</>;

/* C · 1884, the first sketch */
const Sketch = (t: number, a: number) => <>
  <AbsoluteFill style={{ background: "radial-gradient(circle at 30% 40%, #3a2f22, #15110c 70%)" }} />
  <Print n="koechlin" t={t} at={a + 0.1} x={560} y={520} h={860} ar={750 / 1086} rot={-2.5} bg={false} cap="The first sketch, June 1884" />
  <In t={t} at={S(2) + 0.2} style={{ left: 1000, top: 170 }}><Big size={190} color={GOLD}>1884</Big></In>
  <In t={t} at={mid(2, 0.2)} style={{ left: 1006, top: 380 }}><Big size={64}>The first sketch</Big></In>
  <In t={t} at={mid(2, 0.62)} style={{ left: 1006, top: 500 }}><Small size={44}>Maurice Koechlin</Small><Small size={44}>Émile Nouguier</Small>
    <Small size={30} color="rgba(255,255,255,0.7)" style={{ marginTop: 10 }}>engineers at Gustave Eiffel’s company</Small></In>
</>;

/* D · the 1889 World's Fair, 100 years after 1789 */
const Fair89 = (t: number, a: number) => { const p = k(t, mid(3, 0.45), 1.4);
  return <>
    <Print n="exponight" t={t} at={a + 0.1} x={500} y={540} h={880} ar={1059 / 1497} rot={1.5} cap="The 1889 World’s Fair (print)" />
    <In t={t} at={S(3) + 0.3} style={{ left: 1010, top: 210 }}><Tag text="EXPOSITION UNIVERSELLE" /></In>
    <In t={t} at={mid(3, 0.08)} style={{ left: 1004, top: 270 }}><Big size={110}>World’s Fair</Big></In>
    <div style={{ position: "absolute", left: 1040, top: 560, width: 720 }}>
      <div style={{ position: "absolute", left: 0, top: 40, height: 8, width: 720 * p, background: GOLD, borderRadius: 4 }} />
      {[["1789", "French Revolution", 0, mid(3, 0.42)], ["1889", "World’s Fair", 720, mid(3, 0.45) + 1.2]].map(([y, l, x, at]) =>
        <div key={y as string} style={{ position: "absolute", left: (x as number) - 22, top: 22, opacity: k(t, at as number, 0.4) }}>
          <div style={{ width: 44, height: 44, borderRadius: 22, background: GOLD, boxShadow: "0 0 0 8px rgba(255,207,90,0.25)" }} />
          <div style={{ position: "absolute", top: 70, left: -110, width: 264, textAlign: "center" }}><Big size={64}>{y}</Big><Small size={28}>{l}</Small></div></div>)}
      <div style={{ position: "absolute", left: 250, top: -70, opacity: k(t, mid(3, 0.55), 0.5) }}><Big size={58} color={GOLD}>100 years</Big></div>
    </div>
  </>; };

/* E · Eiffel buys the rights; Sauvestre's arches */
const Rights = (t: number, a: number) => { const arch = k(t, mid(4, 0.62), 1.1);
  return <>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, #2b2a33, #0e0d12 75%)" }} />
    <Print n="eiffel" t={t} at={a + 0.1} x={420} y={500} h={760} ar={1350 / 2000} rot={-1.5} bg={false} cap="Gustave Eiffel (1832–1923), by Nadar, 1888" />
    <div style={{ position: "absolute", left: 830, top: 300, width: 960, height: 666, opacity: k(t, mid(4, 0.45), 0.5), boxShadow: "0 30px 70px rgba(0,0,0,0.6)", background: "#f4efe4", padding: 10 }}>
      <div style={{ position: "relative", width: 940, height: 646, overflow: "hidden" }}>
        <Img src={ph("hero")} style={{ position: "absolute", left: 0, top: -1250 * (940 / 1081), width: 940 }} />
        <svg width={940} height={646} viewBox="0 0 940 646" style={{ position: "absolute", inset: 0 }}>
          <path d="M296 330 C296 233, 373 153, 470 153 C567 153, 644 233, 644 330" fill="none" stroke={GOLD} strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - arch} style={{ filter: `drop-shadow(0 0 12px ${GOLD})` }} /></svg>
      </div></div>
    <In t={t} at={S(4) + 0.2} style={{ left: 836, top: 110 }}><Big size={72}>Eiffel buys the rights</Big></In>
    <In t={t} at={mid(4, 0.6)} style={{ left: 840, top: 205 }}><Small size={34} color={GOLD}>The arches: architect Stephen Sauvestre</Small></In>
  </>; };

/* F · January 1887: work begins */
const Begin = (t: number, a: number, b: number) => <>
  <Photo n="caissons" t={t} a={a} b={b} z={[1.04, 1.18]} x={[0, -3]} pos="50% 60%" dim={0.35} filter="sepia(0.25)" />
  <In t={t} at={S(5)} style={{ left: 110, top: 600 }}><Tag text="CONSTRUCTION" /></In>
  <In t={t} at={S(5) + 0.15} style={{ left: 104, top: 660 }}><Big size={150}>January 1887</Big></In>
  <In t={t} at={S(5) + 0.6} style={{ right: 60, bottom: 150 }}><Small size={24} color="rgba(255,255,255,0.75)">Foundations, April 1887 · photo L.-É. Durandelle</Small></In>
</>;

/* G · 18,038 iron parts assembled like a kit (3D) */
const Parts = (t: number, a: number) => { const c = orbit(2.3 + (t - a) * 0.06, 6.6, 1.45, 1.55, 40);
  return <>
    <Sky top="#7fa6d6" mid="#cfe0f0" low="#eef2ef" />
    <TowerView c={c} fly={sm((t - a - 0.3) / 8.6)} ground="#5c6b4d" />
    <div style={{ position: "absolute", left: 100, top: 150 }}>
      <In t={t} at={S(6) + 0.3} style={{ left: 0, top: 0 }}><Big size={150} color="#1c1a16" style={{ textShadow: "none" }}><Counter t={t} a={S(6) + 0.3} d={4.5} to={18038} /></Big></In>
      <In t={t} at={S(6) + 0.6} style={{ left: 4, top: 160 }}><Big size={56} color="#1c1a16" style={{ textShadow: "none" }}>iron parts</Big></In>
      <In t={t} at={mid(6, 0.45)} style={{ left: 6, top: 250, width: 560 }}><Small size={30} color="#2a2620" style={{ textShadow: "none" }}>each one drawn and prepared in Eiffel’s workshops, then assembled on site</Small></In>
    </div>
  </>; };

/* H · up to 300 workers, 2.5 million rivets (3D workers) */
const HIT = 0.62;
const cyc = (t: number, t0: number, off: number) => (t - t0 - off) / HIT;
/** number of hammer blows already struck (a blow lands at 85 % of each cycle) */
const hits = (t: number, t0: number, off: number) => { const u = cyc(t, t0, off); return u >= 0.85 ? Math.floor(u - 0.85) + 1 : 0; };
const swingOf = (t: number, t0: number, off: number) => { const u = cyc(t, t0, off); if (u < -0.3) return 0.25; const f = ((u % 1) + 1) % 1; return f < 0.72 ? sm(f / 0.72) : f < 0.85 ? 1 - sm((f - 0.72) / 0.13) : 0; };
const Sparks: React.FC<{ t: number; t0: number; off: number; x: number }> = ({ t, t0, off, x }) => {
  const n = hits(t, t0, off); if (n <= 0) return null;
  const age = t - (t0 + off + (n - 1 + 0.85) * HIT); if (age < 0 || age > 0.45) return null;
  return <>{Array.from({ length: 16 }).map((_, i) => { const r1 = Math.sin(i * 91.7 + n * 13.1) * 0.5 + 0.5, r2 = Math.sin(i * 41.3 + n * 7.7) * 0.5 + 0.5, ang = r1 * Math.PI * 2, sp = 0.8 + r2 * 1.4;
    return <mesh key={i} position={[x + Math.cos(ang) * sp * age, 1.0 + (0.8 + r2) * age * 2.2 - 4.9 * age * age, 0.05 + Math.sin(ang) * sp * age * 0.6]} scale={0.022 * (1 - age / 0.45)}>
      <sphereGeometry args={[1, 6, 6]} /><meshBasicMaterial color={r2 > 0.5 ? "#ffd27a" : "#ff8a2b"} /></mesh>; })}</>;
};
const Rivets = (t: number, a: number, b: number) => { const t0 = S(7) - 0.2, n = hits(t, t0, 0) + hits(t, t0, HIT / 2);
  return <>
    <AbsoluteFill style={{ overflow: "hidden" }}><Img src={ph("champ")} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(14px) brightness(0.8) sepia(0.35)", transform: "scale(1.15)" }} /></AbsoluteFill>
    <ThreeCanvas width={1920} height={1080} gl={{ antialias: true, alpha: true }} style={{ position: "absolute", inset: 0 }}>
      <Cam pos={[0.35 + (t - a) * 0.03, 1.5, 2.75 - (t - a) * 0.04]} look={[0, 0.95, 0]} fov={38} />
      <hemisphereLight args={["#fff3e0", "#3b2e22", 1.3]} /><directionalLight position={[2, 4, 3]} intensity={2.2} color="#fff0d8" />
      {/* the girder, with its rivets */}
      <group position={[0, 0.98, 0]}>
        <mesh><boxGeometry args={[4.6, 0.05, 0.34]} /><meshStandardMaterial color="#5e4532" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, -0.17, 0]}><boxGeometry args={[4.6, 0.3, 0.05]} /><meshStandardMaterial color="#5a412f" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, -0.33, 0]}><boxGeometry args={[4.6, 0.05, 0.34]} /><meshStandardMaterial color="#5e4532" metalness={0.5} roughness={0.5} /></mesh>
        {Array.from({ length: 14 }).map((_, i) => <mesh key={i} position={[-2.0 + i * 0.31, 0.035, 0.1]} scale={i < n ? 1 : 0}><sphereGeometry args={[0.035, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#6e5340" metalness={0.6} roughness={0.4} /></mesh>)}
        {[-0.62, 0.62].map((x, j) => <mesh key={j} position={[x, 0.04, 0.02]}><sphereGeometry args={[0.04, 10, 8]} /><meshStandardMaterial color="#ff6a1a" emissive="#ff4a00" emissiveIntensity={1.4} /></mesh>)}
      </group>
      {/* lattice behind them */}
      {[-1.9, 1.9].map((x) => <mesh key={x} position={[x, 1.2, -0.9]}><boxGeometry args={[0.12, 3.2, 0.12]} /><meshStandardMaterial color="#4c3828" /></mesh>)}
      {[-1, 1].map((s) => <mesh key={s} position={[0, 1.4, -0.9]} rotation={[0, 0, s * 0.62]}><boxGeometry args={[0.07, 4.4, 0.07]} /><meshStandardMaterial color="#4c3828" /></mesh>)}
      <Worker x={-0.62} z={-0.48} swing={swingOf(t, t0, 0)} shirt="#40618c" />
      <Worker x={0.62} z={-0.48} swing={swingOf(t, t0, HIT / 2)} shirt="#7a4b3a" cap="#3b3328" />
      <Sparks t={t} t0={t0} off={0} x={-0.62} /><Sparks t={t} t0={t0} off={HIT / 2} x={0.62} />
    </ThreeCanvas>
    <In t={t} at={S(7) + 0.1} style={{ left: 100, top: 110 }}><Small size={40}>up to <b style={{ color: GOLD }}>300</b> workers</Small></In>
    <In t={t} at={mid(7, 0.45)} style={{ left: 96, top: 170 }}><Big size={140} color={GOLD}><Counter t={t} a={mid(7, 0.45)} d={2.4} to={2500000} /></Big></In>
    <In t={t} at={mid(7, 0.5)} style={{ left: 102, top: 320 }}><Big size={56}>rivets</Big></In>
  </>; };

/* I · time-lapse of the real construction photographs */
const LAPSE: [string, string][] = [["c1887_11", "10 Nov 1887"], ["c1888_05", "10 May 1888"], ["c1888_10", "14 Oct 1888"], ["c1888_11", "14 Nov 1888"], ["c1888_12", "26 Dec 1888"]];
const Lapse = (t: number, a: number) => { const step = 0.78, i = Math.min(LAPSE.length - 1, Math.floor((t - a - 0.2) / step)), done = t > a + 0.2 + step * LAPSE.length + 0.2;
  return <>
    <AbsoluteFill style={{ background: "#d9d6cf" }} />
    {LAPSE.map(([n], j) => <div key={n} style={{ position: "absolute", left: 300, top: 40, width: 1000 * (1289 / 2000) * 1.0, height: 1000, opacity: j === 0 ? 1 : k(t, a + 0.2 + j * step, 0.25), background: "#f4efe4", padding: 10, boxShadow: "0 20px 50px rgba(0,0,0,0.35)" }}>
      <Img src={ph(n)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></div>)}
    <div style={{ position: "absolute", left: 1046, top: 150 }}><Tag text={done ? "31 MARCH 1889 · FINISHED" : LAPSE[Math.max(0, i)][1].toUpperCase()} color={done ? GOLD : INK} style={{ color: done ? INK : "#fff", fontSize: 32 }} /></div>
    <div style={{ position: "absolute", left: 1040, top: 260, color: INK }}>
      {[["2", "years", 0.12], ["2", "months", 0.32], ["5", "days", 0.55]].map(([n, l, f]) => <div key={l as string} style={{ display: "flex", alignItems: "baseline", gap: 24, opacity: k(t, mid(8, f as number), 0.4), height: 170 }}>
        <Big size={170} color={INK} style={{ textShadow: "none" }}>{n}</Big><Big size={80} color="#6a5a40" style={{ textShadow: "none" }}>{l}</Big></div>)}
    </div>
    <div style={{ position: "absolute", right: 60, bottom: 140, fontFamily: "InterX", fontWeight: 600, fontSize: 22, color: "#555" }}>Photos: Théophile Féau, 1887–1888</div>
  </>; };

/* J · the 1887 protest */
const Protest = (t: number, a: number) => { const z = 1 + (t - a) * 0.012, st = pp(t, mid(9, 0.66), 0.35);
  return <>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #f3e9d3, #cdbf9e 85%)", transform: `scale(${z})` }}>
      <div style={{ position: "absolute", left: 220, right: 220, top: 70, textAlign: "center", fontFamily: "Cinzel", fontWeight: 900, fontSize: 120, color: "#1d1a14", letterSpacing: 6 }}>LE TEMPS</div>
      <div style={{ position: "absolute", left: 220, right: 220, top: 222, height: 4, background: "#1d1a14" }} />
      <div style={{ position: "absolute", left: 220, right: 220, top: 234, textAlign: "center", fontFamily: "Cormorant Garamond", fontStyle: "italic", fontSize: 30, color: "#3a3326" }}>Lundi 14 février 1887</div>
      <div style={{ position: "absolute", left: 220, right: 220, top: 280, height: 2, background: "#1d1a14" }} />
      <div style={{ position: "absolute", left: 220, right: 220, top: 320, textAlign: "center", fontFamily: "Cinzel", fontWeight: 700, fontSize: 52, color: "#1d1a14", opacity: k(t, S(9) + 0.2, 0.4) }}>Protestation contre la tour de M. Eiffel</div>
      {[0, 1, 2].map((c) => <div key={c} style={{ position: "absolute", left: 220 + c * 500, top: 430, width: 440 }}>
        {Array.from({ length: 13 }).map((_, i) => <div key={i} style={{ height: 9, marginBottom: 22, width: `${82 + ((i * 37 + c * 11) % 18)}%`, background: "rgba(40,34,24,0.28)", borderRadius: 2 }} />)}</div>)}
      <div style={{ position: "absolute", left: 220, right: 220, top: 860, textAlign: "center", fontFamily: "Cormorant Garamond", fontStyle: "italic", fontSize: 30, color: "#3a3326", opacity: k(t, mid(9, 0.4), 0.5) }}>
        Charles Garnier · Guy de Maupassant · Charles Gounod · Alexandre Dumas fils…</div>
    </AbsoluteFill>
    {st > 0 && <div style={{ position: "absolute", left: 960, top: 560, transform: `translate(-50%, -50%) rotate(-7deg) scale(${1.6 - 0.6 * st})`, opacity: Math.min(1, st * 1.5), border: "10px solid #c3261f", borderRadius: 14, padding: "14px 40px", textAlign: "center", background: "rgba(243,233,211,0.7)" }}>
      <div style={{ fontFamily: "Anton", fontSize: 110, color: "#c3261f", lineHeight: 1 }}>“USELESS AND MONSTROUS”</div>
      <div style={{ fontFamily: "Cormorant Garamond", fontStyle: "italic", fontSize: 40, color: "#c3261f" }}>« inutile et monstrueuse »</div></div>}
  </>; };

/* K · 1889: the public loves it */
const Opening = (t: number, a: number, b: number) => <>
  <Photo n="underexpo" t={t} a={a} b={b} z={[1.03, 1.15]} y={[1, -2]} pos="50% 40%" dim={0.35} filter="sepia(0.2)" />
  <In t={t} at={S(10) + 0.1} style={{ left: 100, top: 140 }}><Tag text="MAY 1889 · THE WORLD’S FAIR OPENS" /></In>
  <In t={t} at={mid(10, 0.6)} style={{ left: 94, top: 200 }}><Big size={150} color={GOLD}><Counter t={t} a={mid(10, 0.6)} d={2.2} to={1953122} /></Big></In>
  <In t={t} at={mid(10, 0.65)} style={{ left: 100, top: 360 }}><Big size={56}>visitors in its first year</Big></In>
  <In t={t} at={S(10) + 0.4} style={{ right: 60, bottom: 150 }}><Small size={22} color="rgba(255,255,255,0.75)">Under the tower, Paris 1889</Small></In>
</>;

/* L · the tallest structure in the world for 41 years */
const silhouette = (x: number, base: number, k_: number) => { // Eiffel profile from the 3D model, k_ px per metre
  const L: string[] = [], R: string[] = [], Y = (h: number) => base - h * k_;
  for (let h = 0; h <= 292; h += 4) { const w = TW(h) * k_; L.push(`${x - w},${Y(h)}`); R.unshift(`${x + w},${Y(h)}`); }
  let d = `M${L.join(" L")} L${x - 1.2 * k_},${Y(300)} L${x},${Y(330)} L${x + 1.2 * k_},${Y(300)} L${R.join(" L")} Z`;
  const X0 = (TW(9) - LW(9)) * k_, arch: string[] = [];                  // the great arch between the pillars
  for (let i = 0; i <= 24; i++) { const th = Math.PI * (1 - i / 24); arch.push(`${x + X0 * Math.cos(th)},${Y(9 + 41 * Math.sin(th))}`); }
  d += ` M${x - X0},${base} L${arch.join(" L")} L${x + X0},${base} Z`;
  const Lh: string[] = [], Rh: string[] = [];                               // gap between the pillars above the first floor
  for (let h = 62; h <= 110; h += 4) { const w = Math.max(0.4, TW(h) - LW(h)) * k_; Lh.push(`${x - w},${Y(h)}`); Rh.unshift(`${x + w},${Y(h)}`); }
  d += ` M${Lh.join(" L")} L${Rh.join(" L")} Z`;
  for (const [h, th, ex] of [[57.6, 6, 3], [115.7, 4, 2], [276, 4, 1.5]]) { const w = (TW(h) + ex) * k_; d += ` M${x - w},${Y(h - th / 2)} H${x + w} V${Y(h + th / 2)} H${x - w} Z`; }
  return d;
};
const Tallest = (t: number) => { const K = 2.35, base = 930, g = (at: number) => eo((t - at) / 1.0);
  const items: [string, number, string, number, number][] = [["Washington Monument", 169, "1884 · previous record", 330, mid(11, 0.05)], ["Eiffel Tower", 300, "1889", 860, mid(11, 0.12)], ["Chrysler Building", 319, "1930", 1480, mid(11, 0.78)]];
  return <>
    <Sky top="#13223f" mid="#2e4a78" low="#6d86ad" />
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <line x1={0} x2={1920} y1={base} y2={base} stroke="#d8d1c0" strokeWidth={3} />
      {[100, 200, 300].map((m) => <g key={m}><line x1={120} x2={1800} y1={base - m * K} y2={base - m * K} stroke="rgba(255,255,255,0.15)" strokeDasharray="10 12" /><text x={110} y={base - m * K + 8} fill="rgba(255,255,255,0.6)" fontFamily="InterX" fontSize={24} textAnchor="end">{m} m</text></g>)}
      <g style={{ transform: `scaleY(${g(items[0][4])})`, transformOrigin: `0px ${base}px` }}><path d={`M${items[0][3] - 22},${base} L${items[0][3] - 14},${base - 155 * K} L${items[0][3]},${base - 169 * K} L${items[0][3] + 14},${base - 155 * K} L${items[0][3] + 22},${base} Z`} fill="#b9b2a2" /></g>
      <g style={{ transform: `scaleY(${g(items[1][4])})`, transformOrigin: `0px ${base}px` }}><path d={silhouette(items[1][3], base, K)} fill={GOLD} fillRule="evenodd" /></g>
      <g style={{ transform: `scaleY(${g(items[2][4])})`, transformOrigin: `0px ${base}px` }}>
        <path d={`M${1480 - 60},${base} L${1480 - 60},${base - 220 * K} L${1480 - 42},${base - 220 * K} L${1480 - 42},${base - 250 * K} L${1480 - 26},${base - 250 * K} Q1480,${base - 300 * K} ${1480 + 26},${base - 250 * K} L${1480 + 42},${base - 250 * K} L${1480 + 42},${base - 220 * K} L${1480 + 60},${base - 220 * K} L${1480 + 60},${base} Z M1477,${base - 290 * K} L1480,${base - 319 * K} L1483,${base - 290 * K} Z`} fill="#c9d3e6" /></g>
    </svg>
    {items.map(([n, h, y, x, at]) => <div key={n} style={{ position: "absolute", left: x - 230, width: 460, top: base - h * K - 130, textAlign: "center", opacity: k(t, at + 0.8, 0.4) }}>
      <Big size={n === "Eiffel Tower" ? 72 : 52} color={n === "Eiffel Tower" ? GOLD : "#fff"}>{h} m</Big><Small size={26}>{n}</Small><Small size={22} color="rgba(255,255,255,0.7)">{y}</Small></div>)}
    <div style={{ position: "absolute", left: 1040, top: 470, width: 380, opacity: k(t, mid(11, 0.55), 0.5) }}>
      <Big size={54} color={GOLD}>record:</Big><Big size={86} color={GOLD}>41 years</Big>
      <div style={{ height: 6, width: 380 * eo((t - mid(11, 0.55)) / 1.4), background: GOLD, borderRadius: 3, marginTop: 14 }} />
      <Small size={26} style={{ marginTop: 8 }}>1889 → 1930</Small>
    </div>
  </>; };

/* M · Eiffel's apartment and Thomas Edison */
const Edison = (t: number, a: number) => <>
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #2d2a26, #0f0e0c 75%)" }} />
  <Print n="eiffel" t={t} at={a + 0.1} x={560} y={520} h={640} ar={1350 / 2000} rot={-2} bg={false} cap="Gustave Eiffel" />
  <Print n="edison" t={t} at={mid(12, 0.72)} x={1360} y={520} h={640} ar={1563 / 2000} rot={2} bg={false} cap="Thomas Edison" />
  <In t={t} at={mid(12, 0.25)} style={{ left: 0, right: 0, top: 70, textAlign: "center" }}><Tag text="AT THE TOP OF THE TOWER" /></In>
  <In t={t} at={mid(12, 0.3)} style={{ left: 0, right: 0, top: 120, textAlign: "center" }}><Big size={64}>Eiffel’s private apartment</Big></In>
  <In t={t} at={mid(12, 0.85)} style={{ left: 880, top: 470 }}><Big size={90} color={GOLD}>+</Big></In>
</>;

/* N · only twenty years */
const Twenty = (t: number, a: number, b: number) => { const p = eo((t - S(13) - 0.3) / 2.2);
  return <>
    <Photo n="hero" t={t} a={a} b={b} z={[1.05, 1.1]} pos="50% 30%" dim={0.55} filter="blur(6px) grayscale(0.4)" />
    <In t={t} at={S(13)} style={{ left: 0, right: 0, top: 250, textAlign: "center" }}><Big size={230} color={GOLD}>20 years</Big></In>
    <div style={{ position: "absolute", left: 460, top: 640, width: 1000, opacity: k(t, S(13) + 0.3, 0.4) }}>
      <div style={{ height: 14, background: "rgba(255,255,255,0.25)", borderRadius: 7 }}><div style={{ height: 14, width: `${p * 100}%`, background: GOLD, borderRadius: 7 }} /></div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 14 }}><Big size={60}>1889</Big><Big size={60} color={p > 0.98 ? "#ff6b5b" : "#fff"}>1909 ?</Big></div>
    </div>
  </>; };

/* O · a scientific laboratory (3D) */
const Icon: React.FC<{ kind: "weather" | "wind" | "radio"; t: number; at: number; x: number; y: number; label: string }> = ({ kind, t, at, x, y, label }) => { const s = pp(t, at, 0.45);
  if (s <= 0) return null;
  return <div style={{ position: "absolute", left: x - 110, top: y - 110, width: 220, textAlign: "center", transform: `scale(${s})` }}>
    <svg width={220} height={150} viewBox="-110 -75 220 150">
      <circle r={70} fill="rgba(10,16,30,0.72)" stroke={GOLD} strokeWidth={4} />
      {kind === "weather" && <><path d="M-38 18 a22 22 0 0 1 8 -40 a30 30 0 0 1 56 6 a20 20 0 0 1 6 34 Z" fill="#fff" /><rect x={24} y={-6} width={10} height={44} rx={5} fill={GOLD} /></>}
      {kind === "wind" && [0, 1, 2].map((i) => <path key={i} d={`M-46 ${-22 + i * 22} H${20 + i * 6} a12 12 0 1 0 -12 -12`} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" strokeDasharray="120" strokeDashoffset={(((t * 90 + i * 40) % 240) - 120)} />)}
      {kind === "radio" && <><path d="M0 30 L-12 50 M0 30 L12 50 M0 -10 V30" stroke="#fff" strokeWidth={6} strokeLinecap="round" />
        {[18, 32, 46].map((r, i) => <path key={r} d={`M${-r} ${-10 - r * 0.2} A${r} ${r} 0 0 1 ${r} ${-10 - r * 0.2}`} fill="none" stroke={GOLD} strokeWidth={5} opacity={((t * 2 - i * 0.33) % 1 + 1) % 1} />)}</>}
    </svg><Big size={40}>{label}</Big></div>; };
const Lab = (t: number, a: number) => { const c = orbit(-0.3 + (t - a) * 0.05, 5.8, 0.9, 2.15, 40), top = project([0, 2.9, 0], c);
  return <>
    <Sky top="#4f7fbf" mid="#a9c6e6" low="#e8eee9" />
    <TowerView c={c} ground="#55654a" />
    <In t={t} at={S(14) + 0.1} style={{ left: 100, top: 130 }}><Big size={96}>A giant laboratory</Big></In>
    <Icon kind="weather" t={t} at={mid(14, 0.62)} x={top[0] - 380} y={top[1] + 60} label="weather" />
    <Icon kind="wind" t={t} at={mid(14, 0.74)} x={top[0] + 380} y={top[1] + 20} label="wind" />
    <Icon kind="radio" t={t} at={mid(14, 0.86)} x={top[0] + 300} y={top[1] + 360} label="radio" />
  </>; };

/* P · 1898: first radio signal to the Panthéon */
const Ducretet = (t: number) => { const ex = [560, 610], pa = [1420, 700], go = mid(15, 0.35);
  return <>
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 50%, #18294a, #0a1222 80%)" }} />
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: 13 }).map((_, i) => <line key={`h${i}`} x1={0} x2={1920} y1={i * 90} y2={i * 90} stroke="rgba(255,255,255,0.05)" />)}
      {Array.from({ length: 22 }).map((_, i) => <line key={`v${i}`} y1={0} y2={1080} x1={i * 90} x2={i * 90} stroke="rgba(255,255,255,0.05)" />)}
      <path d="M-20 300 C300 330, 420 520, 600 520 S 900 420, 1080 470 S 1400 600, 1520 560 S 1800 380, 1960 400" fill="none" stroke="#3d6ea8" strokeWidth={34} strokeLinecap="round" opacity={0.85} />
      <text x={1180} y={440} fill="#7fa6d6" fontFamily="InterX" fontSize={26} fontStyle="italic">la Seine</text>
      {[0, 1, 2, 3, 4].map((i) => { const age = t - go - i * 0.45, r = age * 520; return age > 0 && r < 1000 ? <circle key={i} cx={ex[0]} cy={ex[1]} r={r} fill="none" stroke={GOLD} strokeWidth={5} opacity={Math.max(0, 1 - r / 1000)} /> : null; })}
      <line x1={ex[0]} y1={ex[1]} x2={ex[0] + (pa[0] - ex[0]) * eo((t - go) / 1.6)} y2={ex[1] + (pa[1] - ex[1]) * eo((t - go) / 1.6)} stroke="#fff" strokeWidth={4} strokeDasharray="14 12" />
      <circle cx={ex[0]} cy={ex[1]} r={18} fill={GOLD} /><circle cx={pa[0]} cy={pa[1]} r={18} fill="#fff" opacity={k(t, go + 1.4, 0.3)} />
    </svg>
    <div style={{ position: "absolute", left: ex[0] - 200, top: ex[1] + 34, width: 400, textAlign: "center" }}><Big size={44} color={GOLD}>Eiffel Tower</Big></div>
    <div style={{ position: "absolute", left: pa[0] - 200, top: pa[1] + 34, width: 400, textAlign: "center", opacity: k(t, go + 1.4, 0.4) }}><Big size={44}>Panthéon</Big></div>
    <In t={t} at={go + 1.0} style={{ left: 880, top: 690 }}><Big size={64} color="#fff">≈ 4 km</Big></In>
    <In t={t} at={S(15)} style={{ left: 100, top: 110 }}><Tag text="5 NOVEMBER 1898" /></In>
    <In t={t} at={S(15) + 0.2} style={{ left: 96, top: 170 }}><Big size={84}>Eugène Ducretet’s radio signal</Big></In>
    <div style={{ position: "absolute", right: 60, bottom: 150, fontFamily: "InterX", fontSize: 22, color: "rgba(255,255,255,0.5)" }}>schematic map</div>
  </>; };

/* Q · the radio antenna that saved the tower */
const Antenna = (t: number, a: number) => <>
  <AbsoluteFill style={{ background: "radial-gradient(circle at 40% 40%, #2a2d33, #0d0e11 75%)" }} />
  <Print n="antenna" t={t} at={a + 0.1} x={600} y={520} h={820} ar={1280 / 1301} rot={-1.2} bg={false} cap="The tower’s military radio station, 1914" />
  <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
    {[0, 1, 2, 3].map((i) => { const age = ((t - a - 0.6 - i * 0.5) % 2 + 2) % 2, r = age * 240; return t > a + 0.6 ? <circle key={i} cx={470} cy={175} r={r} fill="none" stroke={GOLD} strokeWidth={5} opacity={Math.max(0, 1 - age / 2)} /> : null; })}
  </svg>
  <In t={t} at={S(16) + 0.2} style={{ left: 1140, top: 300, width: 680 }}><Tag text="RADIO" /></In>
  <In t={t} at={S(16) + 0.35} style={{ left: 1134, top: 360, width: 700 }}><Big size={86} style={{ whiteSpace: "normal" }}>Too useful to tear down</Big></In>
  <In t={t} at={mid(16, 0.7)} style={{ left: 1140, top: 580, width: 640 }}><Small size={34} color={GOLD}>The army used its giant antenna for radio communications.</Small></In>
</>;

/* R · the tower in numbers (3D) */
const Anatomy = (t: number, a: number) => { const c = orbit(0.35 + (t - a) * 0.035, 7.3, 1.75, 1.68, 38);
  const g = [fade(t, mid(18, 0.18), S(19) + 0.2, 0.3) * 1, fade(t, mid(18, 0.45), E(19) + 0.2, 0.3), fade(t, mid(18, 0.78), S(19) + 0.2, 0.3)];
  const ground = project([0, 0, 0], c), top = project([0, 3.3, 0], c), fl = FLOORS.map((h) => project([0, h / 100, 0], c));
  const lab = ["1st floor · 57 m", "2nd floor · 115 m", "top · 276 m"];
  return <>
    <Sky top="#5d8ccc" mid="#b8d0ea" low="#edf1ec" />
    <TowerView c={c} glow={g} ground="#56664b" />
    {/* height ruler */}
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
      <g opacity={fade(t, S(17), S(18) + 0.4)}><line x1={ground[0] - 420} x2={ground[0] - 420} y1={ground[1]} y2={ground[1] - (ground[1] - top[1]) * eo((t - S(17)) / 1.4)} stroke={GOLD} strokeWidth={6} />
        <line x1={ground[0] - 440} x2={ground[0] - 400} y1={ground[1]} y2={ground[1]} stroke={GOLD} strokeWidth={6} /><line x1={ground[0] - 440} x2={ground[0] - 400} y1={top[1]} y2={top[1]} stroke={GOLD} strokeWidth={6} /></g>
      {fl.map(([x, y], i) => <g key={i} opacity={g[i]}><line x1={x + 80} x2={x + 330} y1={y} y2={y} stroke={GOLD} strokeWidth={4} /><circle cx={x + 80} cy={y} r={8} fill={GOLD} /></g>)}
    </svg>
    <div style={{ opacity: 1 - k(t, S(18) + 0.6, 0.4) }}><In t={t} at={S(17) + 0.4} style={{ left: ground[0] - 760, top: (ground[1] + top[1]) / 2 - 90 }}><Big size={130} color={GOLD}>330 m</Big><Small size={30}>with its antennas</Small></In></div>
    {fl.map(([x, y], i) => <div key={i} style={{ position: "absolute", left: x + 345, top: y - 34, opacity: g[i] }}><Big size={58}>{lab[i]}</Big></div>)}
    <div style={{ opacity: 1 - k(t, S(20) - 0.4, 0.4) }}><In t={t} at={S(19) + 0.1} style={{ left: 110, top: 120 }}><Big size={130} color={GOLD}><Counter t={t} a={S(19) + 0.1} d={2.4} to={1665} /></Big><Big size={54}>steps to the top</Big>
      <Small size={30} style={{ marginTop: 10, width: 560 }}>visitors can take the stairs up to the 2nd floor</Small></In></div>
    {t > S(20) - 0.4 && <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, background: `rgba(10,14,24,${0.5 * k(t, S(20) - 0.4, 0.4)})` }} />}
    <In t={t} at={S(20)} style={{ left: 0, right: 0, top: 330, textAlign: "center" }}><Big size={200} color={GOLD}><Counter t={t} a={S(20)} d={1.8} to={7300} /> t</Big><Big size={64}>of iron</Big></In>
  </>; };

/* S · 72 names */
const Names = (t: number, a: number, b: number) => <>
  <Photo n="names2" t={t} a={a} b={b} z={[1.25, 1.1]} x={[4, -4]} pos="50% 50%" dim={0.3} />
  <In t={t} at={S(21) + 0.2} style={{ left: 100, top: 640 }}><Big size={190} color={GOLD}>72 names</Big></In>
  <In t={t} at={mid(21, 0.5)} style={{ left: 106, top: 840 }}><Small size={36}>of French scientists and engineers, around the first floor</Small></In>
</>;

/* T · repainted by hand */
const Paint = (t: number, a: number) => { const brush = eo((t - mid(22, 0.5)) / 1.2);
  return <>
    <Print n="paint" t={t} at={a + 0.1} x={520} y={520} h={860} ar={1500 / 2000} rot={-1.5} cap="Repainting campaign, 2021" />
    <In t={t} at={S(22) + 0.2} style={{ left: 1000, top: 200 }}><Small size={40}>about every</Small><Big size={150} color={GOLD}>7 years</Big></In>
    <In t={t} at={mid(22, 0.5)} style={{ left: 1000, top: 520 }}><Big size={110}>60 tonnes</Big><Small size={40}>of paint, applied by hand</Small></In>
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}><path d="M1000 760 C1160 730, 1350 790, 1640 740" fill="none" stroke="#7a5a40" strokeWidth={26} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - brush} /></svg>
  </>; };

/* U · Eiffel Tower Brown */
const Brown = (t: number, a: number) => { const p = pp(t, S(23) + 0.1, 0.5), K = 2.6, base = 990;
  return <>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #f2ede4, #ddd3c2)" }} />
    <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}><defs><linearGradient id="brown" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#4a3627" /><stop offset="0.5" stopColor="#5f4635" /><stop offset="1" stopColor="#7a5d47" /></linearGradient></defs>
      <g style={{ transform: `scaleY(${eo((t - a) / 1.2)})`, transformOrigin: `0px ${base}px` }}><path d={silhouette(560, base, K)} fill="url(#brown)" fillRule="evenodd" /></g></svg>
    <div style={{ position: "absolute", left: 980, top: 300, width: 520, height: 420, borderRadius: 26, background: "linear-gradient(180deg, #7a5d47, #5f4635 50%, #4a3627)", transform: `scale(${p})`, boxShadow: "0 30px 60px rgba(0,0,0,0.3)" }} />
    <div style={{ position: "absolute", left: 980, top: 740, width: 520, opacity: k(t, S(23) + 0.4, 0.4) }}><Big size={62} color="#3b2b1f" style={{ textShadow: "none" }}>“Eiffel Tower Brown”</Big></div>
  </>; };

/* V · millions of visitors each year */
const Visitors = (t: number, a: number, b: number) => <>
  <Photo n="champ" t={t} a={a} b={b} z={[1.08, 1.2]} pos="50% 55%" dim={0.35} />
  <In t={t} at={S(24) + 0.1} style={{ left: 100, top: 160 }}><Tag text="EVERY YEAR" /></In>
  <In t={t} at={S(24) + 0.3} style={{ left: 94, top: 220 }}><Big size={190} color={GOLD}>6–7 million</Big><Big size={70}>visitors</Big></In>
  <In t={t} at={S(24) + 0.6} style={{ right: 60, bottom: 150 }}><Small size={22} color="rgba(255,255,255,0.75)">The view from the top: the Champ-de-Mars</Small></In>
</>;

/* W · 330 million since 1889 */
const Since = (t: number, a: number) => <>
  <AbsoluteFill style={{ overflow: "hidden" }}><Img src={ph("under")} style={{ position: "absolute", left: -300, top: -420, width: 2520, transform: `rotate(${(t - a) * 1.2}deg) scale(1.15)` }} />
    <AbsoluteFill style={{ background: "radial-gradient(circle, rgba(0,0,0,0.2), rgba(0,0,0,0.6) 80%)" }} /></AbsoluteFill>
  <In t={t} at={S(25)} style={{ left: 0, right: 0, top: 300, textAlign: "center" }}><Small size={44}>since 1889, more than</Small>
    <Big size={200} color={GOLD}><Counter t={t} a={S(25)} d={3.0} to={330000000} /></Big><Big size={74}>visitors</Big></In>
</>;

/* X · the Iron Lady */
const Outro = (t: number, a: number) => { const end = k(t, E(27) + 0.5, 0.8);
  return <>
    <Print n="sunrise" t={t} at={a + 0.1} x={1340} y={540} h={940} ar={1280 / 1920} rot={1.5} />
    <div style={{ opacity: 1 - end }}>
      <In t={t} at={S(26) + 0.2} style={{ left: 110, top: 260 }}><Tag text="LA DAME DE FER" /></In>
      <In t={t} at={S(26) + 0.35} style={{ left: 104, top: 320 }}><Big size={150}>The Iron Lady</Big></In>
      <In t={t} at={mid(26, 0.55)} style={{ left: 110, top: 500, width: 760 }}><Small size={44}>the symbol of Paris, and of France</Small></In>
    </div>
    {end > 0 && <AbsoluteFill style={{ background: `rgba(8,8,10,${0.86 * end})`, alignItems: "center", justifyContent: "center", flexDirection: "column", opacity: end }}>
      <Big size={130} color={GOLD}>The Eiffel Tower</Big><Small size={40} style={{ marginTop: 10 }}>1889 – today</Small>
      <div style={{ marginTop: 50, width: 1500, textAlign: "center", fontFamily: "InterX", fontWeight: 600, fontSize: 19, lineHeight: 1.55, color: "rgba(255,255,255,0.7)" }}>
        Photos — Wikimedia Commons: Benh LIEU SONG (CC BY-SA 3.0) · Jorge Royan (CC BY-SA 3.0) · Tristan Nitot (CC BY-SA 2.5) · Diliff, edited by Fir0002 (CC BY 2.5) · Jebulon (CC0) ·
        Victor R. Ruiz (CC BY-SA 2.0) · Asticoco (CC BY-SA 4.0) · USMC Archives (CC BY 2.0) · Nadar, L.-É. Durandelle, Théophile Féau, M. Koechlin & É. Nouguier, Bachrach Studios, 1889 and 1914 prints (public domain).
        3D robot “RobotExpressive” by Tomás Laulhé (CC0). Voice: Piper (en_US lessac).</div>
    </AbsoluteFill>}
  </>; };

const SCENES: Sc[] = [
  { a: 0, tag: "PARIS · 1889", r: Rise }, { a: S(1) - 0.4, tag: "PARIS · 1889", r: Today },
  { a: sc(2), tag: "1884 · THE IDEA", r: Sketch }, { a: sc(3), tag: "1884 · THE IDEA", r: Fair89 }, { a: sc(4), tag: "1884 · THE IDEA", r: Rights },
  { a: sc(5), tag: "1887–1889 · CONSTRUCTION", r: Begin }, { a: sc(6), tag: "1887–1889 · CONSTRUCTION", r: Parts }, { a: sc(7), tag: "1887–1889 · CONSTRUCTION", r: Rivets }, { a: sc(8), tag: "1887–1889 · CONSTRUCTION", r: Lapse },
  { a: sc(9), tag: "1887 · THE PROTEST", r: Protest },
  { a: sc(10), tag: "1889 · THE WORLD’S FAIR", r: Opening }, { a: sc(11), tag: "1889 · THE WORLD’S FAIR", r: Tallest }, { a: sc(12), tag: "1889 · THE WORLD’S FAIR", r: Edison },
  { a: sc(13), tag: "SAVED BY SCIENCE", r: Twenty }, { a: sc(14), tag: "SAVED BY SCIENCE", r: Lab }, { a: sc(15), tag: "SAVED BY SCIENCE", r: Ducretet }, { a: sc(16), tag: "SAVED BY SCIENCE", r: Antenna },
  { a: sc(17), tag: "THE TOWER IN NUMBERS", r: Anatomy },
  { a: sc(21), tag: "DID YOU KNOW?", r: Names }, { a: sc(22), tag: "DID YOU KNOW?", r: Paint }, { a: sc(23), tag: "DID YOU KNOW?", r: Brown },
  { a: sc(24), tag: "VISITORS", r: Visitors }, { a: sc(25), tag: "VISITORS", r: Since },
  { a: sc(26), tag: "THE IRON LADY", r: Outro },
];
export const SCENE_STARTS = SCENES.map((s) => s.a);
const XF = 0.55; // cross-fade

/* ---------- the robot guide: when and how it appears ---------- */
type RobotWin = { a: number; b: number; acts: Act[]; x?: (t: number) => number; rotY?: number };
const ROBOT: RobotWin[] = [
  { a: S(1) + 0.2, b: sc(2) - 0.1, acts: [{ clip: "Wave", at: S(1) + 0.5 }, { clip: "Idle", at: S(1) + 3.2 }] },
  { a: sc(9) + 0.4, b: sc(10) - 0.1, acts: [{ clip: "Idle", at: sc(9) }, { clip: "No", at: mid(9, 0.66) }, { clip: "Idle", at: mid(9, 0.66) + 1.7 }] },
  { a: sc(10) + 0.4, b: sc(11) - 0.1, acts: [{ clip: "Dance", at: sc(10) }] },
  { a: sc(12) + 0.3, b: sc(13) - 0.1, acts: [{ clip: "Idle", at: sc(12) }, { clip: "Yes", at: mid(12, 0.8) }, { clip: "Idle", at: mid(12, 0.8) + 1.6 }] },
  { a: S(19) - 0.2, b: sc(21) - 0.1, acts: [{ clip: "Idle", at: S(19) - 1 }, { clip: "ThumbsUp", at: S(20) + 0.6 }, { clip: "Idle", at: S(20) + 2.4 }], x: () => -4.6, rotY: 0.45 },
  { a: sc(23) + 0.3, b: sc(24) - 0.1, acts: [{ clip: "Idle", at: sc(23) }, { clip: "ThumbsUp", at: S(23) + 0.8 }, { clip: "Idle", at: S(23) + 2.6 }] },
  { a: sc(24) + 0.2, b: sc(25) - 0.1, acts: [{ clip: "Walking", at: sc(24) }], x: (t) => -6.5 + (t - sc(24)) * 1.85, rotY: Math.PI / 2 },
  { a: S(27) - 0.4, b: E(27) + 0.5, acts: [{ clip: "Wave", at: S(27) - 0.1 }, { clip: "Idle", at: S(27) + 2.4 }] },
];
const RobotLayer: React.FC<{ t: number }> = ({ t }) => {
  const w = ROBOT.find((r) => t >= r.a - 0.05 && t < r.b + 0.05); if (!w) return null;
  const s = pp(t, w.a, 0.4) * (1 - k(t, w.b - 0.3, 0.3)), x = w.x ? w.x(t) : 4.7;
  return <div style={{ position: "absolute", left: 0, bottom: 0, width: 1920, height: 780, pointerEvents: "none" }}>
    <ThreeCanvas width={1920} height={780} gl={{ antialias: true, alpha: true }}>
      <Cam pos={[0, 1.15, 9.5]} look={[0, 1.15, 0]} fov={28} />
      <hemisphereLight args={["#ffffff", "#665544", 1.4]} /><directionalLight position={[2, 4, 5]} intensity={2.3} /><directionalLight position={[-3, 2, -2]} intensity={0.9} color="#b8c8ff" />
      <Robot t={t} acts={w.acts} position={[x, -0.25 - (1 - s) * 2.6, 0]} rotY={w.rotY ?? -0.45} size={2.6} />
    </ThreeCanvas></div>;
};

/* ---------- captions and chapter tag ---------- */
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const i = TM.S.findIndex((s, j) => t >= s - 0.15 && t < TM.E[j] + 0.35); if (i < 0 || t > E(27) + 0.4) return null;
  const o = fade(t, S(i) - 0.15, E(i) + 0.35, 0.2);
  return <div style={{ position: "absolute", left: 0, right: 0, bottom: 44, display: "flex", justifyContent: "center", opacity: o }}>
    <div style={{ maxWidth: 1180, textAlign: "center", fontFamily: "InterX", fontWeight: 600, fontSize: 34, lineHeight: 1.35, color: "#fff", background: "rgba(8,8,12,0.66)", padding: "12px 28px", borderRadius: 16 }}>{TM.text[i]}</div></div>;
};
const ChapterTag: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const first = SCENES.findIndex((s) => s.tag === SCENES[i].tag), u = t - SCENES[first].a, o = k(t, SCENES[first].a + 0.2, 0.4) * (t > E(27) + 0.4 ? 0 : 1);
  return <div style={{ position: "absolute", left: 50, top: 40, opacity: o, transform: `translateX(${(1 - eo(u / 0.6)) * -30}px)`, fontFamily: "InterX", fontWeight: 800, fontSize: 24, letterSpacing: 5,
    color: "#fff", background: "rgba(8,8,12,0.55)", border: "2px solid rgba(255,255,255,0.25)", padding: "9px 18px", borderRadius: 10 }}>{SCENES[i].tag}</div>;
};

export const EiffelTower: React.FC = () => {
  useFontFaces([["Anton", "fonts/anton.woff2", "400"], ["InterX", "fonts/inter-600.woff2", "600"], ["InterX", "fonts/inter-800.woff2", "800"], ["Cinzel", "fonts/cinzel-latin-700-normal.woff2", "700"],
    ["Cinzel", "fonts/cinzel-latin-900-normal.woff2", "900"], ["Cormorant Garamond", "fonts/cormorant-garamond-latin-600-italic.woff2", "600"]]);
  useRobotModel();
  const f = useCurrentFrame(), t = f / FPS;
  let i = 0; SCENES.forEach((s, j) => { if (t >= s.a) i = j; });
  const end = (j: number) => (j + 1 < SCENES.length ? SCENES[j + 1].a : TM.total);
  const showPrev = i > 0 && t < SCENES[i].a + XF;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {showPrev && <AbsoluteFill>{SCENES[i - 1].r(t, SCENES[i - 1].a, end(i - 1))}</AbsoluteFill>}
      <AbsoluteFill style={{ opacity: i === 0 ? 1 : eo((t - SCENES[i].a) / XF) }}>{SCENES[i].r(t, SCENES[i].a, end(i))}</AbsoluteFill>
      <RobotLayer t={t} />
      <ChapterTag t={t} i={i} />
      <Captions t={t} />
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(1 - t / 0.6, sat((t - (TM.total - 0.8)) / 0.8)) }} />
      <Audio src={staticFile("eiffel/mix.m4a")} />
    </AbsoluteFill>
  );
};
