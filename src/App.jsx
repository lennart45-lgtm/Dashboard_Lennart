import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { storage } from "./storage.js";
import { PLANS } from "./plans.js";
import Legacy from "./Legacy.jsx";

const C = { bg: "#000", card: "#1c1c1e", line: "#2c2c2e", text: "#fff", sub: "#8e8e93", dim: "#636366", acc: "#0a84ff", good: "#30d158", bad: "#ff453a" };
const KEY = "train_v1";
const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-").replace(/^-|-$/g, "");
const pad = (n) => String(n).padStart(2, "0");
const fmtTime = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return h ? `${h}:${pad(m)}:${pad(x)}` : `${pad(m)}:${pad(x)}`; };
const fmtMin = (s) => `${Math.round(s / 60)} min`;
const num = (v) => { const x = parseFloat(String(v).replace(",", ".")); return isNaN(x) ? 0 : x; };
const fmtN = (x) => (Math.round(x * 10) / 10).toString().replace(".", ",");
function weekStart(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); const wd = (x.getDay() + 6) % 7; x.setDate(x.getDate() - wd); return x.getTime(); }
const WEEK = 7 * 864e5;

function parseScheme(s) {
  const m = /^(\d+)\s*x\s*(.*)$/.exec(s || "");
  if (m) return { sets: parseInt(m[1], 10), target: m[2] };
  return { sets: 1, target: s || "" };
}
function buildSession(plan, planId, day) {
  const exercises = day.rows.filter((r) => r[0] !== "#").map((r) => {
    const { sets, target } = parseScheme(r[1]);
    return { id: slug(r[0]), name: r[0], target, pause: r[2] || "", rpe: r[3] || "", extra: r[4] || "",
      sets: Array.from({ length: sets }, () => ({ kg: "", reps: "", done: false })) };
  });
  return { startedAt: Date.now(), planId, dayKey: day.d, title: day.t, exercises };
}
const setVol = (s) => (s.done ? num(s.kg) * num(s.reps) : 0);
const exVol = (e) => e.sets.reduce((a, s) => a + setVol(s), 0);
const exReps = (e) => e.sets.reduce((a, s) => a + (s.done ? num(s.reps) : 0), 0);
const exSets = (e) => e.sets.filter((s) => s.done).length;
const sesVol = (s) => s.exercises.reduce((a, e) => a + exVol(e), 0);
const sesSets = (s) => s.exercises.reduce((a, e) => a + exSets(e), 0);

function Ring({ value, label, big, color, size = 92 }) {
  const r = (size - 12) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, value));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flex: 1 }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={size / 2} cy={size / 2} r={r} stroke={C.line} strokeWidth="8" fill="none" />
          <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p)} style={{ transition: "stroke-dashoffset .5s" }} />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 600 }}>{big}</div>
      </div>
      <div style={{ fontSize: 12, color: C.sub }}>{label}</div>
    </div>
  );
}

const css = `
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;background:#000;color:#fff;font-family:-apple-system,BlinkMacSystemFont,'Helvetica Neue',sans-serif}
button{font-family:inherit;color:inherit;cursor:pointer}
input,textarea{font-family:inherit}
.h1{font-size:30px;font-weight:700;letter-spacing:-.5px;margin:0}
.cap{font-size:12px;color:#8e8e93;text-transform:uppercase;letter-spacing:.06em;font-weight:600}
.card{background:#1c1c1e;border-radius:16px;padding:16px}
.btn{border:0;border-radius:12px;padding:14px 18px;font-size:16px;font-weight:600;background:#0a84ff;color:#fff;width:100%}
.btn.sec{background:#2c2c2e}
.btn.ghost{background:none;color:#0a84ff;padding:8px}
.row{display:flex;align-items:center}
.inp{width:100%;background:#2c2c2e;border:0;border-radius:8px;color:#fff;font-size:17px;text-align:center;padding:9px 4px;outline:none}
.inp:focus{outline:1px solid #0a84ff}
.inp.done{background:rgba(48,209,88,.16)}
.tabbar{position:fixed;left:0;right:0;bottom:0;background:rgba(18,18,18,.92);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border-top:.5px solid #2c2c2e;display:flex;padding-bottom:env(safe-area-inset-bottom)}
.tab{flex:1;background:none;border:0;padding:10px 0 8px;font-size:11px;color:#636366;display:flex;flex-direction:column;align-items:center;gap:3px}
.tab.on{color:#0a84ff}
.hair{height:.5px;background:#2c2c2e}
`;

