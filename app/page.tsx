"use client";
import { useState, useEffect, useRef, useCallback } from "react";

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const AGENTS = [
  { id: "director",   label: "Creative Director", icon: "🎬", color: "#7C3AED", desc: "Plans vision & style" },
  { id: "writer",     label: "Script Writer",      icon: "✍️", color: "#06B6D4", desc: "Creates story & dialogue" },
  { id: "animator",   label: "Animation Director", icon: "🎭", color: "#F59E0B", desc: "Controls motion & FX" },
  { id: "voice",      label: "Voice Director",     icon: "🎙️", color: "#10B981", desc: "Selects voice & emotion" },
  { id: "editor",     label: "AI Editor",          icon: "⚡", color: "#EC4899", desc: "Combines & polishes" },
];

const PROJECTS = [
  { id: 1, title: "Cosmic Chronicles Ep.3", type: "Series", status: "rendering", progress: 72, thumb: "🌌", duration: "12:34" },
  { id: 2, title: "Dragon Kingdom Ad",      type: "Ad",     status: "done",       progress: 100, thumb: "🐉", duration: "0:30" },
  { id: 3, title: "NovaCorp Brand Film",    type: "Movie",  status: "editing",    progress: 45, thumb: "🏙️", duration: "5:00" },
  { id: 4, title: "EduLearn Chapter 7",     type: "Lesson", status: "queued",     progress: 0,  thumb: "📚", duration: "8:15" },
];

const WORLDS = [
  { name: "Aetheron",    type: "Sci-Fi Planet",   chars: 12, episodes: 8,  color: "#7C3AED" },
  { name: "Valdris",     type: "Fantasy Kingdom", chars: 24, episodes: 15, color: "#06B6D4" },
  { name: "Neo Tokyo 2", type: "Cyberpunk City",  chars: 7,  episodes: 3,  color: "#F59E0B" },
];

const CHARS = [
  { name: "Lyra Voss",    role: "Protagonist", type: "Human",   avatar: "👩‍🦰", world: "Aetheron",    appearances: 18 },
  { name: "Kael-9",       role: "Companion",   type: "Android", avatar: "🤖", world: "Aetheron",    appearances: 14 },
  { name: "Lord Valdrin",  role: "Antagonist",  type: "Human",   avatar: "🧙", world: "Valdris",     appearances: 9  },
  { name: "Shinji Neon",  role: "Lead",        type: "Human",   avatar: "👦", world: "Neo Tokyo 2", appearances: 6  },
];

const OUTPUT_FORMATS = [
  { icon: "▶️",  label: "YouTube",    dims: "16:9" },
  { icon: "📱",  label: "Shorts",     dims: "9:16" },
  { icon: "📸",  label: "Reels",      dims: "9:16" },
  { icon: "🎵",  label: "TikTok",     dims: "9:16" },
  { icon: "📺",  label: "Ad Spot",    dims: "16:9" },
  { icon: "🎓",  label: "E-Learning", dims: "16:9" },
];

const MODELS = {
  text:  ["Claude Sonnet", "GPT-4o", "Gemini 1.5"],
  image: ["DALL-E 3", "Stable Diffusion XL", "Leonardo AI"],
  video: ["Runway Gen-3", "Kling 1.5", "Pika 2.0", "Luma Dream"],
  voice: ["ElevenLabs", "OpenAI TTS", "PlayHT"],
};

const EDIT_COMMANDS = [
  "Make the scene darker",
  "Add a dragon in the background",
  "Change hero's outfit to armor",
  "Make it more emotional",
  "Add slow-motion effect",
  "Switch to drone camera angle",
  "Add fog and atmospheric haze",
  "Boost cinematic color grade",
];

