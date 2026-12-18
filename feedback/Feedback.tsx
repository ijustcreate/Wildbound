import { GifRecorder } from "./GifRecorder";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity,
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  Bug,
  Camera,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  Eye,
  ExternalLink,
  Folder,
  GripVertical,
  Move,
  Move3d,
  Glasses,
  Circle,
  ClipboardCopy,
  Download,
  Eraser,
  History,
  Image as ImageIcon,
  ImagePlus,
  Info,
  LayoutDashboard,
  Lock,
  Maximize2,
  MessageSquare,
  Megaphone,
  Mic,
  Minimize2,
  Minus,
  Moon,
  Monitor,
  Music2,
  Palette,
  Paintbrush,
  Pencil,
  PictureInPicture2,
  Play,
  Power,
  Plus,
  Radio,
  RefreshCcw,
  RotateCcw,
  Rotate3d,
  Save,
  Search,
  ScanFace,
  Send,
  Settings,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  Square,
  ArrowUpRight,
  Star,
  Smartphone,
  Sun,
  PartyPopper,
  Trash2,
  Upload,
  Unlock,
  Users,
  Type,
  Video,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
function InfoDot({ text }: { text: string }) {
  return (
    <span className="info-dot" title={text} role="img" aria-label={text} tabIndex={0}>
      <Info size={12} />
    </span>
  );
}
type BugAttachment = { name: string; dataUrl: string };
type BugStatus = "open" | "assigned-to-codex" | "in-progress" | "ready-for-test" | "verified" | "closed";
type BugEvidence = { name: string; dataUrl?: string; path?: string; mimeType?: string };
type AgentWorkEntry = { at: string; author: string; kind: "analysis" | "proposal" | "change" | "test" | "handoff"; note: string; replyTo?: string };
type BugStatusHistoryEntry = { at: string; author: string; from?: BugStatus; to: BugStatus; note?: string };
function displayBugId(bugId: string) {
  const match = bugId.match(/^BUG-(\d+)$/i);
  return match ? `BUG-${match[1].padStart(5, "0")}` : bugId;
}
function bugEvidenceImageSource(bugId: string, evidence: BugEvidence) {
  if (evidence.dataUrl?.startsWith("data:image/")) return evidence.dataUrl;
}
import aiGuide from "./AI-GUIDE.txt"
const kindLabels={bug:"Bug",feature:"Feature request",feedback:"Feedback",task:"Task"}
type FeedbackKind=keyof typeof kindLabels
const kinds=Object.keys(kindLabels) as FeedbackKind[]
function kindOf(b:BugRecord):FeedbackKind {
  return b.kind ?? kinds.find(k=>b.tags.includes(k)) ?? "bug"
}
const detailLabels={bug:"What happened?",feature:"Desired behavior",feedback:"What did you notice?",task:"Requested outcome"}
const noteLabels={bug:"Fix / test notes",feature:"Acceptance criteria",feedback:"Suggested improvement",task:"Completion check"}
const noteHints={bug:"Optional clues or a workaround",feature:"What should you be able to do once this is built?",feedback:"What would make the experience better?",task:"How will you confirm the work is complete?"}
function topicTags(b:BugRecord){return b.tags.filter(t=>!kinds.includes(t as FeedbackKind))}
type BugRecord = { kind?:FeedbackKind; bugId: string; summary: string; details: string; fixTips: string; tags: string[]; status: BugStatus; createdAt: string; updatedAt: string; attachments: string[]; folder: string; enteredBy?: string; stepsToReproduce?: string; expectedResult?: string; actualResult?: string; frequency?: string; impact?: string; diagnostics?: Record<string, unknown>; evidence?: BugEvidence[]; agentWork?: AgentWorkEntry[]; statusHistory?: BugStatusHistoryEntry[] };
const BUG_USERS_KEY = "standalone-feedback-bug-users";
const ACTIVE_BUG_USER_KEY = "standalone-feedback-active-bug-user";
const ACTIVE_LANTERN_USER_KEY = "standalone-feedback-active-user";
const BUG_VIEW_PREFS_KEY = "standalone-feedback-bug-view-preferences";
const BUG_LAUNCHER_POSITIONS_KEY = "standalone-feedback-bug-launcher-positions";
const BUG_USERS_UPDATED_EVENT = "standalone-feedback-bug-users-updated";
const DEFAULT_BUG_USERS = ["Felix", "Codex"];
const UNATTRIBUTED_BUG_USER = "Unattributed";
function currentBugUser() { return localStorage.getItem(ACTIVE_BUG_USER_KEY)?.trim() || DEFAULT_BUG_USERS[0]; }
function readBugUsers() {
  try {
    const saved = JSON.parse(localStorage.getItem(BUG_USERS_KEY) ?? "[]") as unknown;
    return Array.from(new Set([...DEFAULT_BUG_USERS, ...(Array.isArray(saved) ? saved.filter((user): user is string => typeof user === "string") : [])].map((user) => user.trim()).filter(Boolean)));
  } catch { return [...DEFAULT_BUG_USERS]; }
}
function notifyBugUsersUpdated(users: string[] = []) {
  window.dispatchEvent(new CustomEvent(BUG_USERS_UPDATED_EVENT, { detail: users }));
}
function readBugLauncherPosition(user: string): { x: number; y: number } {
  try {
    const positions = JSON.parse(localStorage.getItem(BUG_LAUNCHER_POSITIONS_KEY) ?? "{}") as Record<string, { x?: number; y?: number }>;
    const saved = positions[user];
    if (typeof saved?.x === "number" && typeof saved.y === "number") return { x: saved.x, y: saved.y };
  } catch { /* Use the default position when preferences are unavailable. */ }
  return defaultBugLauncherPosition();
}
function defaultBugLauncherPosition(): { x: number; y: number } {
  return { x: Math.max(8, window.innerWidth - 64), y: Math.max(8, window.innerHeight - 62) };
}
function writeBugLauncherPosition(user: string, position: { x: number; y: number }) {
  try {
    const positions = JSON.parse(localStorage.getItem(BUG_LAUNCHER_POSITIONS_KEY) ?? "{}") as Record<string, { x: number; y: number }>;
    positions[user] = position;
    localStorage.setItem(BUG_LAUNCHER_POSITIONS_KEY, JSON.stringify(positions));
  } catch { /* Persistence is best effort, like the existing launcher visibility preference. */ }
}
function bugEnteredBy(bug: BugRecord) { return bug.enteredBy?.trim() || UNATTRIBUTED_BUG_USER; }

