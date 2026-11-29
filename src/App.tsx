import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Play } from 'lucide-react';
import { SLIDES } from './data/slidesData';
import { SlideCanvas } from './components/SlideCanvas';
import { PresentationExportPanel } from './components/PresentationExportPanel';

export function App() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const stagePointerStart = useRef<{ x: number; y: number } | null>(null);
  const currentSlide = SLIDES[currentIndex];

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(Math.max(0, Math.min(SLIDES.length - 1, index)));
  }, []);

  const previousSlide = useCallback(() => {
    setCurrentIndex((index) => Math.max(0, index - 1));
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentIndex((index) => Math.min(SLIDES.length - 1, index + 1));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      const isPresentationStage = Boolean(target?.closest('#presentation-stage'));
      if (target?.closest('button, a, input, select, textarea, summary, [contenteditable="true"]')) return;

      if (event.key === 'ArrowRight' || event.key === 'PageDown' || event.key === ' ' || (isPresentationStage && event.key === 'Enter')) {
        event.preventDefault();
        nextSlide();
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
        event.preventDefault();
        previousSlide();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextSlide, previousSlide]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    const stage = document.getElementById('presentation-stage');
    if (!stage) return;
    if (!document.fullscreenElement) {
      await stage.requestFullscreen().catch(() => undefined);
    } else {
      await document.exitFullscreen().catch(() => undefined);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-hidden bg-[#06111d] text-slate-100 selection:bg-cyan-200/25">
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(22,78,99,0.24),transparent_48%),radial-gradient(ellipse_at_100%_100%,rgba(180,111,32,0.09),transparent_42%)]" />
      <header className="relative z-10 border-b border-white/10 bg-[#071522]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          <a
            href="#presentation"
            onClick={(event) => {
              event.preventDefault();
              goToSlide(0);
            }}
            className="flex min-w-0 items-center gap-3"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-200/20 bg-cyan-300/[0.08] text-cyan-100">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-100/75">Photochemistry · MPhil seminar</span>
              <span className="mt-0.5 block truncate text-sm font-semibold tracking-tight text-white sm:text-base">Energetics of Photochemical Reactions</span>
            </span>
          </a>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">Click controlled</span>
            <span className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">Offline ready</span>
          </div>
        </div>
      </header>

      <main id="presentation" className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-3 py-5 sm:gap-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-200/75">Interactive cinema deck · 22 scenes</p>
            <h1 className="mt-1 text-lg font-semibold tracking-tight text-white sm:text-xl">Saba Noor <span className="font-normal text-slate-500">/ MPhil Physical Chemistry</span></h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">Supervisor: Sir Touqeer Ahmad</p>
          </div>
          <p className="rounded-full border border-white/10 bg-white/[0.035] px-3.5 py-2 text-xs font-mono-tech font-semibold tabular-nums text-slate-200 sm:text-sm">
            {String(currentSlide.id).padStart(2, '0')} <span className="px-1 text-slate-500">/</span> {String(SLIDES.length).padStart(2, '0')}
          </p>
        </div>

        <section aria-label="Presentation slides" className="mx-auto w-full max-w-[1120px]">
          <div
            id="presentation-stage"
            role="group"
            tabIndex={0}
            aria-label={`Slide ${currentSlide.id}: ${currentSlide.title}. Click to advance or use the arrow keys.`}
            aria-keyshortcuts="ArrowLeft ArrowRight PageUp PageDown Space Enter"
            aria-describedby="stage-instructions"
            aria-live="polite"
            onPointerDown={(event) => {
              if (event.button === 0) stagePointerStart.current = { x: event.clientX, y: event.clientY };
            }}
            onPointerUp={() => window.setTimeout(() => { stagePointerStart.current = null; }, 0)}
            onClick={(event) => {
              const start = stagePointerStart.current;
              stagePointerStart.current = null;
              if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
              nextSlide();
            }}
            className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-[#07111e] shadow-[0_28px_90px_-34px_rgba(34,211,238,0.22)] outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-200/70 ${isFullscreen ? 'flex h-screen items-center justify-center rounded-none p-4 sm:p-8' : ''}`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentSlide.id}
                initial={{ opacity: 0, x: currentSlide.transition === 'push' || currentSlide.transition === 'cover' ? 22 : 0, y: 8, scale: 0.994 }}
                animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                exit={{ opacity: 0, x: currentSlide.transition === 'push' || currentSlide.transition === 'cover' ? -18 : 0, y: -5, scale: 0.997 }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                className="w-full"
              >
                <SlideCanvas slide={currentSlide} />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 sm:mt-4">
            <button
              type="button"
              onClick={previousSlide}
              disabled={currentIndex === 0}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35 sm:px-4 sm:text-sm"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 sm:text-sm">
              <span className="hidden sm:inline">Click stage · Use arrow keys</span>
              <span className="sm:hidden">Click or arrows</span>
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit full screen' : 'Enter full screen'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 transition-colors hover:bg-white/[0.09] hover:text-white"
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={nextSlide}
              disabled={currentIndex === SLIDES.length - 1}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-cyan-200/20 bg-cyan-300/[0.1] px-3 text-xs font-semibold text-cyan-50 transition-colors hover:bg-cyan-300/[0.17] disabled:cursor-not-allowed disabled:opacity-35 sm:px-4 sm:text-sm"
            >
              Next slide
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-amber-300 transition-[width] duration-500 ease-out"
              style={{ width: `${((currentIndex + 1) / SLIDES.length) * 100}%` }}
            />
          </div>

          <details className="mt-5 rounded-xl border border-white/10 bg-[#0a1827]/90">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-slate-200 marker:hidden">
              Browse scenes <span className="ml-1 text-xs font-normal text-slate-500">({SLIDES.length})</span>
            </summary>
            <nav aria-label="Choose a slide" className="grid max-h-72 grid-cols-1 gap-1 overflow-y-auto border-t border-white/8 p-2 sm:grid-cols-2 lg:grid-cols-3">
              {SLIDES.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-current={index === currentIndex ? 'step' : undefined}
                  onClick={() => goToSlide(index)}
                  className={`flex min-w-0 items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    index === currentIndex ? 'bg-cyan-200/10 text-cyan-50' : 'text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
                  }`}
                >
                  <span className="font-mono text-xs tabular-nums text-slate-400">{String(slide.id).padStart(2, '0')}</span>
                  <span className="truncate text-xs font-medium">{slide.title}</span>
                </button>
              ))}
            </nav>
          </details>

          <details className="mt-3 rounded-xl border border-white/10 bg-[#0a1827]/75">
            <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-slate-200 marker:hidden">
              Presenter notes <span className="ml-1 text-xs font-normal text-slate-500">· {String(currentSlide.id).padStart(2, '0')}</span>
            </summary>
            <p className="border-t border-white/8 px-4 py-3 text-sm leading-relaxed text-slate-400">{currentSlide.presenterNote}</p>
          </details>

          <div id="stage-instructions" className="mt-3 text-center text-[11px] text-slate-500">
            Click the slide or press ← / → · Space advances when focused · No auto-advance
          </div>

          <div className="mt-6">
            <PresentationExportPanel />
          </div>
        </section>

      </main>
      </div>
    </MotionConfig>
  );
}

export default App;