// ─── PARTICLE FIELD ──────────────────────────────────────────────────────────
function ParticleField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    const particles = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      alpha: Math.random() * 0.5 + 0.1,
      color: ["#7C3AED","#06B6D4","#F59E0B"][Math.floor(Math.random()*3)],
    }));
    let raf;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + Math.floor(p.alpha * 255).toString(16).padStart(2,"0");
        ctx.fill();
      });
      // Draw connections
      particles.forEach((a, i) => {
        particles.slice(i+1).forEach(b => {
          const d = Math.hypot(a.x-b.x, a.y-b.y);
          if (d < 100) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = `rgba(124,58,237,${0.15*(1-d/100)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={canvasRef} style={{ position:"absolute", inset:0, width:"100%", height:"100%", pointerEvents:"none" }} />;
}

// ─── NEURAL NET VISUALIZER ────────────────────────────────────────────────────
function NeuralNet({ activeAgents }) {
  const canvasRef = useRef(null);
  const tickRef = useRef(0);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const W = canvas.width = 320, H = canvas.height = 160;
    const ctx = canvas.getContext("2d");
    const nodes = AGENTS.map((a, i) => ({
      x: 40 + i * 60, y: H/2 + Math.sin(i*1.2)*28,
      color: a.color, label: a.icon, active: activeAgents.includes(a.id),
    }));
    let raf;
    const draw = () => {
      tickRef.current++;
      ctx.clearRect(0,0,W,H);
      // Edges
      nodes.forEach((a,i) => nodes.slice(i+1).forEach(b => {
        const pulse = (Math.sin(tickRef.current*0.05 + i) + 1) / 2;
        ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
        ctx.strokeStyle = `rgba(124,58,237,${0.1 + pulse*0.25})`;
        ctx.lineWidth = a.active && b.active ? 1.5 : 0.5;
        ctx.stroke();
      }));
      // Nodes
      nodes.forEach((n,i) => {
        const pulse = (Math.sin(tickRef.current*0.06 + i*0.8) + 1)/2;
        const r = n.active ? 18 + pulse*4 : 14;
        // Glow
        if (n.active) {
          ctx.beginPath(); ctx.arc(n.x, n.y, r+8, 0, Math.PI*2);
          ctx.fillStyle = n.color + "22"; ctx.fill();
        }
        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI*2);
        const grad = ctx.createRadialGradient(n.x-3,n.y-3,1,n.x,n.y,r);
        grad.addColorStop(0, n.active ? n.color+"cc" : "#1e1b2e");
        grad.addColorStop(1, n.active ? n.color+"44" : "#0d0b17");
        ctx.fillStyle = grad;
        ctx.strokeStyle = n.active ? n.color : "#333";
        ctx.lineWidth = n.active ? 2 : 1;
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "12px serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(n.label, n.x, n.y);
      });
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [activeAgents]);
  return <canvas ref={canvasRef} style={{ width:"100%", height:"160px", display:"block" }} />;
}

// ─── WAVEFORM ────────────────────────────────────────────────────────────────
function Waveform({ active }) {
  const bars = 32;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:2, height:32 }}>
      {Array.from({length: bars}, (_,i) => (
        <div key={i} style={{
          width: 3, borderRadius: 2,
          height: active ? `${8 + Math.random()*20}px` : "4px",
          background: `hsl(${260+i*3},80%,65%)`,
          animation: active ? `wave ${0.4+Math.random()*0.6}s ease-in-out infinite alternate` : "none",
          animationDelay: `${i*0.03}s`,
          transition: "height 0.2s",
        }} />
      ))}
    </div>
  );
}

// ─── PROGRESS RING ───────────────────────────────────────────────────────────
function ProgressRing({ pct, color, size=48 }) {
  const r = (size-8)/2, circ = 2*Math.PI*r;
  return (
    <svg width={size} height={size} style={{ transform:"rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1e1b2e" strokeWidth="4"/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth="4"
        strokeDasharray={circ} strokeDashoffset={circ*(1-pct/100)} strokeLinecap="round"
        style={{ transition:"stroke-dashoffset 0.8s ease" }}/>
      <text x={size/2} y={size/2} textAnchor="middle" dominantBaseline="central"
        style={{ fill:"#f8fafc", fontSize:10, fontFamily:"JetBrains Mono,monospace", transform:"rotate(90deg)", transformOrigin:`${size/2}px ${size/2}px` }}>
        {pct}%
      </text>
    </svg>
  );
}

// ─── STATUS BADGE ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = { rendering:"#F59E0B", done:"#10B981", editing:"#06B6D4", queued:"#6B7280" };
  return (
    <span style={{
      padding:"2px 8px", borderRadius:99, fontSize:10, fontWeight:700,
      background: (map[status]||"#666")+"22", color: map[status]||"#888",
      border:`1px solid ${(map[status]||"#666")}44`, textTransform:"uppercase", letterSpacing:1,
    }}>{status}</span>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function VisionForgeX() {
  const [tab, setTab] = useState("studio");
  const [prompt, setPrompt] = useState("");
  const [editCmd, setEditCmd] = useState("");
  const [generating, setGenerating] = useState(false);
  const [agentPhase, setAgentPhase] = useState([]);
  const [agentLog, setAgentLog] = useState([]);
  const [generatedResult, setGeneratedResult] = useState(null);
  const [selectedWorld, setSelectedWorld] = useState(null);
  const [selectedChar, setSelectedChar] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState("YouTube");
  const [modelMode, setModelMode] = useState("auto");
  const [editHistory, setEditHistory] = useState([]);
  const [notification, setNotification] = useState(null);
  const logEndRef = useRef(null);

  useEffect(() => { logEndRef.current?.scrollIntoView({ behavior:"smooth" }); }, [agentLog]);

  const showNotif = (msg, type="success") => {
    setNotification({msg, type});
    setTimeout(() => setNotification(null), 3000);
  };

  const runAgentPipeline = useCallback(async (userPrompt) => {
    setGenerating(true);
    setAgentLog([]);
    setGeneratedResult(null);
    const phases = [
      { agent: "director",  delay: 800,  msgs: ["Analyzing creative brief...", "Defining visual style: Cinematic Sci-Fi", "Selecting optimal model pipeline..."] },
      { agent: "writer",    delay: 1200, msgs: ["Crafting story arc...", "Writing scene breakdown (7 scenes)", "Generating dialogue & narration..."] },
      { agent: "animator",  delay: 1000, msgs: ["Mapping character movements...", "Setting camera choreography", "Applying VFX: lens flare, depth blur"] },
      { agent: "voice",     delay: 900,  msgs: ["Analyzing emotional tone: Epic/Hopeful", "Selecting voice: ElevenLabs Nova", "Syncing lip movement to script..."] },
      { agent: "editor",    delay: 1100, msgs: ["Assembling 7 scenes...", "Color grading: Cinematic LUT applied", "Final quality check — 4K ready ✓"] },
    ];
    let totalDelay = 0;
    for (const phase of phases) {
      totalDelay += phase.delay;
      await new Promise(r => setTimeout(r, phase.delay));
      setAgentPhase(p => [...p, phase.agent]);
      for (const msg of phase.msgs) {
        await new Promise(r => setTimeout(r, 350));
        setAgentLog(l => [...l, { agent: phase.agent, msg }]);
      }
    }
    await new Promise(r => setTimeout(r, 600));
    setGeneratedResult({
      title: userPrompt.slice(0,40) + (userPrompt.length>40?"…":""),
      scenes: 7, duration: "3:24", format: selectedFormat,
      quality: "4K HDR", voiceModel: "ElevenLabs Nova",
      videoModel: "Runway Gen-3", textModel: "Claude Sonnet",
    });
    setGenerating(false);
    showNotif("✨ Video generated successfully!");
  }, [selectedFormat]);

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    setAgentPhase([]);
    runAgentPipeline(prompt);
  };

  const handleEditCommand = async (cmd) => {
    if (!cmd.trim()) return;
    const c = cmd.trim();
    setEditHistory(h => [...h, { cmd: c, time: new Date().toLocaleTimeString() }]);
    setEditCmd("");
    showNotif(`🎨 Applying: "${c}"`);
  };

  const NAV = [
    { id:"studio",    icon:"🎬", label:"Studio" },
    { id:"worlds",    icon:"🌍", label:"Worlds" },
    { id:"characters",icon:"👥", label:"Characters" },
    { id:"projects",  icon:"📁", label:"Projects" },
    { id:"factory",   icon:"⚡", label:"Factory" },
    { id:"models",    icon:"🧠", label:"Models" },
    { id:"enterprise",icon:"🏢", label:"Enterprise" },
  ];

  const S = styles;

  return (
    <div style={S.root}>
      <style>{CSS}</style>
      <ParticleField />

      {/* NOTIFICATION */}
      {notification && (
        <div style={{ ...S.notif, background: notification.type==="error"?"#7f1d1d":"#0f2027" }}>
          {notification.msg}
        </div>
      )}

      {/* SIDEBAR */}
      <aside style={S.sidebar}>
        <div style={S.logo}>
          <span style={S.logoIcon}>⚡</span>
          <div>
            <div style={S.logoTitle}>VisionForge X</div>
            <div style={S.logoSub}>AI Creative OS</div>
          </div>
        </div>
        <nav style={S.nav}>
          {NAV.map(n => (
            <button key={n.id} onClick={() => setTab(n.id)} style={{
              ...S.navBtn, ...(tab===n.id ? S.navActive : {})
            }}>
              <span style={{ fontSize:16 }}>{n.icon}</span>
              <span>{n.label}</span>
              {tab===n.id && <div style={S.navIndicator}/>}
            </button>
          ))}
        </nav>
        <div style={S.sidebarBottom}>
          <div style={S.usageMeter}>
            <div style={S.usageLabel}><span>GPU Credits</span><span style={{ color:"#F59E0B" }}>7,240</span></div>
            <div style={S.usageBar}><div style={{ ...S.usageFill, width:"72%" }}/></div>
          </div>
          <div style={S.userRow}>
            <div style={S.avatar}>J</div>
            <div><div style={S.userName}>Jordan Kim</div><div style={S.userPlan}>Pro Plan</div></div>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main style={S.main}>
        {/* HEADER */}
        <header style={S.header}>
          <div>
            <div style={S.pageTitle}>{NAV.find(n=>n.id===tab)?.label}</div>
            <div style={S.pageSub}>AI-powered creative production at scale</div>
          </div>
          <div style={S.headerRight}>
            <div style={S.pill}>🔴 Live</div>
            <div style={S.pill}>3 agents active</div>
            <button style={S.btnPrimary} onClick={() => showNotif("🚀 New project created!")}>+ New Project</button>
          </div>
        </header>

        {/* ── STUDIO TAB ─────────────────────────────────────────────────── */}
        {tab==="studio" && (
          <div style={S.tabContent}>
            <div style={S.twoCol}>
              {/* LEFT: PROMPT + AGENTS */}
              <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                {/* Prompt Card */}
                <div style={S.card}>
                  <div style={S.cardTitle}>🎯 Creative Brief</div>
                  <textarea
                    style={S.textarea}
                    placeholder="Describe your vision... e.g. 'An epic sci-fi battle scene where two starships clash above a dying red giant, with orchestral music and a lone hero making a sacrifice...'"
                    value={prompt}
                    onChange={e => setPrompt(e.target.value)}
                    rows={4}
                  />
                  {/* Format Select */}
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:8 }}>
                    {OUTPUT_FORMATS.map(f => (
                      <button key={f.label} onClick={() => setSelectedFormat(f.label)} style={{
                        ...S.formatBtn, ...(selectedFormat===f.label ? S.formatActive : {})
                      }}>
                        {f.icon} {f.label}
                        <span style={{ fontSize:9, opacity:0.6, marginLeft:4 }}>{f.dims}</span>
                      </button>
                    ))}
                  </div>
                  <div style={{ display:"flex", gap:8, marginTop:12 }}>
                    <button onClick={handleGenerate} disabled={generating||!prompt.trim()} style={{
                      ...S.btnPrimary, flex:1, opacity: generating||!prompt.trim()?0.5:1
                    }}>
                      {generating ? "⚡ Generating..." : "🚀 Generate with AI"}
                    </button>
                    <button style={S.btnSecondary} onClick={() => setPrompt(EDIT_COMMANDS[Math.floor(Math.random()*3)])}>
                      🎲 Inspire Me
                    </button>
                  </div>
                </div>

                {/* Real-time Edit */}
                <div style={S.card}>
                  <div style={S.cardTitle}>✏️ Real-Time AI Editing</div>
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:10 }}>
                    {EDIT_COMMANDS.slice(0,4).map(c => (
                      <button key={c} onClick={() => handleEditCommand(c)} style={S.tagBtn}>"{c}"</button>
                    ))}
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    <input style={S.input} placeholder='Type an edit command...' value={editCmd}
                      onChange={e => setEditCmd(e.target.value)}
                      onKeyDown={e => e.key==="Enter" && handleEditCommand(editCmd)} />
                    <button style={S.btnPrimary} onClick={() => handleEditCommand(editCmd)}>Apply</button>
                  </div>
                  {editHistory.length > 0 && (
                    <div style={{ marginTop:10 }}>
                      {editHistory.slice(-3).map((h,i) => (
                        <div key={i} style={S.editHistoryItem}>
                          <span style={{ color:"#06B6D4" }}>✓</span> {h.cmd}
                          <span style={{ marginLeft:"auto", opacity:0.4, fontSize:10 }}>{h.time}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Voice Director */}
                <div style={S.card}>
                  <div style={S.cardTitle}>🎙️ Voice Director</div>
                  <div style={{ display:"flex", gap:12, alignItems:"center" }}>
                    <div>
                      <div style={{ fontSize:12, color:"#94a3b8", marginBottom:4 }}>Emotion: <span style={{ color:"#F59E0B" }}>Epic + Hopeful</span></div>
                      <div style={{ fontSize:12, color:"#94a3b8" }}>Model: <span style={{ color:"#10B981" }}>ElevenLabs Nova</span></div>
                    </div>
                    <div style={{ marginLeft:"auto" }}>
                      <Waveform active={generating} />
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: AGENT SYSTEM + OUTPUT */}
              <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                {/* Neural Net */}
                <div style={S.card}>
                  <div style={S.cardTitle}>🧠 Multi-Agent Neural Pipeline</div>
                  <NeuralNet activeAgents={agentPhase} />
                  <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginTop:8 }}>
                    {AGENTS.map(a => (
                      <div key={a.id} style={{
                        ...S.agentChip,
                        borderColor: agentPhase.includes(a.id) ? a.color : "#1e1b2e",
                        background: agentPhase.includes(a.id) ? a.color+"22" : "transparent",
                      }}>
                        <span>{a.icon}</span>
                        <span style={{ fontSize:10 }}>{a.label}</span>
                        {agentPhase.includes(a.id) && <span style={{ width:6, height:6, borderRadius:3, background:a.color, animation:"pulse 1s infinite" }}/>}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Agent Log */}
                <div style={{ ...S.card, flex:1 }}>
                  <div style={S.cardTitle}>📡 Agent Communication Log</div>
                  <div style={S.logBox}>
                    {agentLog.length === 0 && (
                      <div style={{ color:"#4B5563", fontSize:12, padding:"20px 0", textAlign:"center" }}>
                        Agents will communicate here during generation...
                      </div>
                    )}
                    {agentLog.map((l, i) => {
                      const agent = AGENTS.find(a => a.id === l.agent);
                      return (
                        <div key={i} style={S.logItem}>
                          <span style={{ color: agent?.color, fontSize:11, minWidth:100 }}>{agent?.icon} {agent?.label}</span>
                          <span style={{ color:"#94a3b8", fontSize:11 }}>→ {l.msg}</span>
                        </div>
                      );
                    })}
                    <div ref={logEndRef}/>
                  </div>
                </div>

                {/* Generated Output */}
                {generatedResult && (
                  <div style={{ ...S.card, border:"1px solid #7C3AED66" }}>
                    <div style={S.cardTitle}>✅ Generated Output</div>
                    <div style={S.outputPreview}>
                      <div style={S.outputThumb}>🎬</div>
                      <div style={{ flex:1 }}>
                        <div style={{ fontWeight:700, marginBottom:6 }}>{generatedResult.title}</div>
                        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:4 }}>
                          {[
                            ["Format", generatedResult.format],
                            ["Duration", generatedResult.duration],
                            ["Quality", generatedResult.quality],
                            ["Scenes", generatedResult.scenes],
                          ].map(([k,v]) => (
                            <div key={k} style={{ fontSize:11 }}>
                              <span style={{ color:"#6B7280" }}>{k}: </span>
                              <span style={{ color:"#06B6D4" }}>{v}</span>
                            </div>
                          ))}
                        </div>
                        <div style={{ display:"flex", gap:8, marginTop:10 }}>
                          <button style={S.btnPrimary} onClick={() => showNotif("📥 Downloading 4K export...")}>⬇ Export 4K</button>
                          <button style={S.btnSecondary} onClick={() => showNotif("📤 Publishing to YouTube...")}>📤 Publish</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── WORLDS TAB ─────────────────────────────────────────────────── */}
        {tab==="worlds" && (
          <div style={S.tabContent}>
            <div style={S.cardTitle} className="section-title" style={{ marginBottom:16, fontSize:16, color:"#f8fafc" }}>
              🌍 AI World Builder — Create persistent fictional universes
            </div>
            <div style={S.threeCol}>
              {WORLDS.map(w => (
                <div key={w.name} onClick={() => setSelectedWorld(w)} style={{
                  ...S.worldCard, borderColor: selectedWorld?.name===w.name ? w.color : "#1e1b2e",
                  background: selectedWorld?.name===w.name ? w.color+"11" : "#0d0b17",
                }}>
                  <div style={{ fontSize:32, marginBottom:8 }}>
                    {w.type.includes("Sci")?"🌌":w.type.includes("Fantasy")?"🏰":"🌆"}
                  </div>
                  <div style={{ fontWeight:700, fontSize:15, color:"#f8fafc" }}>{w.name}</div>
                  <div style={{ fontSize:11, color:w.color, marginBottom:10 }}>{w.type}</div>
                  <div style={{ display:"flex", gap:12, fontSize:11, color:"#94a3b8" }}>
                    <span>👥 {w.chars} chars</span>
                    <span>📺 {w.episodes} episodes</span>
                  </div>
                  <button style={{ ...S.btnPrimary, marginTop:12, width:"100%", fontSize:12 }}
                    onClick={e => { e.stopPropagation(); showNotif(`🌍 Entering ${w.name}...`); }}>
                    Enter World
                  </button>
                </div>
              ))}
              <div style={{ ...S.worldCard, border:"2px dashed #1e1b2e", alignItems:"center", justifyContent:"center", cursor:"pointer" }}
                onClick={() => showNotif("✨ New world creation started!")}>
                <div style={{ fontSize:32 }}>+</div>
                <div style={{ color:"#4B5563", marginTop:8 }}>Create New World</div>
              </div>
            </div>
            {selectedWorld && (
              <div style={{ ...S.card, marginTop:16, border:`1px solid ${selectedWorld.color}44` }}>
                <div style={S.cardTitle}>🌐 {selectedWorld.name} — World Bible</div>
                <div style={S.twoCol}>
                  {[
                    { label:"🗺️ Geography", value:"7 continents, 3 moons, 1 gas giant ring" },
                    { label:"📜 History",    value:"3,000 years of recorded conflict & alliance" },
                    { label:"⚖️ Rules",      value:"FTL travel requires Aetherite crystals" },
                    { label:"🗣️ Language",   value:"Vossian (AI-generated grammar + vocabulary)" },
                    { label:"🏛️ Factions",   value:"The Covenant, Free Systems, The Void Cult" },
                    { label:"💡 AI Memory",  value:"All character arcs + events stored in vector DB" },
                  ].map(row => (
                    <div key={row.label} style={S.worldRow}>
                      <div style={{ fontSize:12, color:"#6B7280" }}>{row.label}</div>
                      <div style={{ fontSize:12, color:"#cbd5e1" }}>{row.value}</div>
                    </div>
                  ))}
                </div>
                <button style={{ ...S.btnPrimary, marginTop:12 }}
                  onClick={() => { setTab("studio"); setPrompt(`Create a new episode set in ${selectedWorld.name}`); }}>
                  🎬 Generate New Episode in This World
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── CHARACTERS TAB ─────────────────────────────────────────────── */}
        {tab==="characters" && (
          <div style={S.tabContent}>
            <div style={{ marginBottom:16, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div style={{ color:"#94a3b8", fontSize:13 }}>Consistent Character Engine — characters stay identical across all productions</div>
              <button style={S.btnPrimary} onClick={() => showNotif("👤 New character creation started!")}>+ New Character</button>
            </div>
            <div style={S.threeCol}>
              {CHARS.map(c => (
                <div key={c.name} onClick={() => setSelectedChar(c)} style={{
                  ...S.charCard, borderColor: selectedChar?.name===c.name ? "#7C3AED" : "#1e1b2e"
                }}>
                  <div style={S.charAvatar}>{c.avatar}</div>
                  <div style={{ fontWeight:700, fontSize:14 }}>{c.name}</div>
                  <div style={{ fontSize:11, color:"#06B6D4" }}>{c.role} · {c.type}</div>
                  <div style={{ fontSize:11, color:"#6B7280", marginTop:4 }}>World: {c.world}</div>
                  <div style={{ fontSize:11, color:"#F59E0B", marginTop:4 }}>⭐ {c.appearances} appearances</div>
                </div>
              ))}
            </div>
            {selectedChar && (
              <div style={{ ...S.card, marginTop:16, border:"1px solid #7C3AED44" }}>
                <div style={S.cardTitle}>🧬 {selectedChar.name} — Character DNA</div>
                <div style={S.twoCol}>
                  {[
                    ["👤 Face Profile",  "Stored — 128-dim facial vector"],
                    ["👗 Wardrobe",      "3 outfits: casual, combat, formal"],
                    ["🎙️ Voice",         "ElevenLabs clone — 0.97 match score"],
                    ["🧠 Personality",   "MBTI: INTJ · Archetype: Hero"],
                    ["😀 Emotion Range", "12 emotional states mapped"],
                    ["🔒 Consistency",   "Locked across all episodes"],
                  ].map(([k,v]) => (
                    <div key={k} style={S.worldRow}>
                      <div style={{ fontSize:12, color:"#6B7280" }}>{k}</div>
                      <div style={{ fontSize:12, color:"#cbd5e1" }}>{v}</div>
                    </div>
                  ))}
                </div>
                <button style={{ ...S.btnPrimary, marginTop:12 }}
                  onClick={() => { setTab("studio"); setPrompt(`Create a scene featuring ${selectedChar.name}`); }}>
                  🎬 Generate Scene with {selectedChar.name}
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── PROJECTS TAB ───────────────────────────────────────────────── */}
        {tab==="projects" && (
          <div style={S.tabContent}>
            <div style={{ marginBottom:16, color:"#94a3b8", fontSize:13 }}>All productions — track progress, manage versions, collaborate</div>
            {PROJECTS.map(p => (
              <div key={p.id} style={{ ...S.card, marginBottom:12 }}>
                <div style={{ display:"flex", alignItems:"center", gap:16 }}>
                  <div style={{ fontSize:32 }}>{p.thumb}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, marginBottom:4 }}>{p.title}</div>
                    <div style={{ display:"flex", gap:12, fontSize:12, color:"#6B7280" }}>
                      <span>{p.type}</span><span>⏱ {p.duration}</span>
                    </div>
                  </div>
                  <div style={{ textAlign:"center" }}>
                    <ProgressRing pct={p.progress} color={p.progress===100?"#10B981":"#7C3AED"} />
                  </div>
                  <StatusBadge status={p.status} />
                  <div style={{ display:"flex", gap:8 }}>
                    <button style={S.btnSecondary} onClick={() => showNotif("✏️ Opening editor...")}>Edit</button>
                    <button style={S.btnPrimary} onClick={() => showNotif("📤 Exporting...")}>Export</button>
                  </div>
                </div>
                <div style={{ marginTop:10 }}>
                  <div style={{ height:4, background:"#1e1b2e", borderRadius:2 }}>
                    <div style={{ height:"100%", width:`${p.progress}%`, background: p.progress===100?"#10B981":"linear-gradient(90deg,#7C3AED,#06B6D4)", borderRadius:2, transition:"width 0.8s" }}/>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── FACTORY TAB ────────────────────────────────────────────────── */}
        {tab==="factory" && (
          <div style={S.tabContent}>
            <div style={{ marginBottom:16, color:"#94a3b8", fontSize:13 }}>Content Factory — one click generates complete multi-platform packages</div>
            <div style={S.card}>
              <div style={S.cardTitle}>⚡ One-Click Content Package Generator</div>
              <textarea style={S.textarea} placeholder="Paste your core content or idea..." rows={3} />
              <div style={{ marginTop:16, display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12 }}>
                {[
                  { icon:"▶️",  label:"YouTube Video",  detail:"16:9 · 8-15 min · SEO optimized" },
                  { icon:"📱",  label:"3× Shorts",       detail:"9:16 · 60s each · Trending hooks" },
                  { icon:"📸",  label:"Instagram Reels", detail:"9:16 · 30s · Music synced" },
                  { icon:"🎵",  label:"TikTok Series",   detail:"9:16 · 15s × 5 clips" },
                  { icon:"🖼️",  label:"Thumbnail Pack",  detail:"3 A/B variants · CTR optimized" },
                  { icon:"📝",  label:"SEO Package",     detail:"Description · Tags · Chapters" },
                ].map(item => (
                  <div key={item.label} style={S.factoryCard}>
                    <div style={{ fontSize:24 }}>{item.icon}</div>
                    <div style={{ fontWeight:700, fontSize:13, margin:"6px 0 2px" }}>{item.label}</div>
                    <div style={{ fontSize:11, color:"#6B7280" }}>{item.detail}</div>
                  </div>
                ))}
              </div>
              <button style={{ ...S.btnPrimary, width:"100%", marginTop:16, padding:"14px" }}
                onClick={() => showNotif("⚡ Generating complete content package!")}>
                ⚡ Generate Full Content Package
              </button>
            </div>
          </div>
        )}

        {/* ── MODELS TAB ─────────────────────────────────────────────────── */}
        {tab==="models" && (
          <div style={S.tabContent}>
            <div style={{ marginBottom:16, color:"#94a3b8", fontSize:13 }}>AI Model Router — intelligent automatic model selection based on quality, cost, speed</div>
            <div style={S.twoCol}>
              <div style={S.card}>
                <div style={S.cardTitle}>🤖 Model Router Mode</div>
                <div style={{ display:"flex", gap:8, marginBottom:16 }}>
                  {["auto","quality","speed","cost"].map(m => (
                    <button key={m} onClick={() => setModelMode(m)} style={{
                      ...S.formatBtn, ...(modelMode===m ? S.formatActive : {}), textTransform:"capitalize"
                    }}>{m}</button>
                  ))}
                </div>
                {Object.entries(MODELS).map(([cat, models]) => (
                  <div key={cat} style={{ marginBottom:14 }}>
                    <div style={{ fontSize:11, color:"#6B7280", textTransform:"uppercase", letterSpacing:1, marginBottom:6 }}>{cat}</div>
                    <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                      {models.map((m, i) => (
                        <div key={m} style={{
                          padding:"5px 10px", borderRadius:6, fontSize:11, border:"1px solid",
                          borderColor: i===0 ? "#7C3AED" : "#1e1b2e",
                          background: i===0 ? "#7C3AED22" : "transparent",
                          color: i===0 ? "#c4b5fd" : "#6B7280",
                        }}>
                          {i===0 && "★ "}{m}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
              <div style={S.card}>
                <div style={S.cardTitle}>📊 Model Performance (Last 30 days)</div>
                {[
                  { name:"Claude Sonnet",    uses:847,  quality:98, speed:92 },
                  { name:"Runway Gen-3",     uses:623,  quality:96, speed:78 },
                  { name:"ElevenLabs Nova",  uses:891,  quality:97, speed:95 },
                  { name:"DALL-E 3",         uses:412,  quality:94, speed:85 },
                ].map(m => (
                  <div key={m.name} style={{ marginBottom:12 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, marginBottom:4 }}>
                      <span style={{ color:"#cbd5e1" }}>{m.name}</span>
                      <span style={{ color:"#6B7280" }}>{m.uses} uses</span>
                    </div>
                    <div style={{ display:"flex", gap:8 }}>
                      {[["Quality", m.quality,"#7C3AED"],["Speed",m.speed,"#06B6D4"]].map(([l,v,c]) => (
                        <div key={l} style={{ flex:1 }}>
                          <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"#6B7280", marginBottom:2 }}>
                            <span>{l}</span><span>{v}%</span>
                          </div>
                          <div style={{ height:3, background:"#1e1b2e", borderRadius:2 }}>
                            <div style={{ height:"100%", width:`${v}%`, background:c, borderRadius:2 }}/>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── ENTERPRISE TAB ─────────────────────────────────────────────── */}
        {tab==="enterprise" && (
          <div style={S.tabContent}>
            <div style={S.twoCol}>
              <div style={S.card}>
                <div style={S.cardTitle}>📊 Usage Analytics</div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                  {[
                    { label:"Videos Generated", value:"1,247",   icon:"🎬", color:"#7C3AED" },
                    { label:"GPU Hours Used",    value:"3,891",   icon:"⚡", color:"#F59E0B" },
                    { label:"Team Members",      value:"12",       icon:"👥", color:"#06B6D4" },
                    { label:"API Calls (30d)",   value:"84,291",  icon:"🔌", color:"#10B981" },
                  ].map(s => (
                    <div key={s.label} style={{ ...S.statCard, borderColor: s.color+"44" }}>
                      <span style={{ fontSize:20 }}>{s.icon}</span>
                      <div style={{ fontSize:22, fontWeight:800, color:s.color }}>{s.value}</div>
                      <div style={{ fontSize:11, color:"#6B7280" }}>{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={S.card}>
                <div style={S.cardTitle}>🔑 API Access</div>
                <div style={S.apiBlock}>
                  <span style={{ color:"#6B7280" }}>API KEY</span>
                  <span style={{ color:"#7C3AED", fontFamily:"monospace" }}>vfx_sk_••••••••••••••••••••</span>
                  <button style={S.btnSecondary} onClick={() => showNotif("📋 API key copied!")}>Copy</button>
                </div>
                <div style={{ marginTop:12, fontSize:12, color:"#94a3b8" }}>Endpoint:</div>
                <div style={{ ...S.apiBlock, marginTop:4, fontSize:11 }}>
                  <span style={{ color:"#06B6D4", fontFamily:"monospace" }}>https://api.visionforge.ai/v1/generate</span>
                </div>
                <div style={{ marginTop:16 }}>
                  {["Team Projects","Live Collaboration","Version History","Priority GPU","SLA 99.9%"].map(f => (
                    <div key={f} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0", borderBottom:"1px solid #1e1b2e", fontSize:12 }}>
                      <span style={{ color:"#10B981" }}>✓</span> {f}
                    </div>
                  ))}
                </div>
                <button style={{ ...S.btnPrimary, width:"100%", marginTop:16 }} onClick={() => showNotif("📩 Upgrade request sent!")}>
                  Upgrade to Enterprise
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = {
  root: { display:"flex", height:"100vh", background:"#080A0F", color:"#f8fafc", fontFamily:"'Inter',sans-serif", position:"relative", overflow:"hidden" },
  sidebar: { width:220, background:"#0d0b17", borderRight:"1px solid #1e1b2e", display:"flex", flexDirection:"column", zIndex:10, flexShrink:0 },
  logo: { padding:"20px 16px 16px", display:"flex", alignItems:"center", gap:10, borderBottom:"1px solid #1e1b2e" },
  logoIcon: { fontSize:24, background:"linear-gradient(135deg,#7C3AED,#06B6D4)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" },
  logoTitle: { fontWeight:800, fontSize:15, letterSpacing:-0.5 },
  logoSub: { fontSize:10, color:"#4B5563", letterSpacing:1, textTransform:"uppercase" },
  nav: { flex:1, padding:"8px 0" },
  navBtn: { width:"100%", display:"flex", alignItems:"center", gap:10, padding:"10px 16px", background:"none", border:"none", color:"#6B7280", cursor:"pointer", fontSize:13, position:"relative", transition:"all 0.2s" },
  navActive: { color:"#f8fafc", background:"#1e1b2e" },
  navIndicator: { position:"absolute", left:0, top:"50%", transform:"translateY(-50%)", width:3, height:20, borderRadius:2, background:"linear-gradient(180deg,#7C3AED,#06B6D4)" },
  sidebarBottom: { padding:16, borderTop:"1px solid #1e1b2e" },
  usageMeter: { marginBottom:12 },
  usageLabel: { display:"flex", justifyContent:"space-between", fontSize:11, color:"#6B7280", marginBottom:4 },
  usageBar: { height:4, background:"#1e1b2e", borderRadius:2 },
  usageFill: { height:"100%", background:"linear-gradient(90deg,#7C3AED,#F59E0B)", borderRadius:2 },
  userRow: { display:"flex", alignItems:"center", gap:10 },
  avatar: { width:32, height:32, borderRadius:16, background:"linear-gradient(135deg,#7C3AED,#06B6D4)", display:"flex", alignItems:"center", justifyContent:"center", fontWeight:700, fontSize:13 },
  userName: { fontSize:12, fontWeight:600 },
  userPlan: { fontSize:10, color:"#7C3AED" },
  main: { flex:1, display:"flex", flexDirection:"column", overflow:"hidden" },
  header: { padding:"16px 24px", borderBottom:"1px solid #1e1b2e", display:"flex", alignItems:"center", justifyContent:"space-between", background:"#0d0b17cc", backdropFilter:"blur(8px)", zIndex:5 },
  pageTitle: { fontWeight:800, fontSize:20, letterSpacing:-0.5 },
  pageSub: { fontSize:12, color:"#4B5563", marginTop:2 },
  headerRight: { display:"flex", alignItems:"center", gap:10 },
  pill: { padding:"4px 10px", background:"#1e1b2e", borderRadius:99, fontSize:11, color:"#6B7280", border:"1px solid #2d2a3e" },
  tabContent: { flex:1, overflowY:"auto", padding:24 },
  card: { background:"#0d0b17", border:"1px solid #1e1b2e", borderRadius:12, padding:18 },
  cardTitle: { fontWeight:700, fontSize:13, marginBottom:12, color:"#cbd5e1", letterSpacing:0.3 },
  twoCol: { display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 },
  threeCol: { display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 },
  textarea: { width:"100%", background:"#080A0F", border:"1px solid #1e1b2e", borderRadius:8, padding:12, color:"#f8fafc", fontSize:13, resize:"vertical", outline:"none", fontFamily:"Inter,sans-serif", boxSizing:"border-box" },
  input: { flex:1, background:"#080A0F", border:"1px solid #1e1b2e", borderRadius:8, padding:"8px 12px", color:"#f8fafc", fontSize:13, outline:"none" },
  btnPrimary: { background:"linear-gradient(135deg,#7C3AED,#5B21B6)", border:"none", borderRadius:8, padding:"8px 16px", color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer", whiteSpace:"nowrap" },
  btnSecondary: { background:"#1e1b2e", border:"1px solid #2d2a3e", borderRadius:8, padding:"8px 14px", color:"#94a3b8", fontSize:13, cursor:"pointer" },
  formatBtn: { background:"#1e1b2e", border:"1px solid #2d2a3e", borderRadius:6, padding:"5px 10px", color:"#6B7280", fontSize:11, cursor:"pointer" },
  formatActive: { background:"#7C3AED22", borderColor:"#7C3AED", color:"#c4b5fd" },
  tagBtn: { background:"#1e1b2e", border:"1px solid #2d2a3e", borderRadius:6, padding:"4px 10px", color:"#94a3b8", fontSize:11, cursor:"pointer", fontStyle:"italic" },
  agentChip: { display:"flex", alignItems:"center", gap:6, padding:"4px 10px", borderRadius:6, border:"1px solid", fontSize:11 },
  logBox: { height:160, overflowY:"auto", background:"#080A0F", borderRadius:8, padding:10, border:"1px solid #1e1b2e" },
  logItem: { display:"flex", gap:10, padding:"3px 0", borderBottom:"1px solid #0d0b17", fontSize:11 },
  outputPreview: { display:"flex", gap:16, alignItems:"flex-start" },
  outputThumb: { fontSize:48, background:"#1e1b2e", borderRadius:8, padding:"12px 16px" },
  editHistoryItem: { display:"flex", alignItems:"center", gap:8, fontSize:11, color:"#94a3b8", padding:"4px 0", borderTop:"1px solid #1e1b2e" },
  worldCard: { background:"#0d0b17", border:"1px solid #1e1b2e", borderRadius:12, padding:18, cursor:"pointer", transition:"all 0.2s" },
  worldRow: { padding:"8px 0", borderBottom:"1px solid #1e1b2e", display:"flex", flexDirection:"column", gap:3 },
  charCard: { background:"#0d0b17", border:"1px solid #1e1b2e", borderRadius:12, padding:18, cursor:"pointer", textAlign:"center", transition:"all 0.2s" },
  charAvatar: { fontSize:40, marginBottom:8 },
  factoryCard: { background:"#080A0F", border:"1px solid #1e1b2e", borderRadius:10, padding:14, textAlign:"center" },
  statCard: { background:"#080A0F", border:"1px solid", borderRadius:10, padding:14, textAlign:"center" },
  apiBlock: { display:"flex", alignItems:"center", gap:10, background:"#080A0F", border:"1px solid #1e1b2e", borderRadius:8, padding:"8px 12px", marginTop:8 },
  notif: { position:"fixed", top:20, right:20, zIndex:100, padding:"10px 20px", borderRadius:10, fontSize:13, fontWeight:600, border:"1px solid #7C3AED44", backdropFilter:"blur(8px)", color:"#f8fafc", boxShadow:"0 4px 24px #7C3AED44" },
};

const CSS = `
  * { box-sizing: border-box; }
  ::-webkit-scrollbar { width: 4px; height: 4px; }
  ::-webkit-scrollbar-track { background: #0d0b17; }
  ::-webkit-scrollbar-thumb { background: #2d2a3e; border-radius: 2px; }
  @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.5;transform:scale(1.3)} }
  @keyframes wave { from{transform:scaleY(0.3)} to{transform:scaleY(1)} }
  @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;700;800&family=Inter:wght@400;600;700&family=JetBrains+Mono&display=swap');
`;