let catalogue
async function request(body?){
 const r=await fetch('/catalogue',{method:body?'POST':'GET',headers:{'X-Wildbound':'catalogue','Content-Type':'application/json'},body:body&&JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error||'Could not access the local catalogue')
 return data
}
function readWebBugs(){return catalogue.bugs.slice()}
async function writeWebBugs(bugs:BugRecord[]){
 catalogue=await request({revision:catalogue.revision,bugs})
}

function BugReportPanel({ kind: initialKind, initialAttachments, captureStatus, state, view, onSaved, onClose }: {
  kind: FeedbackKind;
  initialAttachments: BugAttachment[];
  captureStatus: string;
  state: LanternState;
  view: View;
  onSaved: () => void;
  onClose: () => void;
}) {
  const [attachments, setAttachments] = useState<BugAttachment[]>(initialAttachments);
  const [kind, setKind] = useState<FeedbackKind>(initialKind);
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [fixTips, setFixTips] = useState("");
  const [stepsToReproduce, setStepsToReproduce] = useState("");
  const [expectedResult, setExpectedResult] = useState("");
  const [actualResult, setActualResult] = useState("");
  const [frequency, setFrequency] = useState("");
  const [impact, setImpact] = useState("");
  const [enteredBy] = useState(currentBugUser);
  const [tags, setTags] = useState<string[]>([]);
  const [knownBugTags, setKnownBugTags] = useState<string[]>(() => readWebBugs().flatMap(topicTags));
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [gifOpen, setGifOpen] = useState(false);
  const [editingAttachment, setEditingAttachment] = useState<number | null>(null);
  const [position, setPosition] = useState({ x: Math.max(20, window.innerWidth - 650), y: Math.max(8, (window.innerHeight - 760)/2) });
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);

  useEffect(() => setAttachments(initialAttachments), [initialAttachments]);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!drag.current) return;
      setPosition({
        x: Math.max(8, Math.min(window.innerWidth - 360, drag.current.left + event.clientX - drag.current.x)),
        y: Math.max(8, Math.min(window.innerHeight - 80, drag.current.top + event.clientY - drag.current.y))
      });
    };
    const up = () => { drag.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, []);

  const addFiles = async (files: FileList | File[]) => {
    const additions = await Promise.all(Array.from(files).map(async (file) => ({ name: file.name, dataUrl: await fileToDataUrl(file) })));
    setAttachments((current) => [...current, ...additions]);
  };
  const onPaste = (event: React.ClipboardEvent) => {
    const images = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith("image/"));
    if (images.length) { event.preventDefault(); void addFiles(images); }
  };
  const captureSnip = async () => {
    setStatus("Choose the area you want to attach…");
    try {
        if(window.wildbound){
          const dataUrl=await window.wildbound.capture()
          setAttachments(items=>[...items,{name:"Wildbound.png",dataUrl}])
          setStatus("Game screenshot attached.")
          return
        }
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        const video = document.createElement("video");
        try { video.srcObject = stream;
        await video.play();
        setStatus("Share selected. Waiting for the picker to close…");
        await new Promise((resolve) => window.setTimeout(resolve, 850));
        await new Promise<void>((resolve) => window.requestAnimationFrame(() => window.requestAnimationFrame(() => resolve())));
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext("2d")?.drawImage(video, 0, 0);
        
        setAttachments((current) => [...current, { name: `screen-capture-${Date.now()}.png`, dataUrl: canvas.toDataURL("image/png") }]); } finally {stream.getTracks().forEach(track=>track.stop())}
      setStatus("Screenshot attached.");
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      setStatus(name === "NotAllowedError" || name === "AbortError"
        ? "Screen capture was cancelled. You can also use Add files."
        : "Screen capture could not start. Use Add files to attach a screenshot.");
    }
  };
  const submit = async () => {
    if (!summary.trim()) { setStatus("Add a brief description first."); return; }
    setSaving(true);
    setStatus("Building report package…");
    try {
      const payload = {
        summary, details, fixTips, stepsToReproduce, expectedResult, actualResult, frequency, impact, enteredBy,
        tags,
        attachments,
        appState: {
          activeView: view, version: window.wildbound?.version,
          theme: state.recognitionSettings.appearance,
          viewport: `${window.innerWidth}x${window.innerHeight}`,
          screen: `${window.screen.width}x${window.screen.height}`,
          devicePixelRatio: window.devicePixelRatio,
          userAgent: navigator.userAgent,
          language: navigator.language,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          online: navigator.onLine,
          network: (navigator as Navigator & { connection?: { effectiveType?: string; downlink?: number; rtt?: number } }).connection ?? null
        },
        recentEvents: getRecentClientEvents()
      };
      let reportPath: string;
        
        const now = new Date().toISOString();
        const highestBugNumber = catalogue.next - 1;
        const bugId = `BUG-${String(highestBugNumber + 1).padStart(5, "0")}`;
        const record: BugRecord = { bugId, kind, summary, details, fixTips, enteredBy, ...(kind==="bug"?{stepsToReproduce,expectedResult,actualResult,frequency,impact}:{}), diagnostics: payload.appState, tags, status: "open", createdAt: now, updatedAt: now, attachments: attachments.map((item) => item.name), evidence: attachments, agentWork: [], statusHistory: [{ at: now, author: enteredBy, to: "open", note: "Report created" }], folder: `local/${bugId}` };
        catalogue=await request({create:record});
        reportPath = `${catalogue.bugs[0].bugId} on this computer`;
      setStatus(`Saved to ${reportPath}`);
      window.setTimeout(() => { onClose(); onSaved(); }, 900);
    } catch (error) {
      setStatus(`Could not save: ${String(error)}`);
    } finally { setSaving(false); }
  };

  function switchKind(nextKind:FeedbackKind){
    setKind(nextKind)
    setStatus("")
  }

  const copy = kind === "bug"
    ? {
      iconLabel: "Report a bug",
      subtitle: "Add a capture or attach files",
      summaryLabel: "Summary",
      summaryPlaceholder: "What went wrong?",
      summaryHelp: "Give the problem a short, recognizable title.",
      detailsLabel: "What happened?",
      detailsPlaceholder: "Tell us what you were trying to do and what happened instead…",
      detailsHelp: "Include any context that may help someone reproduce the problem.",
      submitLabel: "Save report"
    }
    : kind === "task" ? {
        iconLabel:"Add a task",subtitle:"Describe the deliverable",
        summaryLabel:"Task",summaryPlaceholder:"What work needs doing?",summaryHelp:"Start with an action and name the deliverable.",
        detailsLabel:"Requested outcome",detailsPlaceholder:"Include the scope, constraints and where the result belongs.",
        detailsHelp:"Describe what should be delivered.",submitLabel:"Save task"
      } : kind === "feature"
      ? {
        iconLabel: "Request a feature",
        subtitle: "Describe the idea you would like to see",
        summaryLabel: "Feature request",
        summaryPlaceholder: "What would you like to add?",
        summaryHelp: "Give the idea a short, recognizable title.",
        detailsLabel: "Desired behavior and use case",
        detailsPlaceholder: "Describe how this would work and what it would help you do…",
        detailsHelp: "Share the use case, examples, or anything that would make the idea useful.",
        submitLabel: "Save request"
      }
      : {
        iconLabel: "Share feedback",
        subtitle: "Tell us what is working or what could be better",
        summaryLabel: "Feedback",
        summaryPlaceholder: "What would you like us to know?",
        summaryHelp: "Give your feedback a short, recognizable title.",
        detailsLabel: "Your feedback",
        detailsPlaceholder: "Share what you noticed, liked, disliked, or would improve…",
        detailsHelp: "Include examples or context so we understand the experience from your perspective.",
        submitLabel: "Save feedback"
      };

  return createPortal(
    <section className="bug-report-panel" style={{
      left: "min(" + position.x + "px, max(8px, 100vw - 628px))",
      top: "min(" + position.y + "px, max(8px, 100vh - 768px))"
    }} onPaste={onPaste} role="dialog" aria-modal="false" aria-labelledby="bug-report-title">
      <header className="bug-report-dragbar" onPointerDown={(event) => { drag.current = { x: event.clientX, y: event.clientY, left: position.x, top: position.y }; }}>
        <span className="bug-report-icon"><Bug size={18} /></span>
        <div><strong id="bug-report-title">{copy.iconLabel}</strong><small>{captureStatus || copy.subtitle}</small><div className="bug-report-kind-switcher" role="tablist" aria-label="Feedback type">{kinds.map(k=><button key={k} type="button" role="tab" aria-selected={kind===k} className={kind===k?"active":""} onPointerDown={e=>e.stopPropagation()} onClick={()=>switchKind(k)}>{kindLabels[k]}</button>)}</div></div>
        <button className="icon-button" onPointerDown={(event) => event.stopPropagation()} onClick={onClose} title="Close"><X size={17} /></button>
      </header>
      <div className="bug-report-body">
        <div className="bug-entered-by-note"><Users size={15} /><span>Entered by <strong>{enteredBy}</strong></span></div>
        <label className="field"><span>{copy.summaryLabel} <b>*</b> <InfoDot text={copy.summaryHelp} /></span><input autoFocus value={summary} onChange={(event) => setSummary(event.target.value)} placeholder={copy.summaryPlaceholder} /></label>
        <label className="field"><span>{copy.detailsLabel} <InfoDot text={copy.detailsHelp} /></span><textarea value={details} onChange={(event) => setDetails(event.target.value)} placeholder={copy.detailsPlaceholder} /></label>
        {kind === "bug" && <><label className="field"><span>Steps to reproduce <InfoDot text="List the exact clicks or actions that make the problem happen. Numbered steps are easiest to follow." /></span><textarea value={stepsToReproduce} onChange={(event) => setStepsToReproduce(event.target.value)} placeholder={"1. Open…\n2. Select…\n3. Click…"} /></label>
        <div className="two-col">
          <label className="field"><span>Expected result</span><textarea value={expectedResult} onChange={(event) => setExpectedResult(event.target.value)} placeholder="What should have happened?" /></label>
          <label className="field"><span>Actual result</span><textarea value={actualResult} onChange={(event) => setActualResult(event.target.value)} placeholder="What happened instead?" /></label>
        </div>
        <div className="two-col">
          <label className="field"><span>How often</span><select value={frequency} onChange={(event) => setFrequency(event.target.value)}><option value="">Unknown</option><option value="every-time">Every time</option><option value="often">Often</option><option value="sometimes">Sometimes</option><option value="once">Only once</option></select></label>
          <label className="field"><span>Impact</span><select value={impact} onChange={(event) => setImpact(event.target.value)}><option value="">Unknown</option><option value="low">Minor inconvenience</option><option value="medium">Work is slowed down</option><option value="high">Cannot complete the task</option><option value="critical">Live display or data is at risk</option></select></label>
        </div>
        <label className="field"><span>Tips on how to fix <InfoDot text="Optional: share anything that may help investigate, such as when the problem started, a possible cause, or a workaround you found. It is completely fine to leave this blank." /></span><textarea value={fixTips} onChange={(event) => setFixTips(event.target.value)} placeholder="Optional clues, suspected cause, or suggested solution" /></label>
        </>}
        {kind!=="bug"&&<label className="field"><span>{noteLabels[kind]}</span><textarea value={fixTips} onChange={e=>setFixTips(e.target.value)} placeholder={noteHints[kind]}/></label>}
        <BugTagInput
          tags={tags}
          available={[...state.recognitionSettings.tags, ...knownBugTags]}
          onChange={setTags}
        />
        <div className="bug-attachments-head"><div><strong>Attached evidence <InfoDot text="A screenshot, GIF, video, or small log file can show the exact problem. Please avoid including passwords, private information, or anything sensitive." /></strong><small>Capture a screen, paste an image, or add files.</small></div><div className="bug-evidence-actions"><button className="command-button secondary compact" title={window.wildbound?"Capture the Wildbound game window":"Choose a screen or window"} onClick={() => void captureSnip()}><Camera size={15} /> Screenshot</button>
          <button className="command-button secondary compact" onClick={() => setGifOpen(true)}><Video size={15} /> Add GIF</button>
          <label className="command-button secondary compact"><ImagePlus size={15} /> Add files<input type="file" multiple accept="image/*,video/*,.mov,.mpeg,.mpg,.mp4,.webm,.txt,.log,.json,.zip" onChange={(event) => event.target.files && void addFiles(event.target.files)} /></label></div></div>
        <div className="bug-thumbnails">
          {attachments.map((attachment, index) => <figure key={`${attachment.name}-${index}`}><div>{attachment.dataUrl.startsWith("data:image/") ? <img src={attachment.dataUrl} alt="" /> : <span><Upload size={22} /></span>}<button className="bug-attachment-remove" onClick={() => setAttachments((current) => current.filter((_, item) => item !== index))} title="Remove attachment"><X size={13} /></button>{attachment.dataUrl.startsWith("data:image/") && !attachment.dataUrl.startsWith("data:image/gif") && <button className="bug-attachment-edit" onClick={() => setEditingAttachment(index)} title="Annotate image" aria-label={`Annotate ${attachment.name}`}><Pencil size={13} /></button>}</div><figcaption>{attachment.name}</figcaption></figure>)}
          {!attachments.length && <div className="bug-empty-attachments"><Camera size={22} /><span>Attachments will appear here</span></div>}
        </div>
        <div className="bug-diagnostics-note"><Activity size={16} /><span>Browser and display details are saved with this report on this device.</span></div>
      </div>
      <footer className="bug-report-footer"><span>{status}</span><div><button className="command-button secondary" onClick={onClose}>Cancel</button><button className="command-button primary" disabled={saving} onClick={() => void submit()}><Send size={16} /> {saving ? "Saving…" : copy.submitLabel}</button></div></footer>
      {gifOpen && <GifRecorder close={() => setGifOpen(false)} attach={file => { void addFiles([file]); setGifOpen(false); setStatus("GIF attached."); }} />}
      {editingAttachment !== null && attachments[editingAttachment] && <ImageAnnotationEditor attachment={attachments[editingAttachment]} onClose={() => setEditingAttachment(null)} onSave={(dataUrl) => { setAttachments((current) => current.map((item, index) => index === editingAttachment ? { ...item, dataUrl } : item)); setEditingAttachment(null); setStatus("Annotation saved to the attachment."); }} />}
    </section>,
    document.body
  );
}

