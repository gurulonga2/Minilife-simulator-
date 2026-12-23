import React, { useState, useRef, useEffect } from 'react';
import {
  Brush,
  Eraser,
  Trash2,
  Download,
  Square,
  Circle,
  Triangle,
  Type,
  Bold,
  Italic,
  Underline,
  Plus,
  Play,
  ChevronLeft,
  ChevronRight,
  FileText,
  Presentation,
  Palette,
  PenTool,
} from 'lucide-react';

const PAINT_CANVAS_KEY = 'comp_paint_canvas_v1';

// ==========================================
// 1. PAINT APP (Interactive Canvas Drawing)
// ==========================================
export const PaintApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [color, setColor] = useState('#111827');
  const [size, setSize] = useState(5);
  const [isEraser, setIsEraser] = useState(false);

  const colors = [
    '#111827',
    '#ef4444',
    '#f59e0b',
    '#10b981',
    '#3b82f6',
    '#8b5cf6',
    '#ec4899',
    '#ffffff',
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    try {
      const saved = localStorage.getItem(PAINT_CANVAS_KEY);
      if (saved) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
        img.src = saved;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      localStorage.setItem(PAINT_CANVAS_KEY, canvas.toDataURL('image/png'));
    } catch {
      // ignore quota errors
    }
  };

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = e.currentTarget.width / rect.width;
    const scaleY = e.currentTarget.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getPos(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getPos(e);
    ctx.strokeStyle = isEraser ? '#ffffff' : color;
    ctx.lineWidth = isEraser ? size * 2.5 : size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleUp = () => {
    if (drawingRef.current) {
      drawingRef.current = false;
      persistCanvas();
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    persistCanvas();
  };

  const exportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `paint-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div id="sys_app_paint" className="flex flex-col h-full bg-zinc-100 text-zinc-900 select-none">
      <div className="px-3 py-2 bg-white border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-pink-600" />
          <span className="text-xs font-bold">Paint Studio</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsEraser(false)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              !isEraser ? 'bg-blue-600 text-white' : 'bg-zinc-200 text-zinc-700'
            }`}
          >
            <Brush className="w-3.5 h-3.5" /> Brush
          </button>
          <button
            type="button"
            onClick={() => setIsEraser(true)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
              isEraser ? 'bg-blue-600 text-white' : 'bg-zinc-200 text-zinc-700'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" /> Erase
          </button>
          <input
            type="range"
            min={2}
            max={24}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="w-20 accent-blue-600"
            aria-label="Brush size"
          />
        </div>

        <div className="flex items-center gap-1">
          {colors.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                setColor(c);
                setIsEraser(false);
              }}
              className={`w-5 h-5 rounded-full border cursor-pointer ${
                color === c && !isEraser ? 'ring-2 ring-blue-500 border-white' : 'border-zinc-300'
              }`}
              style={{ backgroundColor: c }}
              aria-label={`Select color ${c}`}
            />
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={clearCanvas}
            className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear
          </button>
          <button
            type="button"
            onClick={exportPng}
            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Save PNG
          </button>
        </div>
      </div>

      <div className="flex-1 p-3 flex items-center justify-center overflow-hidden bg-zinc-200/70">
        <canvas
          ref={canvasRef}
          width={920}
          height={520}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
          className="w-full h-full bg-white rounded-xl shadow-md border border-zinc-300 cursor-crosshair touch-none"
        />
      </div>
    </div>
  );
};

// ==========================================
// 2. CORELDRAW APP (Vector Layout Studio)
// ==========================================
interface VectorShape {
  id: string;
  kind: 'rect' | 'circle' | 'triangle' | 'text';
  x: number;
  y: number;
  color: string;
  label?: string;
}

const CORELDRAW_SHAPES_KEY = 'comp_coreldraw_shapes_v1';
const DEFAULT_COREL_SHAPES: VectorShape[] = [
  { id: 'v1', kind: 'rect', x: 80, y: 70, color: '#10b981' },
  { id: 'v2', kind: 'circle', x: 240, y: 120, color: '#3b82f6' },
];

