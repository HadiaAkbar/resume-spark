import { useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { ArrowUpRight, Check, Clipboard, FileText, History, Loader2, LogIn, RefreshCw, Sparkles, Target, WandSparkles } from "lucide-react";

type Feedback = {
  overallScore: number;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  sectionSuggestions: Array<{ section: string; priority: "high" | "medium" | "low"; observation: string; suggestion: string; example: string }>;
  jobMatch: { alignmentScore: number; summary: string; keywordGaps: string[]; matchedKeywords: string[] } | null;
};

type Rewrite = { rewrittenText: string; rationale: string };

const sampleResume = `MAYA CHEN
Product Designer · maya.chen@email.com · linkedin.com/in/mayachen

EXPERIENCE
Product Designer, Northstar Labs — 2022–Present
• Worked with engineers and PMs to improve the mobile dashboard.
• Created prototypes and ran user interviews for new features.
• Helped launch a redesigned onboarding flow.

UX Designer, Field Notes Studio — 2020–2022
• Designed web experiences for early-stage technology companies.
• Maintained a shared component library and design guidelines.

EDUCATION
BFA, Interaction Design — California College of the Arts`;

function ScoreRing({ score, label }: { score: number; label: string }) {
  return <div className="score-ring" style={{ "--score": `${score * 3.6}deg` } as React.CSSProperties}>
    <div className="score-ring__inner"><strong>{score}</strong><span>{label}</span></div>
  </div>;
}

export default function Home() {
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [resumeText, setResumeText] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [rewrite, setRewrite] = useState<Rewrite | null>(null);
  const [activeRewrite, setActiveRewrite] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const analyze = trpc.resume.analyze.useMutation();
  const rewriteMutation = trpc.resume.rewrite.useMutation();
  const history = trpc.resume.history.useQuery(undefined, { enabled: isAuthenticated });

  const wordCount = useMemo(() => resumeText.trim() ? resumeText.trim().split(/\s+/).length : 0, [resumeText]);

  function handleAnalyze() {
    if (!isAuthenticated) { startLogin(); return; }
    analyze.mutate({ resumeText, jobDescription }, {
      onSuccess: result => { setFeedback(result); setRewrite(null); setActiveRewrite(null); toast.success("Your resume review is ready"); history.refetch(); },
      onError: error => toast.error(error.message || "We couldn't analyze that resume yet."),
    });
  }

  function handleRewrite(section: string, originalText: string, context: string) {
    if (!isAuthenticated) { startLogin(); return; }
    setActiveRewrite(section);
    rewriteMutation.mutate({ section, originalText, context }, {
      onSuccess: result => { setRewrite(result); setActiveRewrite(null); },
      onError: error => { setActiveRewrite(null); toast.error(error.message || "Rewrite unavailable right now."); },
    });
  }

  function loadHistory(item: { resumeText: string; jobDescription: string | null; feedbackJson: string }) {
    setResumeText(item.resumeText);
    setJobDescription(item.jobDescription || "");
    setFeedback(JSON.parse(item.feedbackJson) as Feedback);
    window.scrollTo({ top: 360, behavior: "smooth" });
  }

  async function copyRewrite() {
    if (!rewrite) return;
    try {
      await navigator.clipboard.writeText(rewrite.rewrittenText);
      setCopied(true); toast.success("Rewrite copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copy was blocked. Select the rewrite and copy it manually.");
    }
  }

  return <div className="min-h-screen overflow-hidden bg-[#eef1f3] text-[#16191c]">
    <div className="shape shape-blue" /><div className="shape shape-pink" />
    <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-7 lg:px-10">
      <a href="#top" className="flex items-center gap-3 text-sm font-black tracking-[-0.02em]"><span className="brand-mark"><Sparkles size={15} /></span> RESUME SPARK</a>
      <div className="flex items-center gap-3 text-xs font-semibold tracking-wide text-[#697279]">
        <a href="#how-it-works" className="hidden transition-colors hover:text-[#16191c] sm:block">How it works</a>
        {authLoading ? <Loader2 className="animate-spin" size={16} /> : user ? <span className="rounded-full bg-white/70 px-3 py-2">{user.name || "Signed in"}</span> : <Button variant="ghost" size="sm" onClick={startLogin}><LogIn size={15} /> Sign in</Button>}
      </div>
    </header>

    <main id="top" className="relative z-10 mx-auto max-w-7xl px-6 pb-20 lg:px-10">
      <section className="grid items-end gap-12 pb-20 pt-16 lg:grid-cols-[1.12fr_.88fr] lg:gap-20 lg:pt-24">
        <div className="max-w-3xl"><p className="eyebrow"><span /> AI resume coaching, without the guesswork</p><h1 className="mt-7 max-w-3xl text-5xl font-black leading-[.96] tracking-[-0.065em] sm:text-7xl">Make your next application <em>land better.</em></h1><p className="mt-7 max-w-xl text-lg leading-8 text-[#667077]">Resume Spark turns a dense draft into clear, candid next steps — with the exact edits, keywords, and rewrites that move your application forward.</p><div className="mt-9 flex flex-wrap items-center gap-4"><a href="#workspace"><Button className="h-12 rounded-full bg-[#171a1d] px-6 text-sm font-bold text-white shadow-xl shadow-slate-900/10 hover:bg-[#343a40]">Review my resume <ArrowUpRight size={17} /></Button></a><span className="text-xs font-semibold text-[#7a848b]">Structured feedback · 2 min read</span></div></div>
        <div className="relative ml-auto w-full max-w-md"><div className="paper-card rotate-2 p-7"><div className="mb-10 flex items-center justify-between"><span className="text-[10px] font-black tracking-[.18em] text-[#8b949a]">RESUME SPARK / 01</span><span className="h-3 w-3 rounded-full bg-[#f3b7c6]" /></div><div className="h-3 w-3/5 rounded bg-[#181b1d]" /><div className="mt-3 h-2 w-4/5 rounded bg-[#d5dbde]" /><div className="mt-10 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-[#d9ecf6] p-4"><span className="text-3xl font-black">82</span><span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-[#57717d]">clarity score</span></div><div className="rounded-2xl bg-[#f7d9e0] p-4"><span className="text-3xl font-black">+14</span><span className="mt-1 block text-[10px] font-bold uppercase tracking-wider text-[#8c5c68]">match lift</span></div></div><div className="mt-10 space-y-3"><div className="h-2 w-full rounded bg-[#e4e7e8]" /><div className="h-2 w-5/6 rounded bg-[#e4e7e8]" /><div className="h-2 w-2/3 rounded bg-[#e4e7e8]" /></div></div><div className="absolute -bottom-7 -left-8 flex items-center gap-2 rounded-full bg-white px-4 py-3 text-xs font-bold shadow-lg shadow-slate-900/10"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#d9ecf6]"><Check size={14} /></span> Clearer. Stronger. Yours.</div></div>
      </section>

      <section id="workspace" className="scroll-mt-8 rounded-[2rem] bg-[#fafbfb] p-5 shadow-[0_24px_80px_rgba(60,74,84,.10)] sm:p-8 lg:p-10"><div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p className="eyebrow"><span /> The workspace</p><h2 className="mt-3 text-3xl font-black tracking-[-0.045em]">Bring your draft. We’ll bring the signal.</h2></div><div className="text-right text-xs font-semibold text-[#849097]">{wordCount} words · your draft stays yours</div></div><div className="grid gap-5 lg:grid-cols-2"><div className="rounded-3xl border border-[#dce1e3] bg-white p-5"><div className="mb-3 flex items-center justify-between"><label htmlFor="resume" className="text-sm font-black">Your resume</label><button className="text-xs font-bold text-[#68808d] hover:text-[#16191c]" onClick={() => setResumeText(sampleResume)}>Use sample</button></div><Textarea id="resume" value={resumeText} onChange={e => setResumeText(e.target.value)} placeholder="Paste your resume here…" className="min-h-[330px] resize-none border-0 bg-[#f4f6f6] p-5 text-sm leading-7 shadow-none focus-visible:ring-2 focus-visible:ring-[#b9dceb]" /><p className="mt-3 text-xs leading-5 text-[#8a949a]">Tip: include your experience, projects, skills, and education. No formatting required.</p></div><div className="rounded-3xl border border-[#dce1e3] bg-white p-5"><div className="mb-3 flex items-center justify-between"><label htmlFor="job" className="text-sm font-black">Target role <span className="font-normal text-[#8a949a]">(optional)</span></label><Target size={17} className="text-[#8a949a]" /></div><Textarea id="job" value={jobDescription} onChange={e => setJobDescription(e.target.value)} placeholder="Paste a job description to unlock keyword gaps and role alignment…" className="min-h-[180px] resize-none border-0 bg-[#f4f6f6] p-5 text-sm leading-7 shadow-none focus-visible:ring-2 focus-visible:ring-[#efd0d8]" /><div className="mt-5 rounded-2xl bg-[#f9e8ec] p-4 text-xs leading-5 text-[#815a65]"><strong className="block text-[#704855]">Optional, but useful.</strong> We’ll compare your language to the role and surface the keywords you can credibly add.</div><Button onClick={handleAnalyze} disabled={analyze.isPending || resumeText.trim().length < 80} className="mt-5 h-12 w-full rounded-full bg-[#171a1d] font-bold text-white hover:bg-[#343a40]">{analyze.isPending ? <><Loader2 className="animate-spin" /> Reading your draft…</> : <><Sparkles size={17} /> Analyze my resume</>}</Button>{!isAuthenticated && <p className="mt-3 text-center text-[11px] font-semibold text-[#8a949a]">Sign in is required to save your private feedback history.</p>}</div></div></section>

      {feedback && <section className="animate-in fade-in slide-in-from-bottom-3 duration-500 pt-20"><div className="mb-8 flex items-end justify-between gap-4"><div><p className="eyebrow"><span /> Your feedback</p><h2 className="mt-3 text-4xl font-black tracking-[-0.055em]">A clearer path forward.</h2></div><button onClick={() => setFeedback(null)} className="hidden items-center gap-2 text-xs font-bold text-[#7e898f] hover:text-[#16191c] sm:flex"><RefreshCw size={14} /> Start over</button></div><div className="grid gap-5 lg:grid-cols-[.75fr_1.25fr]"><Card className="rounded-3xl border-0 bg-[#171a1d] text-white shadow-xl shadow-slate-900/10"><CardContent className="flex h-full flex-col justify-between p-7"><div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#a8b4ba]">Overall score</p><div className="mt-8 flex items-center gap-5"><ScoreRing score={feedback.overallScore} label="/ 100" /><div><p className="text-lg font-bold">Good foundation.</p><p className="mt-1 text-sm leading-6 text-[#abb6bb]">Your next gains are in specificity and evidence.</p></div></div></div><p className="mt-10 border-t border-white/10 pt-5 text-sm leading-6 text-[#c7d0d4]">{feedback.summary}</p></CardContent></Card><div className="grid gap-5 sm:grid-cols-2"><Card className="rounded-3xl border-0 bg-[#d9ecf6] shadow-none"><CardHeader><CardTitle className="text-base font-black">Key strengths</CardTitle></CardHeader><CardContent><ul className="space-y-3 text-sm leading-6 text-[#45616d]">{feedback.strengths.slice(0, 4).map(item => <li key={item} className="flex gap-2"><Check className="mt-1 shrink-0 text-[#668e9d]" size={15} />{item}</li>)}</ul></CardContent></Card><Card className="rounded-3xl border-0 bg-[#f7d9e0] shadow-none"><CardHeader><CardTitle className="text-base font-black">Areas to improve</CardTitle></CardHeader><CardContent><ul className="space-y-3 text-sm leading-6 text-[#805b66]">{feedback.weaknesses.slice(0, 4).map(item => <li key={item} className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c68a9a]" />{item}</li>)}</ul></CardContent></Card></div></div>
        {feedback.jobMatch && <Card className="mt-5 rounded-3xl border border-[#dce1e3] bg-white shadow-none"><CardContent className="grid gap-6 p-7 md:grid-cols-[.6fr_1.4fr] md:items-center"><div className="flex items-center gap-5"><ScoreRing score={feedback.jobMatch.alignmentScore} label="match" /><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#8a949a]">Role alignment</p><p className="mt-2 text-sm leading-6 text-[#566168]">{feedback.jobMatch.summary}</p></div></div><div className="grid gap-5 sm:grid-cols-2"><div><p className="mb-3 text-xs font-black uppercase tracking-wider text-[#7d888e]">Keyword gaps</p><div className="flex flex-wrap gap-2">{feedback.jobMatch.keywordGaps.slice(0, 8).map(k => <Badge key={k} variant="outline" className="border-[#efc3ce] bg-[#fff8f9] text-[#925968]">{k}</Badge>)}</div></div><div><p className="mb-3 text-xs font-black uppercase tracking-wider text-[#7d888e]">Already matched</p><div className="flex flex-wrap gap-2">{feedback.jobMatch.matchedKeywords.slice(0, 8).map(k => <Badge key={k} variant="outline" className="border-[#c7e2ed] bg-[#f5fbfd] text-[#5b7b88]">{k}</Badge>)}</div></div></div></CardContent></Card>}
        <div className="mt-5 grid gap-5">{feedback.sectionSuggestions.map((item, index) => <Card key={`${item.section}-${index}`} className="rounded-3xl border border-[#dce1e3] bg-white shadow-none"><CardContent className="p-6 sm:p-7"><div className="flex flex-col gap-5 md:flex-row md:justify-between"><div className="max-w-2xl"><div className="mb-3 flex items-center gap-3"><h3 className="text-lg font-black">{item.section}</h3><Badge className={item.priority === "high" ? "bg-[#f7d9e0] text-[#895866]" : "bg-[#edf1f2] text-[#68757b]"}>{item.priority} priority</Badge></div><p className="text-sm leading-6 text-[#6b767c]"><strong className="text-[#343a3e]">What we see:</strong> {item.observation}</p><p className="mt-2 text-sm leading-6 text-[#343a3e]"><strong>Next move:</strong> {item.suggestion}</p></div><Button variant="outline" className="h-10 shrink-0 rounded-full border-[#cfd8dc] font-bold" disabled={activeRewrite === item.section} onClick={() => handleRewrite(item.section, item.example || item.observation, resumeText)}>{activeRewrite === item.section ? <Loader2 className="animate-spin" size={15} /> : <WandSparkles size={15} />} Rewrite this</Button></div><div className="mt-5 rounded-2xl bg-[#f4f6f6] p-4 text-sm leading-6 text-[#4f5a60]"><span className="mb-1 block text-[10px] font-black uppercase tracking-[.16em] text-[#8b969c]">Suggested language</span>{item.example}</div></CardContent></Card>)}</div></section>}

      {rewrite && <section className="pt-8"><Card className="rounded-3xl border-0 bg-[#d9ecf6] shadow-none"><CardContent className="p-7"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start"><div><p className="eyebrow text-[#5c7c88]"><span className="bg-[#7ba8b8]" /> Copyable rewrite</p><h3 className="mt-3 text-2xl font-black tracking-[-0.04em]">Sharper language, same story.</h3></div><Button onClick={copyRewrite} className="rounded-full bg-[#171a1d] font-bold text-white hover:bg-[#343a40]">{copied ? <Check size={15} /> : <Clipboard size={15} />} {copied ? "Copied" : "Copy rewrite"}</Button></div><p className="mt-6 rounded-2xl bg-white/70 p-5 text-base font-semibold leading-7 text-[#31464e]">{rewrite.rewrittenText}</p><p className="mt-4 text-xs leading-5 text-[#58717a]"><strong>Why it works:</strong> {rewrite.rationale}</p></CardContent></Card></section>}

      <section id="how-it-works" className="grid gap-8 py-24 sm:grid-cols-3"><div><span className="step-num">01</span><h3 className="mt-4 text-lg font-black">Paste your draft</h3><p className="mt-2 text-sm leading-6 text-[#747f85]">Start with what you have. Plain text is enough.</p></div><div><span className="step-num">02</span><h3 className="mt-4 text-lg font-black">Get the signal</h3><p className="mt-2 text-sm leading-6 text-[#747f85]">A structured review separates strengths from the edits that matter most.</p></div><div><span className="step-num">03</span><h3 className="mt-4 text-lg font-black">Make it yours</h3><p className="mt-2 text-sm leading-6 text-[#747f85]">Copy a rewrite, keep the truth, and submit with more confidence.</p></div></section>

      {isAuthenticated && <section className="border-t border-[#d7dddf] pt-10"><div className="mb-5 flex items-center gap-3"><History size={18} /><h2 className="text-xl font-black tracking-[-0.03em]">Recent reviews</h2></div>{history.isLoading ? <div className="flex items-center gap-2 text-sm text-[#7f8b91]"><Loader2 className="animate-spin" size={15} /> Loading your private history…</div> : history.error ? <div className="rounded-2xl border border-[#efc3ce] bg-[#fff8f9] p-4 text-sm text-[#925968]">We couldn’t load your history. Refresh the page and try again.</div> : history.data?.length ? <div className="grid gap-3 md:grid-cols-2">{history.data.map(item => <button key={item.id} onClick={() => loadHistory(item)} className="rounded-2xl border border-[#dce1e3] bg-white p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-sm font-bold"><FileText size={15} className="text-[#7895a0]" />{item.resumeSnippet.slice(0, 62)}{item.resumeSnippet.length > 62 ? "…" : ""}</span><span className="text-[10px] font-bold uppercase tracking-wider text-[#9aa4a9]">{new Date(item.createdAt).toLocaleDateString()}</span></div><p className="mt-2 text-xs text-[#849097]">{item.jobDescription ? "Role match included" : "General review"}</p></button>)}</div> : <p className="text-sm text-[#7f8b91]">Your next review will appear here.</p>}</section>}
    </main><footer className="relative z-10 mx-auto flex max-w-7xl items-center justify-between border-t border-[#d7dddf] px-6 py-7 text-xs font-semibold text-[#879197] lg:px-10"><span>Resume Spark</span><span>Built for better next steps.</span></footer>
  </div>;
}