type AnnotationTool = "pen" | "rectangle" | "arrow" | "text" | "eraser";

function ImageAnnotationEditor({ attachment, onClose, onSave }: { attachment: BugAttachment; onClose: () => void; onSave: (dataUrl: string) => void }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const dragRef = useRef<{ pointerX: number; pointerY: number; x: number; y: number } | null>(null);
  const drawingRef = useRef<{ x: number; y: number; snapshot?: ImageData } | null>(null);
  const [tool, setTool] = useState<AnnotationTool>("pen");
  const [color, setColor] = useState("#ff3b5c");
  const [fontSize, setFontSize] = useState(36);
  const [filled, setFilled] = useState(false);
  const [background, setBackground] = useState("#111e29");
  const [draft, setDraft] = useState("");
  const [anchor, setAnchor] = useState({ x: 16, y: 16 });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [thickness, setThickness] = useState(6);
  const [ready, setReady] = useState(false);
  const [position, setPosition] = useState({ x: Math.max(8, (window.innerWidth - Math.min(900, window.innerWidth - 16)) / 2), y: Math.max(8, (window.innerHeight - Math.min(720, window.innerHeight - 16)) / 2) });

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      imageRef.current = image;
      if (!canvasRef.current) return;
      canvasRef.current.width = image.naturalWidth;
      canvasRef.current.height = image.naturalHeight;
      setReady(true);
    };
    image.src = attachment.dataUrl;
  }, [attachment.dataUrl]);

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * event.currentTarget.width / bounds.width, y: (event.clientY - bounds.top) * event.currentTarget.height / bounds.height };
  };
  const configure = (context: CanvasRenderingContext2D) => {
    context.lineCap = "round"; context.lineJoin = "round"; context.lineWidth = thickness; context.strokeStyle = color;
    context.globalCompositeOperation = tool === "eraser" ? "destination-out" : "source-over";
  };
  const drawArrow = (context: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }) => {
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    const head = Math.max(14, thickness * 3);
    context.beginPath(); context.moveTo(from.x, from.y); context.lineTo(to.x, to.y);
    context.moveTo(to.x, to.y); context.lineTo(to.x - head * Math.cos(angle - Math.PI / 6), to.y - head * Math.sin(angle - Math.PI / 6));
    context.moveTo(to.x, to.y); context.lineTo(to.x - head * Math.cos(angle + Math.PI / 6), to.y - head * Math.sin(angle + Math.PI / 6)); context.stroke();
  };
  // Keep editable text separate until placed, so repositioning never erases other marks.
  useLayoutEffect(() => {
    const layer = previewRef.current;
    const ctx = layer?.getContext("2d");
    if (!layer || !ctx) return;
    ctx.clearRect(0, 0, layer.width, layer.height);
    if (!draft.trim()) return;
    ctx.font = "bold " + fontSize + "px Arial, sans-serif";
    ctx.textBaseline = "middle";
    const pad = Math.ceil(fontSize / 4);
    const lines: string[] = [];
    for (const paragraph of draft.split("\n")) {
      let line = "";
      for (const word of paragraph.split(/(\s+)/)) {
        if (line && ctx.measureText(line + word).width > layer.width - 2 * pad) {
          lines.push(line.trimEnd());
          line = "";
        }
        line += word;
      }
      lines.push(line.trimEnd());
    }
    const width = Math.min(layer.width, Math.ceil(Math.max(...lines.map(line => ctx.measureText(line).width))) + pad * 2);
    const spacing = Math.ceil(fontSize * 1.2);
    const height = spacing * lines.length + pad * 2;
    const x = Math.max(0, Math.min(anchor.x, layer.width - width));
    const y = Math.max(0, Math.min(anchor.y, layer.height - height));
    if (filled) {
      ctx.fillStyle = background;
      ctx.fillRect(x, y, width, height);
    }
    ctx.fillStyle = color;
    lines.forEach((line, i) => ctx.fillText(line, x + pad, y + pad + spacing * (i + .5), width - pad * 2));
  }, [draft, anchor, fontSize, color, filled, background, ready, tool]);

  const placeText = () => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || !previewRef.current || !draft.trim()) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(previewRef.current, 0, 0);
    setDraft("");
  };
  const chooseTool = (next: AnnotationTool) => {
    if (tool !== next) placeText();
    setTool(next);
  };
  const save = () => {
    placeText();
    const image = imageRef.current; const annotations = canvasRef.current;
    if (!image || !annotations) return;
    const output = document.createElement("canvas"); output.width = annotations.width; output.height = annotations.height;
    const context = output.getContext("2d"); if (!context) return;
    context.drawImage(image, 0, 0, output.width, output.height); context.drawImage(annotations, 0, 0);
    onSave(output.toDataURL("image/png"));
  };

  return createPortal(<div className="annotation-editor" style={{
    left: "min(" + position.x + "px, max(8px, 100vw - 908px))",
    top: "min(" + position.y + "px, max(8px, 100vh - 728px))"
  }} role="dialog" aria-modal="true" aria-label={`Annotate ${attachment.name}`}>
    <header onPointerDown={(event) => { if ((event.target as Element).closest("button, input")) return; dragRef.current = { pointerX: event.clientX, pointerY: event.clientY, ...position }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { const drag = dragRef.current; if (!drag) return; setPosition({ x: Math.max(8, Math.min(window.innerWidth - 280, drag.x + event.clientX - drag.pointerX)), y: Math.max(8, Math.min(window.innerHeight - 70, drag.y + event.clientY - drag.pointerY)) }); }} onPointerUp={() => { dragRef.current = null; }} onPointerCancel={() => { dragRef.current = null; }}>
      <div><strong>Annotate screenshot</strong><small>{attachment.name} · drag this bar to move</small></div><button className="icon-button" onClick={onClose} title="Close annotation editor"><X size={17} /></button>
    </header>
    <div className="annotation-toolbar" role="toolbar" aria-label="Annotation tools">
      <button className={tool === "pen" ? "active" : ""} onClick={() => chooseTool("pen")}><Paintbrush size={16} /><span>Pen</span></button>
      <button className={tool === "rectangle" ? "active" : ""} onClick={() => chooseTool("rectangle")}><Square size={16} /><span>Box</span></button>
      <button className={tool === "arrow" ? "active" : ""} onClick={() => chooseTool("arrow")}><ArrowUpRight size={16} /><span>Arrow</span></button>
      <button className={tool === "eraser" ? "active" : ""} onClick={() => chooseTool("eraser")}><Eraser size={16} /><span>Eraser</span></button>
      <button title="Text" className={tool === "text" ? "active" : ""} onClick={() => chooseTool("text")}><Type size={16} /><span>Text</span></button>
      <label title="Annotation color"><span>Color</span><input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label>
      {tool === "text" ? <>
        <label className="annotation-thickness"><span>Size</span><input aria-label="Size" type="range" min="10" max="120" value={fontSize} onChange={event => setFontSize(Number(event.target.value))} /><b>{fontSize}px</b></label>
        <label><input type="checkbox" checked={filled} onChange={event => setFilled(event.target.checked)} />Background
          {filled && <input aria-label="Background color" type="color" value={background} onChange={event => setBackground(event.target.value)} />}
        </label>
      </> : <label className="annotation-thickness"><span>Thickness</span><input type="range" min="2" max="30" value={thickness} onChange={(event) => setThickness(Number(event.target.value))} /><b>{thickness}px</b></label>}
      <button className="annotation-clear" onClick={() => { setDraft(""); const canvas = canvasRef.current; if (canvas) canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height); }}><RotateCcw size={15} /><span>Clear</span></button>
      {tool === "text" && <div className="annotation-entry">
        <textarea autoFocus ref={inputRef} rows={2} maxLength={500} aria-label="Screenshot text" placeholder="Type here, then click the image to position text" value={draft}
          onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Escape") setDraft("");
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); placeText(); }
          }} />
        <button disabled={!ready || !draft.trim()} onClick={placeText}>Place text</button>
      </div>}
    </div>
    <div className="annotation-stage"><div className="annotation-canvas-wrap"><img src={attachment.dataUrl} alt="" draggable={false} /><canvas ref={canvasRef} className={ready ? "" : "loading"}
      onPointerDown={(event) => {
        if (tool === "text") { setAnchor(point(event)); inputRef.current?.focus(); return; }
        const context = event.currentTarget.getContext("2d"); if (!context) return; const start = point(event); configure(context); drawingRef.current = { ...start, snapshot: tool === "rectangle" || tool === "arrow" ? context.getImageData(0, 0, event.currentTarget.width, event.currentTarget.height) : undefined }; if (tool === "pen" || tool === "eraser") { context.beginPath(); context.moveTo(start.x, start.y); } event.currentTarget.setPointerCapture(event.pointerId); }}
      onPointerMove={(event) => { const drawing = drawingRef.current; const context = event.currentTarget.getContext("2d"); if (!drawing || !context) return; const current = point(event); configure(context); if (tool === "pen" || tool === "eraser") { context.lineTo(current.x, current.y); context.stroke(); } else if (drawing.snapshot) { context.putImageData(drawing.snapshot, 0, 0); configure(context); if (tool === "rectangle") context.strokeRect(drawing.x, drawing.y, current.x - drawing.x, current.y - drawing.y); else drawArrow(context, drawing, current); } }}
      onPointerUp={(event) => { drawingRef.current = null; if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }} onPointerCancel={() => { drawingRef.current = null; }}
    />
      {ready && tool === "text" && <canvas className="annotation-preview" ref={previewRef} width={canvasRef.current!.width} height={canvasRef.current!.height} />}
    </div></div>
    <footer><span>{tool === "text" ? "Click to move · Enter to place · Shift+Enter for a new line · Esc to discard" : "Draw directly on the image. The attachment changes only when you save."}</span><div><button className="command-button secondary" onClick={onClose}>Cancel</button><button className="command-button primary" onClick={save} disabled={!ready}><Save size={16} /> Save annotation</button></div></footer>
  </div>, document.body);
}