const Ico = ({ n, s = 24 }) => {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
  const d = {
    heute: <><circle cx="12" cy="12" r="9" {...p} /><path d="M12 7v5l3 2" {...p} /></>,
    train: <><path d="M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11" {...p} /></>,
    prog: <><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" {...p} /></>,
    plan: <><rect x="4" y="4" width="16" height="16" rx="3" {...p} /><path d="M8 9h8M8 13h8M8 17h5" {...p} /></>,
    mehr: <><circle cx="5" cy="12" r="1.4" fill="currentColor" /><circle cx="12" cy="12" r="1.4" fill="currentColor" /><circle cx="19" cy="12" r="1.4" fill="currentColor" /></>,
  };
  return <svg width={s} height={s} viewBox="0 0 24 24">{d[n]}</svg>;
};

export default function App() {
  const [st, setSt] = useState({ planId: "off", custom: null, sessions: [], draft: null });
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("heute");
  const [summary, setSummary] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    (async () => {
      try { const r = await storage.get(KEY); if (r?.value) setSt((o) => ({ ...o, ...JSON.parse(r.value) })); } catch (e) {}
      setLoaded(true);
    })();
  }, []);
  useEffect(() => { if (loaded) storage.set(KEY, JSON.stringify(st)).catch(() => {}); }, [st, loaded]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const plans = useMemo(() => ({ ...PLANS, ...(st.custom ? { custom: st.custom } : {}) }), [st.custom]);
  const plan = plans[st.planId] || plans.off;
  const sessions = st.sessions;

  const start = (day) => { setSt((o) => ({ ...o, draft: buildSession(plan, st.planId, day) })); setTab("train"); };
  const prevFor = useCallback((exId, beforeTs) => {
    for (let i = sessions.length - 1; i >= 0; i--) {
      const s = sessions[i]; if (s.finishedAt >= beforeTs) continue;
      const e = s.exercises.find((x) => x.id === exId && x.sets.some((q) => q.done));
      if (e) return e;
    }
    return null;
  }, [sessions]);
  const finish = () => {
    const d = st.draft; if (!d) return;
    const ex = d.exercises.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length);
    const fin = { ...d, exercises: ex, finishedAt: Date.now(), durationSec: Math.round((Date.now() - d.startedAt) / 1000) };
    const prev = {}; ex.forEach((e) => { prev[e.id] = prevFor(e.id, fin.startedAt); });
    setSummary({ s: fin, prev });
    setSt((o) => ({ ...o, draft: null, sessions: ex.length ? [...o.sessions, fin] : o.sessions }));
  };

  const ws = weekStart(now);
  const thisWeek = sessions.filter((s) => s.finishedAt >= ws);
  const lastWeek = sessions.filter((s) => s.finishedAt >= ws - WEEK && s.finishedAt < ws);

  if (!loaded) return <div style={{ background: "#000", minHeight: "100vh" }} />;
  const wrap = { minHeight: "100vh", paddingTop: "max(16px, env(safe-area-inset-top))", paddingBottom: "calc(90px + env(safe-area-inset-bottom))", paddingLeft: 16, paddingRight: 16, maxWidth: 560, margin: "0 auto" };

  let body;
  if (summary) body = <Summary sm={summary} done={() => { setSummary(null); setTab("heute"); }} />;
  else if (tab === "mehr") body = null;
  else if (tab === "heute") body = <Heute plan={plan} planId={st.planId} thisWeek={thisWeek} lastWeek={lastWeek} now={now} start={start} draft={st.draft} goTrain={() => setTab("train")} />;
  else if (tab === "train") body = <Train plan={plan} draft={st.draft} setDraft={(fn) => setSt((o) => ({ ...o, draft: fn(o.draft) }))} start={start} cancel={() => setSt((o) => ({ ...o, draft: null }))} finish={finish} prevFor={prevFor} now={now} thisWeek={thisWeek} />;
  else if (tab === "prog") body = <Prog sessions={sessions} thisWeek={thisWeek} lastWeek={lastWeek} del={(id) => setSt((o) => ({ ...o, sessions: o.sessions.filter((s) => s.startedAt !== id) }))} />;
  else if (tab === "plan") body = <PlanTab plans={plans} st={st} setSt={setSt} />;

  const tabs = [["heute", "Heute"], ["train", "Training"], ["prog", "Fortschritt"], ["plan", "Plan"], ["mehr", "Mehr"]];
  return (
    <>
      <style>{css}</style>
      {tab === "mehr" && !summary ? <div style={{ paddingBottom: "calc(70px + env(safe-area-inset-bottom))" }}><Legacy /></div> : <div style={wrap}>{body}</div>}
      {!summary && (
        <div className="tabbar">
          {tabs.map(([k, l]) => (
            <button key={k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}><Ico n={k === "heute" ? "heute" : k} />{l}{k === "train" && st.draft ? " •" : ""}</button>
          ))}
        </div>
      )}
    </>
  );
}

