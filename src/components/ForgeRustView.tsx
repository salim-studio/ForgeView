import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import { ForgeProject, GameEngine, Language } from '../types/forge';
import { downloadRustForgeZip, generateRustForgeProject } from '../utils/rustForgeGenerator';
import {
  downloadUnityForgeZip,
  generateUnityForgeProject,
  type GeneratedFile,
} from '../utils/unityForgeGenerator';
import { downloadUnrealForgeZip, generateUnrealForgeProject } from '../utils/unrealForgeGenerator';

const RUST_KW = new Set([
  'pub', 'struct', 'enum', 'impl', 'fn', 'let', 'mut', 'if', 'else', 'for', 'in', 'match', 'use', 'mod', 'const', 'self', 'Self', 'true', 'false', 'Some', 'None', 'Vec', 'String', 'f32', 'i32', 'bool', 'continue',
]);

const CSHARP_KW = new Set([
  'using', 'namespace', 'public', 'private', 'protected', 'static', 'class', 'struct', 'void', 'return', 'new', 'var', 'if', 'else', 'switch', 'case', 'break', 'foreach', 'for', 'in', 'continue', 'true', 'false', 'null', 'string', 'float', 'int', 'bool', 'readonly', 'const', 'override', 'out',
]);

const CPP_KW = new Set([
  'class', 'struct', 'public', 'private', 'protected', 'static', 'const', 'auto', 'void', 'return', 'if', 'else', 'for', 'continue', 'true', 'false', 'nullptr', 'bool', 'float', 'int32', 'override', 'virtual', 'this', 'new',
]);