function BugTagInput({ tags, available, onChange }: { tags: string[]; available: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const normalizedTags = tags.map((tag) => tag.toLocaleLowerCase());
  const suggestions = Array.from(new Set(available.map((tag) => tag.trim()).filter(Boolean)))
    .filter((tag) => !normalizedTags.includes(tag.toLocaleLowerCase()))
    .filter((tag) => !draft.trim() || tag.toLocaleLowerCase().includes(draft.trim().toLocaleLowerCase()))
    .slice(0, 6);
  const addTag = (value: string) => {
    const clean = value.trim().replace(/^,+|,+$/g, "");
    if (clean && !normalizedTags.includes(clean.toLocaleLowerCase())) onChange([...tags, clean]);
    setDraft("");
  };
  const handleChange = (value: string) => {
    if (!value.includes(",")) { setDraft(value); return; }
    const pieces = value.split(",");
    const completed = pieces.slice(0, -1).map((tag) => tag.trim()).filter(Boolean);
    const next = [...tags];
    completed.forEach((tag) => {
      if (!next.some((item) => item.toLocaleLowerCase() === tag.toLocaleLowerCase())) next.push(tag);
    });
    onChange(next);
    setDraft(pieces[pieces.length - 1] ?? "");
  };
  return <div className="field bug-tags-field">
    <span>Tags <InfoDot text="Use short labels that will help someone find similar reports, such as display, schedule, or crash. Type a comma after each tag to turn it into a label." /></span>
    <div className={`bug-tag-composer${focused ? " focused" : ""}`} onClick={() => inputRef.current?.focus()}>
      {tags.map((tag) => <button type="button" className="bug-tag-pill" key={tag} onClick={(event) => { event.stopPropagation(); onChange(tags.filter((item) => item !== tag)); }} title={`Remove ${tag}`}>{tag}<X size={12} /></button>)}
      <input
        ref={inputRef}
        value={draft}
        onFocus={() => setFocused(true)}
        onBlur={() => window.setTimeout(() => setFocused(false), 120)}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === "Tab") && draft.trim()) { event.preventDefault(); addTag(draft); }
          if (event.key === "Backspace" && !draft && tags.length) onChange(tags.slice(0, -1));
        }}
        placeholder={tags.length ? "Add another…" : "Type a tag, then a comma"}
        aria-label="Topic tags"
        aria-autocomplete="list"
        aria-expanded={focused && suggestions.length > 0}
      />
    </div>
    {focused && suggestions.length > 0 && <div className="bug-tag-suggestions" role="listbox" aria-label="Tag suggestions">
      <small>Are you thinking of…</small>
      {suggestions.map((tag) => <button type="button" role="option" key={tag} onMouseDown={(event) => event.preventDefault()} onClick={() => addTag(tag)}>{tag}</button>)}
    </div>}
    <small className="bug-tag-help">Separate tags with commas. Click a tag to remove it.</small>
  </div>;
}