export const CorelDrawApp: React.FC = () => {
  const [shapes, setShapes] = useState<VectorShape[]>(() => {
    try {
      const saved = localStorage.getItem(CORELDRAW_SHAPES_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore parse errors
    }
    return DEFAULT_COREL_SHAPES;
  });
  const [selectedColor, setSelectedColor] = useState('#10b981');
  const [selectedId, setSelectedId] = useState<string | null>(() => shapes[0]?.id || null);
  const [textDraft, setTextDraft] = useState('Brand Banner');

  useEffect(() => {
    try {
      localStorage.setItem(CORELDRAW_SHAPES_KEY, JSON.stringify(shapes));
    } catch {
      // ignore quota errors
    }
  }, [shapes]);

  const addShape = (kind: VectorShape['kind']) => {
    const id = 'v_' + Date.now();
    const next: VectorShape = {
      id,
      kind,
      x: 60 + Math.floor(Math.random() * 280),
      y: 40 + Math.floor(Math.random() * 180),
      color: selectedColor,
      label: kind === 'text' ? textDraft || 'Text' : undefined,
    };
    setShapes((prev) => [...prev, next]);
    setSelectedId(id);
  };

  const nudgeSelected = (dx: number, dy: number) => {
    if (!selectedId) return;
    setShapes((prev) =>
      prev.map((s) => (s.id === selectedId ? { ...s, x: Math.max(0, s.x + dx), y: Math.max(0, s.y + dy) } : s))
    );
  };

  const exportSvg = () => {
    const elements = shapes
      .map((s) => {
        if (s.kind === 'rect') return `<rect x="${s.x}" y="${s.y}" width="110" height="72" rx="10" fill="${s.color}" />`;
        if (s.kind === 'circle') return `<circle cx="${s.x + 48}" cy="${s.y + 48}" r="48" fill="${s.color}" />`;
        if (s.kind === 'triangle') return `<polygon points="${s.x + 50},${s.y} ${s.x + 100},${s.y + 88} ${s.x},${s.y + 88}" fill="${s.color}" />`;
        return `<text x="${s.x}" y="${s.y + 28}" font-size="24" font-weight="bold" fill="${s.color}">${(s.label || 'Text').replace(/[<>&]/g, '')}</text>`;
      })
      .join('\n');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440"><rect width="800" height="440" fill="#ffffff"/>${elements}</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coreldraw-vector-${Date.now()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="sys_app_coreldraw" className="flex flex-col h-full bg-zinc-900 text-zinc-100 select-none">
      <div className="px-3 py-2 bg-zinc-800 border-b border-zinc-700 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <PenTool className="w-4 h-4 text-emerald-400" />
          <span className="text-xs font-bold">CorelDRAW Vector Studio</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => addShape('rect')} className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-[11px] flex items-center gap-1 cursor-pointer">
            <Square className="w-3.5 h-3.5" /> Rect
          </button>
          <button type="button" onClick={() => addShape('circle')} className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-[11px] flex items-center gap-1 cursor-pointer">
            <Circle className="w-3.5 h-3.5" /> Circle
          </button>
          <button type="button" onClick={() => addShape('triangle')} className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-[11px] flex items-center gap-1 cursor-pointer">
            <Triangle className="w-3.5 h-3.5" /> Tri
          </button>
          <input
            type="text"
            value={textDraft}
            onChange={(e) => setTextDraft(e.target.value)}
            className="w-24 px-2 py-0.5 rounded bg-zinc-950 border border-zinc-600 text-[11px]"
            placeholder="Text"
          />
          <button type="button" onClick={() => addShape('text')} className="px-2 py-1 rounded bg-zinc-700 hover:bg-zinc-600 text-[11px] flex items-center gap-1 cursor-pointer">
            <Type className="w-3.5 h-3.5" /> Text
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input type="color" value={selectedColor} onChange={(e) => setSelectedColor(e.target.value)} className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent" aria-label="Shape color" />
          <button type="button" onClick={() => setShapes([])} className="px-2 py-1 rounded bg-rose-600/80 hover:bg-rose-500 text-[11px] font-semibold cursor-pointer">
            Clear
          </button>
          <button type="button" onClick={exportSvg} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[11px] font-semibold flex items-center gap-1 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export SVG
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-14 bg-zinc-800/80 border-r border-zinc-700 p-1.5 flex flex-col items-center gap-1.5 text-[10px]">
          <span className="text-zinc-400 font-bold uppercase text-[8px]">Move</span>
          <button type="button" onClick={() => nudgeSelected(0, -16)} className="w-8 h-7 rounded bg-zinc-700 hover:bg-zinc-600 cursor-pointer">↑</button>
          <div className="flex gap-1">
            <button type="button" onClick={() => nudgeSelected(-16, 0)} className="w-6 h-6 rounded bg-zinc-700 hover:bg-zinc-600 cursor-pointer">←</button>
            <button type="button" onClick={() => nudgeSelected(16, 0)} className="w-6 h-6 rounded bg-zinc-700 hover:bg-zinc-600 cursor-pointer">→</button>
          </div>
          <button type="button" onClick={() => nudgeSelected(0, 16)} className="w-8 h-7 rounded bg-zinc-700 hover:bg-zinc-600 cursor-pointer">↓</button>
        </div>

        <div className="flex-1 p-4 flex items-center justify-center bg-zinc-950/60 overflow-hidden">
          <div className="relative w-full h-full bg-white rounded-xl shadow-xl overflow-hidden border border-zinc-700">
            {shapes.map((s) => (
              <div
                key={s.id}
                onClick={() => setSelectedId(s.id)}
                style={{ left: s.x, top: s.y }}
                className={`absolute cursor-pointer transition ${
                  selectedId === s.id ? 'ring-2 ring-emerald-500 ring-offset-2' : ''
                }`}
              >
                {s.kind === 'rect' && (
                  <div className="w-24 h-16 rounded-lg" style={{ backgroundColor: s.color }} />
                )}
                {s.kind === 'circle' && (
                  <div className="w-20 h-20 rounded-full" style={{ backgroundColor: s.color }} />
                )}
                {s.kind === 'triangle' && (
                  <svg width="88" height="76" viewBox="0 0 100 88">
                    <polygon points="50,0 100,88 0,88" fill={s.color} />
                  </svg>
                )}
                {s.kind === 'text' && (
                  <span className="text-xl font-black whitespace-nowrap px-1" style={{ color: s.color }}>
                    {s.label}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

// ==========================================
// 3. WORD APP (Document Editor with Auto-Save)
// ==========================================
const WORD_DOC_KEY = 'computer_system_word_doc_v1';

export const WordApp: React.FC = () => {
  const [title, setTitle] = useState(() => localStorage.getItem(WORD_DOC_KEY + '_title') || 'Untitled Document');
  const [body, setBody] = useState(
    () =>
      localStorage.getItem(WORD_DOC_KEY) ||
      'Start typing your document here. Changes save automatically on this system.'
  );
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);

  useEffect(() => {
    localStorage.setItem(WORD_DOC_KEY + '_title', title);
  }, [title]);

  useEffect(() => {
    localStorage.setItem(WORD_DOC_KEY, body);
  }, [body]);

  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;

  const downloadDoc = () => {
    const blob = new Blob([`${title}\n\n${body}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/\s+/g, '_') || 'document'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="sys_app_word" className="flex flex-col h-full bg-[#edf2f7] text-zinc-900">
      <div className="px-3 py-2 bg-[#1d4ed8] text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 shrink-0" />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-white/15 px-2 py-0.5 rounded text-xs font-semibold text-white placeholder-white/70 focus:outline-none focus:bg-white/25 min-w-[140px]"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setBold((v) => !v)} className={`p-1.5 rounded cursor-pointer ${bold ? 'bg-white text-blue-700' : 'bg-white/15 hover:bg-white/25'}`} aria-label="Bold"><Bold className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setItalic((v) => !v)} className={`p-1.5 rounded cursor-pointer ${italic ? 'bg-white text-blue-700' : 'bg-white/15 hover:bg-white/25'}`} aria-label="Italic"><Italic className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => setUnderline((v) => !v)} className={`p-1.5 rounded cursor-pointer ${underline ? 'bg-white text-blue-700' : 'bg-white/15 hover:bg-white/25'}`} aria-label="Underline"><Underline className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={downloadDoc} className="px-2.5 py-1 rounded bg-white text-blue-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto flex justify-center">
        <div className="w-full max-w-[680px] bg-white shadow-md rounded-lg border border-zinc-200 p-6 flex flex-col">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            className={`w-full flex-1 resize-none focus:outline-none text-sm leading-relaxed text-zinc-800 ${
              bold ? 'font-bold' : ''
            } ${italic ? 'italic' : ''} ${underline ? 'underline' : ''}`}
            placeholder="Write your document..."
          />
        </div>
      </div>

      <div className="px-4 py-1.5 bg-white border-t border-zinc-200 flex items-center justify-between text-[10px] text-zinc-500 font-medium shrink-0">
        <span>Saved automatically</span>
        <span>{wordCount} {wordCount === 1 ? 'word' : 'words'} · {body.length} chars</span>
      </div>
    </div>
  );
};

// ==========================================
// 4. POWERPOINT APP (Slide Deck Builder & Present)
// ==========================================
interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  theme: string;
}

const SLIDE_THEMES = [
  'linear-gradient(135deg, #0f172a 0%, #1e40af 100%)',
  'linear-gradient(135deg, #7c2d12 0%, #ea580c 100%)',
  'linear-gradient(135deg, #064e3b 0%, #059669 100%)',
  'linear-gradient(135deg, #4c1d95 0%, #9333ea 100%)',
];

export const PowerPointApp: React.FC = () => {
  const [slides, setSlides] = useState<SlideItem[]>([
    {
      id: 's1',
      title: 'Welcome Presentation',
      subtitle: 'Click below to edit slide content or start slideshow',
      theme: SLIDE_THEMES[0],
    },
    {
      id: 's2',
      title: 'Key Highlights',
      subtitle: '• Fast Intel Core Performance\n• Full Desktop Experience',
      theme: SLIDE_THEMES[1],
    },
  ]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [presenting, setPresenting] = useState(false);

  const active = slides[activeIdx] || slides[0];

  const updateActive = (patch: Partial<SlideItem>) => {
    setSlides((prev) => prev.map((s, i) => (i === activeIdx ? { ...s, ...patch } : s)));
  };

  const addSlide = () => {
    const next: SlideItem = {
      id: 's_' + Date.now(),
      title: `Slide ${slides.length + 1}`,
      subtitle: 'Add bullet points or speaker notes here.',
      theme: SLIDE_THEMES[slides.length % SLIDE_THEMES.length],
    };
    setSlides((prev) => [...prev, next]);
    setActiveIdx(slides.length);
  };

  if (presenting && active) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center p-8 text-white relative select-none"
        style={{ background: active.theme }}
      >
        <h1 className="text-3xl font-black tracking-tight text-center mb-4">{active.title}</h1>
        <p className="text-base text-white/90 text-center whitespace-pre-line max-w-xl leading-relaxed">
          {active.subtitle}
        </p>
        <div className="absolute bottom-4 inset-x-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
            className="px-3 py-1.5 rounded-full bg-black/40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Prev
          </button>
          <button
            type="button"
            onClick={() => setPresenting(false)}
            className="px-4 py-1.5 rounded-full bg-white text-zinc-900 text-xs font-bold cursor-pointer"
          >
            Exit Slideshow ({activeIdx + 1}/{slides.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveIdx((i) => Math.min(slides.length - 1, i + 1))}
            className="px-3 py-1.5 rounded-full bg-black/40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="sys_app_powerpoint" className="flex flex-col h-full bg-zinc-100 text-zinc-900">
      <div className="px-3 py-2 bg-[#c2410c] text-white flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Presentation className="w-4 h-4" />
          <span className="text-xs font-bold">PowerPoint</span>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={addSlide} className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer">
            <Plus className="w-3.5 h-3.5" /> New Slide
          </button>
          <button type="button" onClick={() => setPresenting(true)} className="px-2.5 py-1 rounded bg-white text-orange-700 font-bold text-[11px] flex items-center gap-1 cursor-pointer">
            <Play className="w-3.5 h-3.5" /> Present
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-32 bg-zinc-200/80 border-r border-zinc-300 p-2 space-y-2 overflow-y-auto shrink-0">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              style={{ background: s.theme }}
              className={`w-full h-16 rounded-lg p-1.5 text-left text-white transition cursor-pointer ${
                idx === activeIdx ? 'ring-2 ring-orange-500 ring-offset-1' : 'opacity-80 hover:opacity-100'
              }`}
            >
              <span className="text-[7px] opacity-75 block">#{idx + 1}</span>
              <span className="text-[9px] font-bold line-clamp-2 leading-tight">{s.title}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 p-4 flex flex-col gap-3 overflow-y-auto">
          {active && (
            <>
              <div
                className="w-full flex-1 min-h-[180px] rounded-xl shadow-md p-6 flex flex-col justify-center items-center text-white gap-3"
                style={{ background: active.theme }}
              >
                <input
                  type="text"
                  value={active.title}
                  onChange={(e) => updateActive({ title: e.target.value })}
                  className="w-full text-center text-2xl font-black bg-transparent focus:outline-none focus:bg-white/10 rounded px-2 py-1"
                />
                <textarea
                  value={active.subtitle}
                  onChange={(e) => updateActive({ subtitle: e.target.value })}
                  rows={3}
                  className="w-full max-w-md text-center text-sm bg-transparent focus:outline-none focus:bg-white/10 rounded px-2 py-1 resize-none"
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold text-zinc-600">Theme:</span>
                  {SLIDE_THEMES.map((t, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => updateActive({ theme: t })}
                      style={{ background: t }}
                      className={`w-6 h-6 rounded-full cursor-pointer ${active.theme === t ? 'ring-2 ring-orange-500 ring-offset-1' : ''}`}
                      aria-label={`Slide theme ${i + 1}`}
                    />
                  ))}
                </div>
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSlides((prev) => prev.filter((_, i) => i !== activeIdx));
                      setActiveIdx((i) => Math.max(0, i - 1));
                    }}
                    className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
                  >
                    Delete Slide
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