function highlightCode(line: string, lang: GeneratedFile['language']): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//')) return <span className="text-[#6B7280]">{line}</span>;
  if (
    (lang === 'rust' && trimmed.startsWith('#[')) ||
    (lang === 'cpp' && trimmed.startsWith('#')) ||
    (lang === 'csharp' && (trimmed.startsWith('[') || trimmed.startsWith('#')))
  ) {
    return <span className="text-[#2563EB]">{line}</span>;
  }

  const kw = lang === 'rust' ? RUST_KW : lang === 'csharp' ? CSHARP_KW : CPP_KW;
  const parts = line.split(/(\s+|[{}()[\].,;:<>!=+\-*/&|"]+)/);
  let inStr = false;
  return parts.map((p, i) => {
    if (!p) return null;
    const q = (p.match(/"/g) || []).length;
    if (inStr || p.startsWith('"')) {
      const node = <span key={i} className="text-[#047857]">{p}</span>;
      if (q % 2 === 1) inStr = !inStr;
      return node;
    }
    if (kw.has(p)) return <span key={i} className="text-[#B45309] font-medium">{p}</span>;
    if (/^\d+(\.\d+)?f?$/.test(p)) return <span key={i} className="text-[#7C3AED]">{p}</span>;
    return <span key={i}>{p}</span>;
  });
}

interface EngineMeta {
  id: GameEngine;
  name: string;
  langLabel: string;
  version: string;
  defaultFile: string;
  downloadLabel: string;
  downloadLabelAr: string;
  runHint: string;
  runHintAr: string;
  command: string;
  accent: string;
}

const ENGINE_META: EngineMeta[] = [
  {
    id: 'rust',
    name: 'Rust / Bevy',
    langLabel: 'Rust · Cargo',
    version: 'Bevy 0.14',
    defaultFile: 'src/scene.rs',
    downloadLabel: 'Download Cargo Project (.zip)',
    downloadLabelAr: 'تحميل مشروع Rust/Bevy (.zip)',
    runHint: 'Extract the archive and run locally:',
    runHintAr: 'فك الضغط وشغّل المشروع محلياً:',
    command: 'cargo run --release',
    accent: '#D97706',
  },
  {
    id: 'unity',
    name: 'Unity Engine',
    langLabel: 'C# · URP',
    version: 'Unity 6',
    defaultFile: 'Assets/Scripts/ForgeSceneLoader.cs',
    downloadLabel: 'Download Unity Project (.zip)',
    downloadLabelAr: 'تحميل مشروع Unity (.zip)',
    runHint: 'Open in Unity Hub, then run from the top menu:',
    runHintAr: 'افتح المشروع في Unity Hub ثم اختر من القائمة:',
    command: 'ForgeView -> Build Scene Now',
    accent: '#111827',
  },
  {
    id: 'unreal',
    name: 'Unreal Engine',
    langLabel: 'C++ · UProject',
    version: 'UE 5.4',
    defaultFile: 'ForgeGameMode.cpp',
    downloadLabel: 'Download Unreal Project (.zip)',
    downloadLabelAr: 'تحميل مشروع Unreal Engine (.zip)',
    runHint: 'Right-click the .uproject file, generate IDE files, then build:',
    runHintAr: 'انقر بزر الفأرة الأيمن على ملف .uproject ثم ابنِ المشروع:',
    command: 'Generate Project Files -> Build & Play',
    accent: '#2563EB',
  },
];

export async function downloadForEngine(project: ForgeProject, engine: GameEngine): Promise<void> {
  if (engine === 'unity') return downloadUnityForgeZip(project);
  if (engine === 'unreal') return downloadUnrealForgeZip(project);
  return downloadRustForgeZip(project);
}

interface ForgeRustViewProps {
  project: ForgeProject;
  engine: GameEngine;
  language: Language;
  onEngineChange: (engine: GameEngine) => void;
}

export function ForgeRustView({
  project,
  engine,
  language,
  onEngineChange,
}: ForgeRustViewProps) {
  const isAr = language === 'ar';
  const meta = ENGINE_META.find((m) => m.id === engine) ?? ENGINE_META[0];

  const files: GeneratedFile[] = useMemo(() => {
    if (engine === 'unity') return generateUnityForgeProject(project);
    if (engine === 'unreal') return generateUnrealForgeProject(project);
    return generateRustForgeProject(project) as GeneratedFile[];
  }, [project, engine]);

  const [selectedPath, setSelectedPath] = useState(meta.defaultFile);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const match =
      files.find((f) => f.path === meta.defaultFile || f.path.endsWith(`/${meta.defaultFile}`)) ??
      files[0];
    if (match) {
      setSelectedPath(match.path);
      setCopied(false);
    }
  }, [engine, meta.defaultFile, files]);

  const active = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(active.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadForEngine(project, engine);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#111827] tracking-tight">
            {isAr ? 'تصدير اللعبة للمحركات' : 'Game Engine Export'}
          </h1>
          <p className="text-sm text-[#5B6472]">
            {isAr
              ? `توليد مشروع كامل متزامن يضم ${project.entities.length} عنصراً و${project.materials.length} ماتريال و${project.logicRules.length} قاعدة منطقية.`
              : `Live-generated project containing ${project.entities.length} scene entities, ${project.materials.length} PBR materials, and ${project.logicRules.length} visual logic rules.`}
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          <span>
            {downloading
              ? isAr
                ? 'جاري التجهيز...'
                : 'Packaging...'
              : isAr
                ? meta.downloadLabelAr
                : meta.downloadLabel}
          </span>
        </button>
      </div>

      {/* 3-Engine Selector */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {ENGINE_META.map((item) => {
          const activeEngine = item.id === engine;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onEngineChange(item.id)}
              className={`text-left rtl:text-right rounded-xl border px-4 py-3.5 transition-all cursor-pointer ${
                activeEngine
                  ? 'bg-white border-[#2563EB] shadow-sm ring-1 ring-[#2563EB]/20'
                  : 'bg-white/80 border-[#E2E5EA] hover:border-[#C5CCD6] hover:bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.accent }}
                  />
                  <span className="font-display font-semibold text-sm text-[#111827] truncate">
                    {item.name}
                  </span>
                </div>
                <span className="font-code text-[11px] font-medium text-[#5B6472] shrink-0">
                  {item.version}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[#6B7280]">
                <span>{item.langLabel}</span>
                {activeEngine && (
                  <span className="font-medium text-[#2563EB]">
                    {isAr ? 'مُحدد' : 'Active'}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#374151]">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#2563EB] shrink-0" />
          <span>{isAr ? meta.runHintAr : meta.runHint}</span>
        </div>
        <code
          dir="ltr"
          className="font-code px-2.5 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[#111827]"
        >
          {meta.command}
        </code>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <aside className="lg:col-span-4 xl:col-span-3 rounded-xl bg-white border border-[#E2E5EA] p-3 space-y-1 max-h-[640px] overflow-auto">
          <div className="px-2.5 py-1.5 text-xs font-semibold text-[#5B6472]">
            {isAr ? 'ملفات المشروع' : 'Project Files'}
          </div>
          {files.map((f) => {
            const isSel = f.path === active.path;
            return (
              <button
                key={f.path}
                type="button"
                onClick={() => {
                  setSelectedPath(f.path);
                  setCopied(false);
                }}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${
                  isSel
                    ? 'bg-[#EFF6FF] border border-[#BFDBFE] text-[#111827]'
                    : 'border border-transparent text-[#374151] hover:bg-[#F4F5F7]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span dir="ltr" className="font-code text-xs font-medium truncate">
                    {f.path}
                  </span>
                  <FileCode2 className="w-3.5 h-3.5 text-[#5B6472] shrink-0" />
                </div>
                <div className="text-[11px] text-[#6B7280] mt-0.5 truncate">{f.summary}</div>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 rounded-xl bg-white border border-[#E2E5EA] overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div dir="ltr" className="font-code text-sm font-semibold text-[#111827] truncate">
                {active.path}
              </div>
              <div className="text-xs text-[#5B6472] truncate">{active.summary}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{isAr ? 'نسخ' : 'Copy'}</span>
                </>
              )}
            </button>
          </div>
          <div
            dir="ltr"
            className="flex-1 overflow-auto p-4 font-code text-xs sm:text-[13px] leading-6 text-[#1F2937] max-h-[600px] bg-[#FCFDFF]"
          >
            <table className="w-full border-collapse">
              <tbody>
                {active.content.split('\n').map((line, i) => (
                  <tr key={i} className="hover:bg-[#F0F4FA]">
                    <td className="select-none text-right pr-4 pl-1 text-[#9CA3AF] align-top w-10 tabular-nums">
                      {i + 1}
                    </td>
                    <td className="whitespace-pre align-top">
                      {active.language === 'rust' ||
                      active.language === 'csharp' ||
                      active.language === 'cpp'
                        ? highlightCode(line, active.language)
                        : line}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