function EvidenceViewer({ bugId, evidence, onClose }: { bugId: string; evidence: BugEvidence; onClose: () => void }) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [gifPlaying, setGifPlaying] = useState(true);
  const [frozenFrame, setFrozenFrame] = useState("");
  const [replay, setReplay] = useState(0);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const fileName = evidence.path?.split(/[\\/]/).pop() ?? evidence.name;
  const source = evidence.dataUrl ?? ""; const mime = evidence.mimeType ?? "";
  const isVideo = mime.startsWith("video/") || /\.(mov|mp4|mpeg|mpg|webm)$/i.test(fileName);
  const isGif = mime === "image/gif" || /\.gif$/i.test(fileName);
  const resetView = () => { setZoom(1); setOffset({ x: 0, y: 0 }); };
  const pauseGif = () => {
    const image = imageRef.current;
    if (!image) return;
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    canvas.getContext("2d")?.drawImage(image, 0, 0);
    setFrozenFrame(canvas.toDataURL("image/png"));
    setGifPlaying(false);
  };
  const playGif = () => { setGifPlaying(true); setFrozenFrame(""); setReplay(Date.now()); };
  return createPortal(<section className="evidence-viewer" role="dialog" aria-modal="true" aria-label={`Evidence ${fileName}`}>
    <header><div><strong>{fileName}</strong><small>{isVideo ? "Video evidence" : isGif ? "Animated GIF evidence" : "Image evidence"}</small></div><div className="evidence-viewer-controls"><button onClick={() => setZoom((value) => Math.max(.25, value - .25))} title="Zoom out">−</button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom((value) => Math.min(6, value + .25))} title="Zoom in">+</button><button onClick={resetView}>Reset</button>{isGif && <button onClick={gifPlaying ? pauseGif : playGif}>{gifPlaying ? "Pause" : "Play"}</button>}<button onClick={onClose} title="Close"><X size={17} /></button></div></header>
    <div className="evidence-stage" onWheel={(event) => { event.preventDefault(); setZoom((value) => Math.max(.25, Math.min(6, value + (event.deltaY < 0 ? .15 : -.15)))); }} onPointerDown={(event) => { drag.current = { x: event.clientX, y: event.clientY, left: offset.x, top: offset.y }; event.currentTarget.setPointerCapture(event.pointerId); }} onPointerMove={(event) => { if (drag.current) setOffset({ x: drag.current.left + event.clientX - drag.current.x, y: drag.current.top + event.clientY - drag.current.y }); }} onPointerUp={() => { drag.current = null; }}>
      <div style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}>{isVideo ? <video src={source} controls autoPlay /> : <img ref={imageRef} src={isGif && !gifPlaying ? frozenFrame : source} alt={fileName} draggable={false} />}</div>
    </div>
    <footer>Scroll to zoom · drag to pan · use the media controls for playback</footer>
  </section>, document.body);
}