function todayDay(plan, thisWeek) {
  const t = WD[new Date().getDay()];
  const byName = plan.days.find((d) => d.d === t);
  if (byName) return byName;
  const doneKeys = thisWeek.map((s) => s.dayKey);
  return plan.days.find((d) => !doneKeys.includes(d.d)) || plan.days[0];
}

function Heute({ plan, planId, thisWeek, lastWeek, now, start, draft, goTrain }) {
  const day = todayDay(plan, thisWeek);
  const dn = new Date(now);
  const ws = weekStart(now);
  const planSets = plan.days.reduce((a, d) => a + d.rows.filter((r) => r[0] !== "#").reduce((b, r) => b + parseScheme(r[1]).sets, 0), 0);
  const sets = thisWeek.reduce((a, s) => a + sesSets(s), 0);
  const vol = thisWeek.reduce((a, s) => a + sesVol(s), 0), lvol = lastWeek.reduce((a, s) => a + sesVol(s), 0);
  const secs = thisWeek.reduce((a, s) => a + s.durationSec, 0);
  const weekDays = Array.from({ length: 7 }, (_, i) => { const t = ws + i * 864e5; const d = new Date(t); return { t, l: WD[d.getDay()], n: d.getDate(), done: thisWeek.some((s) => s.finishedAt >= t && s.finishedAt < t + 864e5), today: dn.toDateString() === d.toDateString() }; });
  const doneToday = thisWeek.some((s) => new Date(s.finishedAt).toDateString() === dn.toDateString());
  return (
    <div>
      <div className="cap" style={{ marginBottom: 4 }}>{dn.toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })}</div>
      <h1 className="h1" style={{ marginBottom: 20 }}>Heute</h1>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
          {weekDays.map((d) => (
            <div key={d.t} style={{ textAlign: "center", flex: 1 }}>
              <div style={{ fontSize: 11, color: C.sub, marginBottom: 6 }}>{d.l}</div>
              <div style={{ width: 32, height: 32, margin: "0 auto", borderRadius: 16, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 600, background: d.done ? C.acc : "transparent", border: d.today && !d.done ? `1.5px solid ${C.acc}` : "none", color: d.done ? "#fff" : d.today ? C.acc : C.sub }}>{d.n}</div>
            </div>
          ))}
        </div>
        <div className="row">
          <Ring value={thisWeek.length / Math.max(1, plan.days.length)} big={`${thisWeek.length}/${plan.days.length}`} label="Einheiten" color={C.acc} />
          <Ring value={sets / Math.max(1, planSets)} big={sets} label="Sätze" color={C.good} />
          <Ring value={lvol ? vol / lvol : vol ? 1 : 0} big={secs ? fmtMin(secs).replace(" min", "'") : "0'"} label="Minuten" color="#ff9f0a" />
        </div>
      </div>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="cap">{draft ? "Läuft gerade" : doneToday ? "Heute erledigt" : "Nächstes Training"}</div>
        <div style={{ fontSize: 22, fontWeight: 600, margin: "6px 0 2px" }}>{draft ? draft.title : day.t}</div>
        <div style={{ color: C.sub, fontSize: 14, marginBottom: 14 }}>{draft ? "Training läuft" : `${day.d} · ${day.min} · ${day.rows.filter((r) => r[0] !== "#").length} Übungen`}</div>
        {draft ? <button className="btn" onClick={goTrain}>Weiter trainieren</button> : <button className={"btn" + (doneToday ? " sec" : "")} onClick={() => start(day)}>{doneToday ? "Nochmal starten" : "Training starten"}</button>}
      </div>
      <div className="card">
        <div className="cap" style={{ marginBottom: 8 }}>Diese Woche vs. Vorwoche</div>
        <Delta cur={vol} prev={lvol} unit="kg Volumen" />
        <div style={{ color: C.dim, fontSize: 12, marginTop: 6 }}>{planId === "off" ? "Plan: Verletzt, normal planen" : plan.name}</div>
      </div>
    </div>
  );
}