function BugsView({ onNewBug, launcherVisible, onLauncherVisibleChange }: { onNewBug: (kind?: FeedbackKind) => void; launcherVisible: boolean; onLauncherVisibleChange: (visible: boolean) => void }) {
  const defaultStatusFilters: BugStatus[] = ["open", "assigned-to-codex", "in-progress", "ready-for-test"];
  const initialActiveUser = currentBugUser();
  const readViewPreferences = (user: string) => {
    try {
      const all = JSON.parse(localStorage.getItem(BUG_VIEW_PREFS_KEY) ?? "{}") as Record<string, { statuses?: BugStatus[]; groupByStatus?: boolean; collapsed?: Partial<Record<BugStatus, boolean>>; enteredBy?: string }>;
      return all[user] ?? {};
    } catch {
      return {};
    }
  };
  const initialPreferences = readViewPreferences(initialActiveUser);
  const [bugs, setBugs] = useState<BugRecord[]>([]);
  const [compact,setCompact]=useState(()=>matchMedia('(max-width:1000px), (max-height:650px)').matches)
  const selectedFromUrl=()=>readWebBugs().find(b=>b.bugId===location.hash.slice(1))??null
  const [selected,setSelected]=useState<BugRecord|null>(()=>selectedFromUrl()??(compact?null:readWebBugs()[0]??null))
  const [detailOpen,setDetailOpen]=useState(()=>!!selectedFromUrl())
  const opener=useRef<HTMLButtonElement|null>(null)
  const showDetail=compact&&detailOpen&&!!selected
  const [viewingEvidence, setViewingEvidence] = useState<BugEvidence | null>(null);
  const [listWidth, setListWidth] = useState(45);
  const [comment, setComment] = useState("");
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const splitDrag = useRef<{ startX: number; startWidth: number; containerWidth: number } | null>(null);
  const [sort, setSort] = useState<"newest" | "oldest" | "status">("newest");
  const [statusFilters, setStatusFilters] = useState<BugStatus[]>(initialPreferences.statuses ?? defaultStatusFilters);
  const [enteredByFilter, setEnteredByFilter] = useState(initialPreferences.enteredBy ?? "all");
  const [groupByStatus, setGroupByStatus] = useState(initialPreferences.groupByStatus ?? true);
  const [collapsedStatuses, setCollapsedStatuses] = useState<Partial<Record<BugStatus, boolean>>>(initialPreferences.collapsed ?? {});
  const [users, setUsers] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(BUG_USERS_KEY) ?? "[]") as string[];
      return Array.from(new Set([...DEFAULT_BUG_USERS, initialActiveUser, ...saved.filter(Boolean)]));
    } catch {
      return Array.from(new Set([...DEFAULT_BUG_USERS, initialActiveUser]));
    }
  });
  const [activeUser, setActiveUser] = useState(initialActiveUser);
  const preferencesUserRef = useRef(initialActiveUser);
  const [commentTab, setCommentTab] = useState<"user" | "ai">("user");
  const [message, setMessage] = useState("");
  useEffect(()=>{
    let live=true
    const check=async()=>{
      try{
        const rev=await (await fetch('/revision')).text()
        if(live&&Number(rev)>catalogue.revision){
          if(!document.querySelector('.bug-report-panel')&&!document.querySelector('.bug-detail:focus-within')&&!document.querySelector('[data-dirty]')){
            const data=await request()
            if(live&&data.revision>catalogue.revision){
              catalogue=data
              setBugs(data.bugs)
              setSelected(prev=>prev ? data.bugs.find(b=>b.bugId===prev.bugId)??null : null)
            }
          }else setMessage('New activity. Reload after preserving your edits.')
        }
      }catch{if(live)setMessage('Local tracker unavailable. Restart Wildbound Feedback.')}
    }
    const timer=setInterval(check,2500)
    return ()=>{live=false;clearInterval(timer)}
  },[])

  const [pendingBugDelete, setPendingBugDelete] = useState<BugRecord | null>(null);
  const load = useCallback(async () => {
    const local = readWebBugs();
    setBugs(local);
    const localReporters = local.map(bugEnteredBy).filter((user) => user !== UNATTRIBUTED_BUG_USER);
    const localRoster = Array.from(new Set([...readBugUsers(), ...localReporters]));
    if (localRoster.length !== readBugUsers().length) {
      localStorage.setItem(BUG_USERS_KEY, JSON.stringify(localRoster));
      setUsers((current) => Array.from(new Set([...current, ...localReporters])));
      notifyBugUsersUpdated(localReporters);
    }
      setMessage(local.length ? "Reports are saved on this device. Use Export all to share them." : "");
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { localStorage.setItem(BUG_USERS_KEY, JSON.stringify(users)); }, [users]);
  useEffect(() => { localStorage.setItem(ACTIVE_BUG_USER_KEY, activeUser); }, [activeUser]);
  useEffect(() => {
    const preferences = readViewPreferences(activeUser);
    preferencesUserRef.current = activeUser;
    setStatusFilters(preferences.statuses ?? defaultStatusFilters);
    setEnteredByFilter(preferences.enteredBy ?? "all");
    setGroupByStatus(preferences.groupByStatus ?? true);
    setCollapsedStatuses(preferences.collapsed ?? {});
  }, [activeUser]);
  useEffect(() => {
    if (preferencesUserRef.current !== activeUser) return;
    try {
      const all = JSON.parse(localStorage.getItem(BUG_VIEW_PREFS_KEY) ?? "{}") as Record<string, unknown>;
      all[activeUser] = { statuses: statusFilters, enteredBy: enteredByFilter, groupByStatus, collapsed: collapsedStatuses };
      localStorage.setItem(BUG_VIEW_PREFS_KEY, JSON.stringify(all));
    } catch { /* Preferences are optional; the catalogue remains usable without storage. */ }
  }, [activeUser, statusFilters, enteredByFilter, groupByStatus, collapsedStatuses]);
  useEffect(() => {
    const move = (event: PointerEvent) => {
      if (!splitDrag.current) return;
      const next = splitDrag.current.startWidth + ((event.clientX - splitDrag.current.startX) / splitDrag.current.containerWidth) * 100;
      setListWidth(Math.max(26, Math.min(68, next)));
    };
    const stop = () => {
      splitDrag.current = null;
      document.body.classList.remove("bugs-resizing");
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", stop);
    };
  }, []);
  const reporterUsers = useMemo(() => Array.from(new Set([...DEFAULT_BUG_USERS, ...users, ...bugs.map(bugEnteredBy)])).sort((a, b) => {
    if (a === UNATTRIBUTED_BUG_USER) return 1;
    if (b === UNATTRIBUTED_BUG_USER) return -1;
    return a.localeCompare(b);
  }), [bugs, users]);
  const [typeFilter,setTypeFilter]=useState("all")
  const visible = useMemo(() => bugs.filter((bug) =>
    (typeFilter==="all"||kindOf(bug)===typeFilter)&&
    (!statusFilters.length || statusFilters.includes(bug.status))
    && (enteredByFilter === "all" || bugEnteredBy(bug) === enteredByFilter)
  ).sort((a, b) => {
    if (sort === "status") return a.status.localeCompare(b.status);
    return sort === "oldest" ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt);
  }), [bugs, statusFilters, enteredByFilter, sort,typeFilter]);
  const toggleStatusFilter = (status: BugStatus) => {
    setStatusFilters((current) => current.includes(status) ? current.filter((value) => value !== status) : [...current, status]);
  };
  const statusOrder: BugStatus[] = ["open", "assigned-to-codex", "in-progress", "ready-for-test", "verified", "closed"];
  const statusLabel = (status: BugStatus) => status === "assigned-to-codex" ? "Assigned to Codex" : status.replace(/-/g, " ");
  function canLeave(){
    return !document.querySelector('.bug-detail[data-dirty]') || window.confirm('Discard unsaved changes to this report?')
  }
  function navigateTo(bug:BugRecord|null){
    setSelected(bug)
    setDetailOpen(!!bug)
    setReplyTo(null)
    setComment('')
    setCommentTab('user')
    setViewingEvidence(null)
    if(!bug)requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}))
  }
  function openReport(bug:BugRecord, button:HTMLButtonElement){
    if(selected?.bugId!==bug.bugId && !canLeave())return
    opener.current=button
    if(location.hash!=='#'+bug.bugId){
      const method=history.state?.report?'replaceState':'pushState'
      history[method]({report:true},'','#'+bug.bugId)
    }
    if(selected?.bugId===bug.bugId)setDetailOpen(true)
    else navigateTo(bug)
  }
  function closeReport(){
    if(history.state?.report)history.back()
    else if(canLeave()){
      history.replaceState(null,'',location.pathname)
      navigateTo(null)
    }
  }
  useEffect(()=>{
    const mq=matchMedia('(max-width:1000px), (max-height:650px)')
    const resize=()=>setCompact(mq.matches)
    mq.addEventListener('change',resize)
    return ()=>mq.removeEventListener('change',resize)
  },[])
  useEffect(()=>{
    const onHistory=()=>{
      if(!canLeave()){
        if(selected)history.pushState({report:true},'','#'+selected.bugId)
        return
      }
      navigateTo(selectedFromUrl())
    }
    const escape=(e:KeyboardEvent)=>{
      if(e.key==='Escape'&&selected&&!document.querySelector('[role="dialog"],[role="alertdialog"],dialog[open]'))closeReport()
    }
    window.addEventListener('popstate',onHistory)
    window.addEventListener('keydown',escape)
    return ()=>{
      window.removeEventListener('popstate',onHistory)
      window.removeEventListener('keydown',escape)
    }
  },[selected])
  useLayoutEffect(()=>{
    if(showDetail)document.querySelector<HTMLButtonElement>('.back-to-list')?.focus({preventScroll:true})
  },[showDetail,selected?.bugId])
  const renderBugRow = (bug: BugRecord) => <div className={selected?.bugId === bug.bugId ? "bug-row active" : "bug-row"} key={bug.bugId} onClick={event=>{
    if(!(event.target as Element).closest('button,select'))event.currentTarget.querySelector('button')?.click()
  }}><button type="button" className="bug-row-main" onClick={event=>openReport(bug,event.currentTarget)}><span className={`bug-status-dot ${bug.status}`} /><span><small><span className={"entry-type "+kindOf(bug)}>{kindLabels[kindOf(bug)]}</span>{displayBugId(bug.bugId)} · Entered by {bugEnteredBy(bug)}</small><strong>{bug.summary}</strong><em>{topicTags(bug).join(" · ") || "No tags"} · {bug.attachments.length} attachment{bug.attachments.length === 1 ? "" : "s"}</em></span></button><select className={`bug-row-status ${bug.status}`} aria-label={`Status for ${displayBugId(bug.bugId)}`} value={bug.status} onChange={(event) => void save({ ...bug, status: event.target.value as BugStatus })}><option value="open">Open</option><option value="assigned-to-codex">Assigned to Codex</option><option value="in-progress">In progress</option><option value="ready-for-test">Ready for test</option><option value="verified">Verified</option><option value="closed">Closed</option></select><ChevronRight size={17} /></div>;
  const save = async (bug: BugRecord) => {
    const now = new Date().toISOString();
    const previous = bugs.find((item) => item.bugId === bug.bugId);
    const statusChanged = previous && previous.status !== bug.status;
    const next = {
      ...bug,
      updatedAt: now,
      statusHistory: statusChanged
        ? [...(bug.statusHistory ?? previous.statusHistory ?? []), { at: now, author: activeUser, from: previous.status, to: bug.status, note: bug.status === "assigned-to-codex" ? "User approved this report for Codex review." : undefined }]
        : bug.statusHistory
    };
    try {
        await writeWebBugs(bugs.map((item) => item.bugId === next.bugId ? next : item));
      document.querySelector(".bug-detail")?.removeAttribute("data-dirty");setSelected(next); setMessage(`${next.bugId} updated`); await load();
    } catch (error) { setMessage(`Could not update entry: ${String(error)}`); }
  };
  const deleteBug = async (bug: BugRecord) => {
    try {
        const remaining = bugs.filter((item) => item.bugId !== bug.bugId);
        await writeWebBugs(remaining);
        setBugs(remaining);
      history.replaceState(null,"",location.pathname);navigateTo(null);
      setViewingEvidence(null);
      setMessage(`${bug.bugId} deleted`);
      await load();
    } catch (error) {
      setMessage(`Could not delete entry: ${String(error)}`);
    }
  };
  const exportAll = async () => {
    try {
        const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), aiGuide, bugs }, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob); const link = document.createElement("a");
        link.href = url; link.download = `standalone-feedback-bugs-${new Date().toISOString().slice(0, 10)}.json`; link.click();
        URL.revokeObjectURL(url); setMessage("Catalogue downloaded.");
    } catch (error) { setMessage(`Could not export entries: ${String(error)}`); }
  };
  const exportBugToCodex = async (bug: BugRecord) => {
    const evidence = (bug.evidence?.length ? bug.evidence.map((item) => item.path ?? item.name) : bug.attachments).map((item) => `- ${item}`).join("\n") || "- None attached";
    const work = (bug.agentWork ?? []).map((entry) => `- ${entry.at} — ${entry.author} (${entry.kind}): ${entry.note}`).join("\n") || "- No discussion or work recorded";
    const diagnosticJson = JSON.stringify(bug.diagnostics ?? {}, null, 2);
    const type=kindOf(bug)
    const report = `# Wildbound — ${kindLabels[type]}

${aiGuide}

## Entry

Reference: ${bug.bugId}
Type: ${kindLabels[type]}
Status: ${statusLabel(bug.status)}
Entered by: ${bugEnteredBy(bug)}
Created: ${bug.createdAt}
Updated: ${bug.updatedAt}
Tags: ${topicTags(bug).join(", ") || "None"}

## Summary
${bug.summary}

## ${detailLabels[type]}
${bug.details || "Not provided"}

${type==="bug"?`## Steps to reproduce
${bug.stepsToReproduce || "Not provided"}

## Expected result
${bug.expectedResult || "Not provided"}

## Actual result
${bug.actualResult || "Not provided"}

## Frequency and impact
- Frequency: ${bug.frequency || "Not provided"}
- Impact: ${bug.impact || "Not provided"}

`:""}## ${noteLabels[type]}
${bug.fixTips || "Not provided"}

## Evidence
${evidence}

## Discussion and prior work
${work}

## Diagnostics
\`\`\`json
${diagnosticJson}
\`\`\`

Follow the shared guide above for ${bug.bugId}.`;
    try {
      await navigator.clipboard.writeText(report);
      setMessage(`${bug.bugId} copied. Paste it into Codex to begin.`);
    } catch {
      const blob = new Blob([report], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${bug.bugId.toLowerCase()}-for-codex.md`;
      link.click();
      URL.revokeObjectURL(url);
      setMessage(`Clipboard access was unavailable, so ${bug.bugId} was downloaded for Codex.`);
    }
  };
  const counts = { open: bugs.filter((bug) => ["open","assigned-to-codex","in-progress"].includes(bug.status)).length, testing: bugs.filter((bug) => bug.status === "ready-for-test").length, closed: bugs.filter((bug) => bug.status === "closed" || bug.status === "verified").length };
  const addComment = () => {
    if (!selected || !comment.trim()) return;
    const parent = replyTo === null ? undefined : selected.agentWork?.[replyTo];
    setSelected({ ...selected, agentWork: [...(selected.agentWork ?? []), { at: new Date().toISOString(), author: activeUser, kind: "handoff", note: comment.trim(), replyTo: parent?.at }] });
    setComment("");
    setReplyTo(null);
    setCommentTab("user");
  };
  const isAiComment = (entry: AgentWorkEntry) => entry.kind !== "handoff" || /^(codex|ai|agent)\b/i.test(entry.author);
  const discussionEntries = (selected?.agentWork ?? [])
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => commentTab === "ai" ? isAiComment(entry) : !isAiComment(entry));
  return <section className={showDetail?"bugs-page reading-report":"bugs-page"}>
    <div inert={showDetail} className="bugs-toolbar">
      <div><h2>Wildbound · Tasks & feedback</h2><p>Local catalogue on this computer</p><button className="guide-link" onClick={()=>document.querySelector<HTMLDialogElement>("#ai-guide")?.showModal()}>AI guide · Choose a type before logging work</button><dialog id="ai-guide" aria-label="AI feedback guide"><form method="dialog"><button className="command-button secondary">Close guide</button></form><div>{aiGuide}</div></dialog></div>
      <div><label className="bug-launcher-toggle"><input type="checkbox" checked={launcherVisible} onChange={(event) => onLauncherVisibleChange(event.target.checked)} /><Bug size={14} /><span>Show catalogue shortcut</span></label><button className="command-button secondary" onClick={() => void exportAll()}><Download size={16} /> Export all</button><button className="command-button secondary" onClick={() => onNewBug("task")}>Add task</button><button className="command-button primary" onClick={() => onNewBug("feature")}><Plus size={16} /> Request a feature</button><button className="command-button primary" onClick={() => onNewBug("feedback")}><Plus size={16} /> Feedback</button><button className="command-button primary new-bug" onClick={() => onNewBug("bug")}><Plus size={16} /> Report bug</button></div>
    </div>
    <div inert={showDetail} className="bug-metrics"><article><Bug /><span><b>{counts.open}</b>Active</span></article><article><BadgeCheck /><span><b>{counts.testing}</b>Ready for test</span></article><article><CheckCircle2 /><span><b>{counts.closed}</b>Verified / closed</span></article></div>
    <div inert={showDetail} className="bugs-controls"><div className="bug-filter-pills" aria-label="Filter entries by status">{statusOrder.map((value) => <button className={statusFilters.includes(value) ? "active" : ""} aria-pressed={statusFilters.includes(value)} key={value} onClick={() => toggleStatusFilter(value)}>{statusLabel(value)}</button>)}<button className={!statusFilters.length ? "active" : ""} aria-pressed={!statusFilters.length} onClick={() => setStatusFilters([])}>All</button></div><div className="bugs-view-options"><label>Type <select aria-label="Filter by type" value={typeFilter} onChange={e=>setTypeFilter(e.target.value)}><option value="all">All types</option>{kinds.map(k=><option key={k} value={k}>{kindLabels[k]}</option>)}</select></label><label className="bug-entered-by-filter"><Users size={14} /><span>Entered by</span><select aria-label="Filter entries by entered by" value={enteredByFilter} onChange={(event) => setEnteredByFilter(event.target.value)}><option value="all">All users</option>{reporterUsers.map((user) => <option key={user} value={user}>{user}</option>)}</select></label><label className="bug-group-toggle"><input type="checkbox" checked={groupByStatus} onChange={(event) => setGroupByStatus(event.target.checked)} /><span>Separate by status</span></label><label>Sort <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="status">Status</option></select></label></div></div>
    <div className="bugs-layout" style={{ gridTemplateColumns: `${listWidth}fr 8px ${100 - listWidth}fr` }}>
      <div inert={showDetail} className="bug-list">{groupByStatus ? statusOrder.filter((status) => !statusFilters.length || statusFilters.includes(status)).map((status) => {
        const group = visible.filter((bug) => bug.status === status);
        if (!group.length) return null;
        const collapsed = collapsedStatuses[status] ?? false;
        return <section className={`bug-status-group ${collapsed ? "collapsed" : ""}`} key={status}><button type="button" className="bug-status-group-heading" aria-expanded={!collapsed} onClick={() => setCollapsedStatuses((current) => ({ ...current, [status]: !collapsed }))}><ChevronDown size={15} /><span>{statusLabel(status)}</span><b>{group.length}</b></button>{!collapsed && <div className="bug-status-group-items">{group.map(renderBugRow)}</div>}</section>;
      }) : visible.map(renderBugRow)}{!visible.length && <div className="bugs-empty"><Bug size={28} /><strong>No matching entries</strong><span>Check your filters or add an entry.</span></div>}</div>
      <div className="bugs-splitter" role="separator" aria-label="Resize list and selected entry" onPointerDown={(event) => {
        const container = event.currentTarget.parentElement;
        if (!container) return;
        splitDrag.current = { startX: event.clientX, startWidth: listWidth, containerWidth: container.getBoundingClientRect().width };
        document.body.classList.add("bugs-resizing");
        event.preventDefault();
      }}><GripVertical size={15} /></div>
      <aside hidden={compact&&!showDetail} key={selected?.bugId} onInput={e=>e.currentTarget.dataset.dirty="yes"} className="bug-detail">{selected ? <>
        <div className="bug-detail-scroll">
          <div className="bug-detail-head">{compact&&<button type="button" className="back-to-list" onClick={closeReport}>← Back to list</button>}<span>{kindLabels[kindOf(selected)]} · {displayBugId(selected.bugId)}</span><button className="icon-button" aria-label="Close report" onClick={closeReport}><X size={16} /></button></div>
          <label className="field"><span>Entry type</span><select value={kindOf(selected)} onChange={e=>setSelected({...selected,kind:e.target.value as FeedbackKind})}>{kinds.map(k=><option key={k} value={k}>{kindLabels[k]}</option>)}</select></label>
          <label className="field"><span>Entered by</span><select value={bugEnteredBy(selected)} onChange={(event) => setSelected({ ...selected, enteredBy: event.target.value })}>{reporterUsers.map((user) => <option key={user} value={user}>{user}</option>)}</select></label>
          <label className="field"><span>Summary</span><input value={selected.summary} onChange={(e) => setSelected({ ...selected, summary: e.target.value })} /></label>
          <label className="field"><span>{detailLabels[kindOf(selected)]}</span><textarea value={selected.details} onChange={(e) => setSelected({ ...selected, details: e.target.value })} /></label>
          <label className="field"><span>{noteLabels[kindOf(selected)]}</span><textarea placeholder={noteHints[kindOf(selected)]} value={selected.fixTips} onChange={(e) => setSelected({ ...selected, fixTips: e.target.value })} /></label>
          {kindOf(selected)==="bug"&&<>
            {(["stepsToReproduce","expectedResult","actualResult"] as const).map((key,i)=><label key={key} className="field"><span>{["Steps to reproduce","Expected result","Actual result"][i]}</span><textarea value={selected[key]??""} onChange={e=>setSelected({...selected,[key]:e.target.value})}/></label>)}
            <div className="two-col">
                        <label className="field"><span>How often</span><select value={selected.frequency??""} onChange={(event) => setSelected({...selected,frequency:event.target.value})}><option value="">Unknown</option><option value="every-time">Every time</option><option value="often">Often</option><option value="sometimes">Sometimes</option><option value="once">Only once</option></select></label>
          <label className="field"><span>Impact</span><select value={selected.impact??""} onChange={(event) => setSelected({...selected,impact:event.target.value})}><option value="">Unknown</option><option value="low">Minor inconvenience</option><option value="medium">Work is slowed down</option><option value="high">Cannot complete the task</option><option value="critical">Live display or data is at risk</option></select></label>
            </div>
          </>}
          <div className="bug-detail-evidence"><strong>Evidence</strong><div>{selected.evidence?.map((item, i) => {
            const imageSource = bugEvidenceImageSource(selected.bugId, item);
            return <button type="button" key={i} className={imageSource ? "evidence-thumbnail" : ""} onClick={() => setViewingEvidence(item)}>{imageSource ? <><img src={imageSource} alt="" /><span>{item.name}</span></> : <><ImageIcon size={15} /><span>{item.path ?? item.name}</span></>}</button>;
          })}{!selected.evidence?.length && selected.attachments.map((name) => <span key={name}><ImageIcon size={15} />{name}</span>)}</div></div>
          <div className="agent-work-log">
            <div className="bug-comment-tabs" role="tablist" aria-label="Bug discussion"><button type="button" role="tab" aria-selected={commentTab === "user"} className={commentTab === "user" ? "active" : ""} onClick={() => { setCommentTab("user"); setReplyTo(null); }}>User comments</button><button type="button" role="tab" aria-selected={commentTab === "ai"} className={commentTab === "ai" ? "active" : ""} onClick={() => { setCommentTab("ai"); setReplyTo(null); }}>AI comments</button></div>
            {discussionEntries.length ? discussionEntries.map(({ entry, index }) => {
              const isReply = Boolean(entry.replyTo) || /^Reply to [^:]+:\s*/i.test(entry.note);
              const note = entry.note.replace(/^Reply to [^:]+:\s*/i, "");
              return <article key={`${entry.at}-${index}`} className={`${replyTo === index ? "replying " : ""}${isReply ? "thread-reply" : ""}`.trim()}><header><b>{isReply ? "reply" : commentTab === "user" ? "comment" : entry.kind}</b><span>{entry.author === "You" ? "Felix" : entry.author} · {new Date(entry.at).toLocaleString()}</span></header><p>{note}</p><button type="button" className="work-log-reply" onClick={() => { setReplyTo(index); if (commentTab === "ai") setCommentTab("user"); }}><MessageSquare size={12} /> Reply</button></article>;
            }) : <small>No {commentTab === "user" ? "user comments" : "AI comments"} yet.</small>}
            {commentTab === "user" && <div className="bug-comment-composer">{replyTo !== null && <div className="reply-context">Replying to {selected.agentWork?.[replyTo]?.author}<button onClick={() => setReplyTo(null)}><X size={12} /></button></div>}<textarea value={comment} onChange={(event) => setComment(event.target.value)} placeholder={replyTo === null ? `Comment as ${activeUser}…` : `Reply as ${activeUser}…`} /><button type="button" className="command-button secondary compact" disabled={!comment.trim()} onClick={addComment}><Send size={14} /> {replyTo === null ? "Add comment" : "Reply"}</button></div>}
          </div>
          {!!selected.statusHistory?.length && <div className="bug-status-history"><strong>Status history</strong>{selected.statusHistory.map((entry, index) => <article key={`${entry.at}-${index}`}><span>{entry.from ? `${statusLabel(entry.from)} → ` : ""}{statusLabel(entry.to)}</span><small>{entry.author} · {new Date(entry.at).toLocaleString()}</small>{entry.note && <p>{entry.note}</p>}</article>)}</div>}
        </div>
        <footer className="bug-detail-actions"><button className="command-button danger" onClick={() => setPendingBugDelete(selected)}><Trash2 size={16} /> Delete entry</button><button className="command-button secondary" onClick={() => void exportBugToCodex(selected)}><ClipboardCopy size={16} /> Export to Codex</button><button className="command-button primary" onClick={() => void save(selected)}><Save size={16} /> Save changes</button></footer>
      </> : <div className="bugs-empty"><Pencil size={26} /><strong>Select an entry</strong><span>Open it here to edit details or move it to Ready for test.</span></div>}</aside>
    </div>
    {message && <div className="bugs-message">{message}</div>}
    {selected && viewingEvidence && <EvidenceViewer bugId={selected.bugId} evidence={viewingEvidence} onClose={() => setViewingEvidence(null)} />}
    {pendingBugDelete && <LanternConfirmDialog eyebrow="Permanent deletion" title={`Delete ${displayBugId(pendingBugDelete.bugId)} permanently?`} description={<><p><strong>{pendingBugDelete.summary}</strong></p><p>This removes the report and its attachments from this computer. This action cannot be undone.</p></>} confirmLabel="Delete entry" onCancel={() => setPendingBugDelete(null)} onConfirm={() => { const bug = pendingBugDelete; setPendingBugDelete(null); void deleteBug(bug); }} />}
  </section>;
}

const clientEvents: string[] = [];
if (typeof window !== "undefined") {
  window.addEventListener("error", (event) => clientEvents.push(`${new Date().toISOString()} ERROR ${event.message} @ ${event.filename}:${event.lineno}`));
  window.addEventListener("unhandledrejection", (event) => clientEvents.push(`${new Date().toISOString()} REJECTION ${String(event.reason)}`));
}
function getRecentClientEvents() { return clientEvents.slice(-100); }
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
}

import {createRoot} from "react-dom/client"
import {LanternConfirmDialog} from "./LanternDialog"
import "./catalogue.css"
import "./preview.css"
const empty:BugAttachment[]=[]
const state={recognitionSettings:{appearance:"dark",tags:["navigation","display","accessibility"]}}
function Preview(){
 const [kind,open]=useState(location.hash==="#report"?"bug":null)
 useEffect(()=>{if(location.hash==="#report")history.replaceState(null,"","/")},[])
 const [generation,refresh]=useState(0)
 const [bugLauncherVisible,show]=useState(localStorage.getItem("preview-show")!=="false")
 const [bugLauncherPosition,setBugLauncherPosition]=useState(()=>readBugLauncherPosition(currentBugUser()))
 const bugLauncherDrag=useRef(null), suppressBugLauncherClick=useRef(false)
 const openBugReport=(type="bug")=>open(type)
  const moveBugLauncher = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = bugLauncherDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const x = Math.max(8, Math.min(window.innerWidth - 50, drag.originX + event.clientX - drag.startX));
    const y = Math.max(8, Math.min(window.innerHeight - 50, drag.originY + event.clientY - drag.startY));
    if (Math.abs(event.clientX - drag.startX) > 3 || Math.abs(event.clientY - drag.startY) > 3) drag.moved = true;
    setBugLauncherPosition({ x, y });
    if (drag.moved) writeBugLauncherPosition(currentBugUser(), { x, y });
  };
  const finishBugLauncherDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = bugLauncherDrag.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    bugLauncherDrag.current = null;
    event.currentTarget.releasePointerCapture(event.pointerId);
    suppressBugLauncherClick.current = drag.moved;
  };
return <><BugsView key={generation} onNewBug={openBugReport} launcherVisible={bugLauncherVisible} onLauncherVisibleChange={v=>{show(v);localStorage.setItem("preview-show",String(v))}}/>
      {bugLauncherVisible && <button className="bug-report-fab" style={{ left: bugLauncherPosition.x, top: bugLauncherPosition.y }}
        onPointerDown={(event) => { bugLauncherDrag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: bugLauncherPosition.x, originY: bugLauncherPosition.y, moved: false }; event.currentTarget.setPointerCapture(event.pointerId); }}
        onPointerMove={moveBugLauncher}
        onPointerUp={finishBugLauncherDrag}
        onClick={() => { if (suppressBugLauncherClick.current) { suppressBugLauncherClick.current = false; return; } void openBugReport(); }}
        title="Drag to move · Click to report a bug" aria-label="Report a bug"><Bug size={19} /></button>}
{kind && <BugReportPanel kind={kind} initialAttachments={empty} captureStatus="Wildbound · Saved on this computer" state={state} view={window.wildbound?.screen||"Catalogue"} onSaved={()=>refresh(generation+1)} onClose={()=>open(null)}/>}</>
}

const root=document.getElementById('root')
request().then(data=>{
 catalogue=data
 createRoot(root).render(<Preview/>)
}).catch(e=>{root.textContent="Cannot open Wildbound catalogue. "+e.message})