function Delta({ cur, prev, unit }) {
  if (!prev) return <div style={{ fontSize: 15, color: C.sub }}>{cur ? `${Math.round(cur)} ${unit}, noch keine Vorwoche zum Vergleich` : "Noch keine Daten"}</div>;
  const p = ((cur - prev) / prev) * 100;
  const col = Math.abs(p) < 2 ? C.sub : p > 0 ? C.good : C.bad;
  const w = Math.abs(p) < 2 ? "Gleich" : p > 0 ? "Gesteigert" : "Schwächer";
  return (
    <div className="row" style={{ justifyContent: "space-between" }}>
      <div><div style={{ fontSize: 22, fontWeight: 600, color: col }}>{w}</div><div style={{ color: C.sub, fontSize: 13 }}>{Math.round(cur)} vs. {Math.round(prev)} {unit}</div></div>
      <div style={{ fontSize: 22, fontWeight: 600, color: col }}>{p > 0 ? "+" : ""}{Math.round(p)}%</div>
    </div>
  );
}

function Train({ plan, draft, setDraft, start, cancel, finish, prevFor, now, thisWeek }) {
  const [open, setOpen] = useState(null);
  if (!draft) {
    return (
      <div>
        <h1 className="h1" style={{ marginBottom: 4 }}>Training</h1>
        <div style={{ color: C.sub, marginBottom: 18 }}>{plan.name}</div>
        <div className="card" style={{ padding: 0 }}>
          {plan.days.map((d, i) => {
            const n = d.rows.filter((r) => r[0] !== "#").length;
            const done = thisWeek.some((s) => s.dayKey === d.d);
            return (
              <div key={d.d + i}>
                {i > 0 && <div className="hair" style={{ marginLeft: 16 }} />}
                <button onClick={() => start(d)} style={{ width: "100%", background: "none", border: 0, textAlign: "left", padding: "14px 16px", display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 34, fontSize: 15, fontWeight: 700, color: done ? C.good : C.acc }}>{d.d}</div>
                  <div style={{ flex: 1 }}><div style={{ fontSize: 16, fontWeight: 500 }}>{d.t}</div><div style={{ fontSize: 13, color: C.sub }}>{d.min} · {n} Übungen</div></div>
                  <div style={{ color: done ? C.good : C.dim, fontSize: 13 }}>{done ? "erledigt" : "›"}</div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  const upd = (ei, si, patch) => setDraft((d) => ({ ...d, exercises: d.exercises.map((e, i) => i !== ei ? e : { ...e, sets: e.sets.map((s, j) => j !== si ? s : { ...s, ...patch }) }) }));
  const dayNote = plan.days.find((x) => x.d === draft.dayKey)?.note;
  const vol = sesVol(draft), sets = sesSets(draft);
  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
        <button className="btn ghost" style={{ width: "auto", color: C.bad }} onClick={() => { if (confirm("Training verwerfen?")) cancel(); }}>Abbrechen</button>
        <button className="btn" style={{ width: "auto", padding: "9px 18px", fontSize: 15 }} onClick={() => { if (sets === 0 && !confirm("Noch kein Satz abgehakt. Trotzdem beenden?")) return; finish(); }}>Beenden</button>
      </div>
      <h1 className="h1" style={{ fontSize: 26 }}>{draft.title}</h1>
      <div className="row" style={{ gap: 20, margin: "10px 0 14px" }}>
        <div><div className="cap">Dauer</div><div style={{ fontSize: 22, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{fmtTime(Math.max(0, Math.round((now - draft.startedAt) / 1000)))}</div></div>
        <div><div className="cap">Volumen</div><div style={{ fontSize: 22, fontWeight: 600 }}>{Math.round(vol)} kg</div></div>
        <div><div className="cap">Sätze</div><div style={{ fontSize: 22, fontWeight: 600 }}>{sets}</div></div>
      </div>
      {dayNote && <div style={{ color: C.sub, fontSize: 13, marginBottom: 14 }}>{dayNote}</div>}
      {draft.exercises.map((e, ei) => {
        const pv = prevFor(e.id, draft.startedAt);
        const pset = (i) => (pv && pv.sets[i] ? pv.sets[i] : null);
        return (
          <div key={ei} style={{ marginBottom: 22 }}>
            <div style={{ color: C.acc, fontSize: 17, fontWeight: 600 }}>{e.name}</div>
            <div style={{ color: C.sub, fontSize: 12, margin: "2px 0 8px" }}>{e.sets.length} x {e.target}{e.pause ? ` · Pause ${e.pause}` : ""}{e.rpe ? ` · RPE ${e.rpe}` : ""}{e.extra ? ` · ${e.extra}` : ""}</div>
            <div className="row cap" style={{ gap: 8, marginBottom: 6 }}>
              <div style={{ width: 28, textAlign: "center" }}>Satz</div><div style={{ flex: 1.2, textAlign: "center" }}>Vorher</div>
              <div style={{ flex: 1, textAlign: "center" }}>kg</div><div style={{ flex: 1, textAlign: "center" }}>Wdh</div><div style={{ width: 40 }} />
            </div>
            {e.sets.map((s, si) => {
              const p = pset(si);
              return (
                <div key={si} className="row" style={{ gap: 8, marginBottom: 6, background: s.done ? "rgba(48,209,88,.08)" : "transparent", borderRadius: 10, padding: "2px 0" }}>
                  <div style={{ width: 28, textAlign: "center", color: C.sub, fontWeight: 600 }}>{si + 1}</div>
                  <div style={{ flex: 1.2, textAlign: "center", color: C.dim, fontSize: 14 }}>{p ? `${fmtN(num(p.kg))} x ${p.reps}` : "–"}</div>
                  <div style={{ flex: 1 }}><input className={"inp" + (s.done ? " done" : "")} inputMode="decimal" placeholder={p ? fmtN(num(p.kg)) : "0"} value={s.kg} onChange={(ev) => upd(ei, si, { kg: ev.target.value })} /></div>
                  <div style={{ flex: 1 }}><input className={"inp" + (s.done ? " done" : "")} inputMode="numeric" placeholder={p ? p.reps : e.target.split(" ")[0]} value={s.reps} onChange={(ev) => upd(ei, si, { reps: ev.target.value })} /></div>
                  <button onClick={() => { if (!s.done) upd(ei, si, { done: true, kg: s.kg || (p ? String(p.kg) : ""), reps: s.reps || (p ? String(p.reps) : "") }); else upd(ei, si, { done: false }); }}
                    style={{ width: 40, height: 40, borderRadius: 10, border: 0, background: s.done ? C.good : C.line, color: s.done ? "#000" : C.dim, fontSize: 18, fontWeight: 700 }}>{s.done ? "✓" : ""}</button>
                </div>
              );
            })}
            <button className="btn ghost" style={{ padding: "6px 0", fontSize: 14 }} onClick={() => setDraft((d) => ({ ...d, exercises: d.exercises.map((x, i) => i !== ei ? x : { ...x, sets: [...x.sets, { kg: "", reps: "", done: false }] }) }))}>+ Satz hinzufügen</button>
          </div>
        );
      })}
      <button className="btn" onClick={() => { if (sets === 0 && !confirm("Noch kein Satz abgehakt. Trotzdem beenden?")) return; finish(); }}>Training beenden</button>
    </div>
  );
}

function Summary({ sm, done }) {
  const { s, prev } = sm;
  const vol = sesVol(s);
  return (
    <div style={{ paddingBottom: 40 }}>
      <div className="cap" style={{ marginBottom: 4 }}>Training beendet</div>
      <h1 className="h1" style={{ marginBottom: 18 }}>{s.title}</h1>
      <div className="card row" style={{ justifyContent: "space-around", marginBottom: 14 }}>
        <div style={{ textAlign: "center" }}><div style={{ fontSize: 24, fontWeight: 700 }}>{fmtTime(s.durationSec)}</div><div className="cap">Dauer</div></div>
        <div style={{ textAlign: "center" }}><div style={{ fontSize: 24, fontWeight: 700 }}>{sesSets(s)}</div><div className="cap">Sätze</div></div>
        <div style={{ textAlign: "center" }}><div style={{ fontSize: 24, fontWeight: 700 }}>{Math.round(vol)}</div><div className="cap">kg Volumen</div></div>
      </div>
      {!s.exercises.length && <div style={{ color: C.sub }}>Kein Satz abgehakt, nichts gespeichert.</div>}
      <div className="card" style={{ padding: 0 }}>
        {s.exercises.map((e, i) => {
          const pv = prev[e.id];
          const v = exVol(e), pvv = pv ? exVol(pv) : 0;
          const useVol = v > 0 || pvv > 0;
          const cur = useVol ? v : exReps(e), old = pv ? (useVol ? pvv : exReps(pv)) : 0;
          const p = old ? ((cur - old) / old) * 100 : null;
          const col = p === null || Math.abs(p) < 2 ? C.sub : p > 0 ? C.good : C.bad;
          const top = e.sets.reduce((a, q) => (num(q.kg) > num(a.kg) ? q : a), e.sets[0]);
          return (
            <div key={i}>
              {i > 0 && <div className="hair" style={{ marginLeft: 16 }} />}
              <div className="row" style={{ padding: "12px 16px", justifyContent: "space-between", gap: 10 }}>
                <div style={{ minWidth: 0 }}><div style={{ fontSize: 15, fontWeight: 500 }}>{e.name}</div><div style={{ fontSize: 12, color: C.sub }}>{e.sets.length} Sätze{num(top.kg) ? ` · Top ${fmtN(num(top.kg))} kg x ${top.reps}` : ""}</div></div>
                <div style={{ fontSize: 14, fontWeight: 600, color: col, whiteSpace: "nowrap" }}>{p === null ? "neu" : `${p > 0 ? "+" : ""}${Math.round(p)}%`}</div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ color: C.dim, fontSize: 12, margin: "10px 2px 18px" }}>Vergleich mit der letzten Einheit derselben Übung.</div>
      <button className="btn" onClick={done}>Fertig</button>
    </div>
  );
}

function Prog({ sessions, thisWeek, lastWeek, del }) {
  const agg = (list) => { const m = {}; list.forEach((s) => s.exercises.forEach((e) => { const o = m[e.id] || (m[e.id] = { name: e.name, vol: 0, reps: 0, top: 0 }); o.vol += exVol(e); o.reps += exReps(e); e.sets.forEach((q) => { o.top = Math.max(o.top, num(q.kg)); }); })); return m; };
  const a = agg(thisWeek), b = agg(lastWeek);
  const rows = Object.keys(a).filter((k) => b[k]).map((k) => { const useVol = a[k].vol > 0 || b[k].vol > 0; const cur = useVol ? a[k].vol : a[k].reps, old = useVol ? b[k].vol : b[k].reps; return { name: a[k].name, p: old ? ((cur - old) / old) * 100 : 0, top: a[k].top, ptop: b[k].top }; });
  const up = rows.filter((r) => r.p > 2).length, down = rows.filter((r) => r.p < -2).length;
  const vol = thisWeek.reduce((x, s) => x + sesVol(s), 0), lvol = lastWeek.reduce((x, s) => x + sesVol(s), 0);
  const sec = thisWeek.reduce((x, s) => x + s.durationSec, 0), lsec = lastWeek.reduce((x, s) => x + s.durationSec, 0);
  const verdict = !rows.length ? "Noch kein Vergleich möglich" : up > down ? "Diese Woche gesteigert" : down > up ? "Diese Woche schwächer" : "Diese Woche gleich";
  const col = !rows.length ? C.sub : up > down ? C.good : down > up ? C.bad : C.sub;
  const Stat = ({ l, c, p, u }) => (<div style={{ flex: 1 }}><div className="cap">{l}</div><div style={{ fontSize: 22, fontWeight: 600 }}>{c}</div><div style={{ fontSize: 12, color: C.sub }}>Vorwoche {p}{u}</div></div>);
  return (
    <div>
      <h1 className="h1" style={{ marginBottom: 18 }}>Fortschritt</h1>
      <div className="card" style={{ marginBottom: 12 }}>
        <div className="cap">Woche im Vergleich</div>
        <div style={{ fontSize: 24, fontWeight: 700, color: col, margin: "6px 0 14px" }}>{verdict}</div>
        <div className="row" style={{ gap: 10 }}>
          <Stat l="Einheiten" c={thisWeek.length} p={lastWeek.length} u="" />
          <Stat l="Volumen" c={`${Math.round(vol)} kg`} p={Math.round(lvol)} u=" kg" />
          <Stat l="Zeit" c={fmtMin(sec)} p={fmtMin(lsec)} u="" />
        </div>
      </div>
      <div className="cap" style={{ margin: "18px 4px 8px" }}>Pro Übung (diese vs. letzte Woche)</div>
      <div className="card" style={{ padding: 0, marginBottom: 12 }}>
        {rows.length === 0 && <div style={{ padding: 16, color: C.sub, fontSize: 14 }}>Sobald du dieselbe Übung in zwei Wochen trainiert hast, erscheint hier der Vergleich.</div>}
        {rows.map((r, i) => { const c = Math.abs(r.p) < 2 ? C.sub : r.p > 0 ? C.good : C.bad; return (
          <div key={i}>{i > 0 && <div className="hair" style={{ marginLeft: 16 }} />}
            <div className="row" style={{ padding: "12px 16px", justifyContent: "space-between", gap: 10 }}>
              <div style={{ minWidth: 0 }}><div style={{ fontSize: 15 }}>{r.name}</div>{r.top > 0 && <div style={{ fontSize: 12, color: C.sub }}>Top {fmtN(r.top)} kg (Vorwoche {fmtN(r.ptop)})</div>}</div>
              <div style={{ fontWeight: 600, color: c }}>{r.p > 0 ? "+" : ""}{Math.round(r.p)}%</div>
            </div></div>); })}
      </div>
      <div className="cap" style={{ margin: "18px 4px 8px" }}>Verlauf</div>
      <div className="card" style={{ padding: 0 }}>
        {sessions.length === 0 && <div style={{ padding: 16, color: C.sub, fontSize: 14 }}>Noch keine Einheiten gespeichert.</div>}
        {[...sessions].reverse().slice(0, 30).map((s, i) => (
          <div key={s.startedAt}>{i > 0 && <div className="hair" style={{ marginLeft: 16 }} />}
            <div className="row" style={{ padding: "12px 16px", justifyContent: "space-between", gap: 10 }}>
              <div style={{ minWidth: 0 }}><div style={{ fontSize: 15 }}>{s.title}</div><div style={{ fontSize: 12, color: C.sub }}>{new Date(s.finishedAt).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "short" })} · {fmtMin(s.durationSec)} · {sesSets(s)} Sätze · {Math.round(sesVol(s))} kg</div></div>
              <button className="btn ghost" style={{ width: "auto", color: C.dim, fontSize: 13 }} onClick={() => { if (confirm("Einheit löschen?")) del(s.startedAt); }}>Löschen</button>
            </div></div>))}
      </div>
    </div>
  );
}

const FORMAT = `{
  "name": "Mein Plan",
  "sub": "3 Einheiten",
  "days": [
    { "d": "Mo", "t": "Push", "min": "60 min", "note": "",
      "rows": [ ["#", "Hauptteil"], ["Bankdrücken", "4 x 6", "2 min", "8"], ["Dips", "3 x 8 bis 12", "90 s", "8"] ] }
  ]
}`;

function PlanTab({ plans, st, setSt }) {
  const [txt, setTxt] = useState("");
  const [msg, setMsg] = useState("");
  const [bk, setBk] = useState("");
  const importPlan = () => {
    try {
      const p = JSON.parse(txt);
      if (!p.days || !Array.isArray(p.days) || !p.days.length) throw new Error("days fehlt");
      p.days.forEach((d) => { if (!d.d || !d.t || !Array.isArray(d.rows)) throw new Error("Tag unvollständig: " + (d.t || d.d)); d.min = d.min || ""; d.note = d.note || ""; });
      setSt((o) => ({ ...o, custom: { name: p.name || "Eigener Plan", sub: p.sub || "", days: p.days }, planId: "custom" }));
      setMsg("Plan importiert und aktiviert."); setTxt("");
    } catch (e) { setMsg("Fehler: " + e.message); }
  };
  const exportData = () => setBk(JSON.stringify(st));
  const importData = () => { try { const o = JSON.parse(bk); if (!Array.isArray(o.sessions)) throw new Error("kein Backup"); setSt((x) => ({ ...x, ...o, draft: null })); setMsg("Backup eingespielt."); } catch (e) { setMsg("Fehler: " + e.message); } };
  return (
    <div>
      <h1 className="h1" style={{ marginBottom: 18 }}>Plan</h1>
      <div className="card" style={{ padding: 0, marginBottom: 12 }}>
        {Object.entries(plans).map(([id, p], i) => (
          <div key={id}>{i > 0 && <div className="hair" style={{ marginLeft: 16 }} />}
            <button onClick={() => setSt((o) => ({ ...o, planId: id }))} style={{ width: "100%", background: "none", border: 0, textAlign: "left", padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div><div style={{ fontSize: 16, fontWeight: 500 }}>{p.name}</div><div style={{ fontSize: 13, color: C.sub }}>{p.sub} · {p.days.length} Tage</div></div>
              {st.planId === id && <div style={{ color: C.acc, fontWeight: 700 }}>✓</div>}
            </button></div>))}
      </div>
      <div className="cap" style={{ margin: "22px 4px 8px" }}>Eigenen Plan einfügen</div>
      <div className="card">
        <div style={{ fontSize: 13, color: C.sub, marginBottom: 8 }}>JSON im folgenden Format einfügen. Bei Claude einfach nach einem Plan in diesem Format fragen.</div>
        <pre style={{ fontSize: 11, color: C.dim, whiteSpace: "pre-wrap", margin: "0 0 10px" }}>{FORMAT}</pre>
        <textarea value={txt} onChange={(e) => setTxt(e.target.value)} rows={6} placeholder="Plan hier einfügen" style={{ width: "100%", background: C.line, border: 0, borderRadius: 10, color: "#fff", padding: 10, fontSize: 13 }} />
        <button className="btn" style={{ marginTop: 10 }} onClick={importPlan} disabled={!txt.trim()}>Plan importieren</button>
      </div>
      <div className="cap" style={{ margin: "22px 4px 8px" }}>Trainingsdaten sichern</div>
      <div className="card">
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <button className="btn sec" onClick={exportData}>Exportieren</button>
          <button className="btn sec" onClick={importData} disabled={!bk.trim()}>Einspielen</button>
        </div>
        <textarea value={bk} onChange={(e) => setBk(e.target.value)} rows={4} placeholder="Backup-Text zum Kopieren oder Einfügen" style={{ width: "100%", background: C.line, border: 0, borderRadius: 10, color: "#fff", padding: 10, fontSize: 12 }} />
        <div style={{ fontSize: 12, color: C.dim, marginTop: 8 }}>Auf dem iPhone hat die Home-Bildschirm-App einen eigenen Speicher. Vor dem Wechsel hier exportieren und in der App einspielen.</div>
      </div>
      {msg && <div style={{ color: C.sub, fontSize: 13, margin: "12px 4px" }}>{msg}</div>}
    </div>
  );
}
