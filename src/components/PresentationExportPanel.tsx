import { useEffect, useMemo, useRef, useState } from 'react';
import { Film, FileDown, LoaderCircle, MonitorPlay, Settings2, X } from 'lucide-react';
import { SLIDES } from '../data/slidesData';
import type { TransitionKind } from '../data/slidesData';

type ExportFormat = 'ppsx' | 'pptx';
type TempoPreset = 'cinematic' | 'balanced' | 'brisk';
type TransitionPreset = 'fade' | 'push' | 'auto';
type ActiveExport = ExportFormat | 'video' | null;

const TEMPO_OPTIONS: Record<TempoPreset, { label: string; multiplier: number; detail: string }> = {
  cinematic: { label: 'Cinematic', multiplier: 1.15, detail: 'Relaxed reveals and longer scene holds' },
  balanced: { label: 'Balanced', multiplier: 1, detail: 'A natural pace for a live seminar' },
  brisk: { label: 'Brisk', multiplier: 0.85, detail: 'A concise, faster walkthrough' },
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.round(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

export function PresentationExportPanel() {
  const [tempo, setTempo] = useState<TempoPreset>('cinematic');
  const [transition, setTransition] = useState<TransitionPreset>('fade');
  const [resolution, setResolution] = useState<'1080p' | '720p'>('1080p');
  const [activeExport, setActiveExport] = useState<ActiveExport>(null);
  const [videoProgress, setVideoProgress] = useState<{ percent: number; slideIndex: number } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const videoController = useRef<AbortController | null>(null);
  const selectedTempo = TEMPO_OPTIONS[tempo];
  const transitionOverride: 'auto' | TransitionKind = transition;
  const estimatedVideoDuration = useMemo(
    () => SLIDES.reduce((total, slide) => total + slide.durationSec, 0) * selectedTempo.multiplier,
    [selectedTempo.multiplier]
  );
  const isExporting = activeExport !== null;

  useEffect(() => () => videoController.current?.abort(), []);

  const exportPowerPoint = async (format: ExportFormat) => {
    setActiveExport(format);
    setStatus(null);
    try {
      const { buildPpsxUint8Array } = await import('../lib/ppsxBuilder');
      const bytes = await buildPpsxUint8Array({
        format,
        clickToReveal: true,
        loopShow: false,
        paceMultiplier: selectedTempo.multiplier,
        transitionOverride,
      });
      const mimeType = format === 'ppsx'
        ? 'application/vnd.openxmlformats-officedocument.presentationml.slideshow'
        : 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      const filename = `Energetics_of_Photochemical_Reactions_MPhil_${tempo}.${format}`;
      downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: mimeType }), filename);
      setStatus(format === 'ppsx'
        ? 'Slideshow downloaded. It opens in presentation mode and advances only when you click.'
        : 'Editable PowerPoint downloaded. Start the slide show in PowerPoint; reveals remain click-controlled.');
    } catch (error) {
      setStatus(error instanceof Error ? `PowerPoint export failed: ${error.message}` : 'PowerPoint export failed.');
    } finally {
      setActiveExport(null);
    }
  };

  const exportVideo = async () => {
    const controller = new AbortController();
    videoController.current = controller;
    setActiveExport('video');
    setVideoProgress({ percent: 0, slideIndex: 1 });
    setStatus(null);
    try {
      const { exportPresentationVideo } = await import('../lib/videoExporter');
      const result = await exportPresentationVideo({
        paceMultiplier: selectedTempo.multiplier,
        transitionOverride,
        resolution,
        fps: 24,
        signal: controller.signal,
        onProgress: (percent, slideIndex) => setVideoProgress({ percent, slideIndex }),
      });
      downloadBlob(result.blob, result.filename);
      setStatus(`Video downloaded · ${resolution} · ${formatDuration(result.durationSec)} runtime.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to render the video.';
      setStatus(message === 'Video export cancelled.' ? 'Video render cancelled.' : `Video export failed: ${message}`);
    } finally {
      videoController.current = null;
      setActiveExport(null);
      setVideoProgress(null);
    }
  };

  const selectClassName = 'mt-2 h-11 w-full rounded-lg border border-white/10 bg-[#0a1929] px-3 text-sm text-slate-100 outline-none transition focus:border-cyan-300/60 focus:ring-2 focus:ring-cyan-300/15';
  const exportButtonClassName = 'group flex min-h-[126px] w-full flex-col items-start justify-between rounded-xl border p-4 text-left transition hover:-translate-y-0.5 hover:bg-white/[0.07] disabled:cursor-wait disabled:opacity-55';

  return (
    <section aria-labelledby="export-panel-title" className="rounded-2xl border border-white/10 bg-[#0a1827]/90 p-4 shadow-[0_24px_90px_-50px_rgba(34,211,238,0.28)] sm:p-6">
      <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-200/80">
            <Settings2 className="h-3.5 w-3.5" aria-hidden="true" /> Export suite
          </p>
          <h2 id="export-panel-title" className="mt-2 text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Take the presentation with you
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-400">
            Choose a click-controlled PowerPoint for the laptop, an editable deck, or a self-playing video.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5">No slide auto-advance</span>
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5">Offline-ready files</span>
        </div>
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-[0.84fr_1.16fr]">
        <div className="rounded-xl border border-white/8 bg-[#071320] p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white">Motion settings</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <label className="block text-xs font-medium text-slate-300">
              Animation pace
              <select aria-label="Animation pace" className={selectClassName} value={tempo} onChange={(event) => setTempo(event.target.value as TempoPreset)}>
                {Object.entries(TEMPO_OPTIONS).map(([value, option]) => (
                  <option key={value} value={value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-300">
              Slide transition
              <select aria-label="Slide transition" className={selectClassName} value={transition} onChange={(event) => setTransition(event.target.value as TransitionPreset)}>
                <option value="fade">Cinematic crossfade</option>
                <option value="auto">Original slide mix</option>
                <option value="push">Smooth slide push</option>
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-300 sm:col-span-2 xl:col-span-1 2xl:col-span-2">
              Video resolution
              <select aria-label="Video resolution" className={selectClassName} value={resolution} onChange={(event) => setResolution(event.target.value as '1080p' | '720p')}>
                <option value="1080p">1080p · Full HD</option>
                <option value="720p">720p · Smaller file</option>
              </select>
            </label>
          </div>
          <div className="mt-4 rounded-lg border border-cyan-200/10 bg-cyan-200/[0.04] px-3.5 py-3">
            <p className="text-xs font-medium text-cyan-100">{selectedTempo.label} · {selectedTempo.multiplier.toFixed(2)}×</p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{selectedTempo.detail}. Estimated video length: {formatDuration(estimatedVideoDuration)}.</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <button type="button" onClick={() => exportPowerPoint('ppsx')} disabled={isExporting} className={`${exportButtonClassName} border-cyan-200/20 bg-cyan-300/[0.06]`}>
            {activeExport === 'ppsx' ? <LoaderCircle className="h-5 w-5 animate-spin text-cyan-200" aria-hidden="true" /> : <MonitorPlay className="h-5 w-5 text-cyan-200" aria-hidden="true" />}
            <span>
              <span className="block text-sm font-semibold text-white">Laptop slideshow</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">.ppsx · opens directly in presentation mode; click to reveal.</span>
            </span>
            <span className="text-[11px] font-semibold text-cyan-100">{activeExport === 'ppsx' ? 'Building show…' : 'Download PowerPoint Show'}</span>
          </button>

          <button type="button" onClick={() => exportPowerPoint('pptx')} disabled={isExporting} className={`${exportButtonClassName} border-white/10 bg-white/[0.025]`}>
            {activeExport === 'pptx' ? <LoaderCircle className="h-5 w-5 animate-spin text-slate-300" aria-hidden="true" /> : <FileDown className="h-5 w-5 text-slate-300" aria-hidden="true" />}
            <span>
              <span className="block text-sm font-semibold text-white">Editable deck</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">.pptx · editable shapes with the same click-controlled motion.</span>
            </span>
            <span className="text-[11px] font-semibold text-slate-200">{activeExport === 'pptx' ? 'Building deck…' : 'Download editable PPTX'}</span>
          </button>

          <button type="button" onClick={exportVideo} disabled={isExporting} className={`${exportButtonClassName} border-amber-200/20 bg-amber-200/[0.04] sm:col-span-2 xl:col-span-1`}>
            {activeExport === 'video' ? <LoaderCircle className="h-5 w-5 animate-spin text-amber-200" aria-hidden="true" /> : <Film className="h-5 w-5 text-amber-200" aria-hidden="true" />}
            <span>
              <span className="block text-sm font-semibold text-white">Cinematic video</span>
              <span className="mt-1 block text-[11px] leading-relaxed text-slate-400">MP4 · self-playing 24 fps video for sharing or playback.</span>
            </span>
            <span className="text-[11px] font-semibold text-amber-100">{activeExport === 'video' ? 'Rendering video…' : 'Render MP4 video'}</span>
          </button>
        </div>
      </div>

      {activeExport === 'video' && videoProgress && (
        <div className="mt-4 rounded-xl border border-white/10 bg-black/15 p-4">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-slate-300">Rendering slide {videoProgress.slideIndex} of {SLIDES.length}</span>
            <span className="font-mono tabular-nums text-cyan-100">{videoProgress.percent}%</span>
          </div>
          <progress className="mt-3 h-1.5 w-full overflow-hidden rounded-full accent-cyan-300" max={100} value={videoProgress.percent} aria-label="Video render progress" />
          <button type="button" onClick={() => videoController.current?.abort()} className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-400 transition hover:text-white">
            <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel render
          </button>
        </div>
      )}
      {status && <p role="status" aria-live="polite" className="mt-4 rounded-lg border border-white/10 bg-white/[0.03] px-3.5 py-3 text-xs leading-relaxed text-slate-300">{status}</p>}
    </section>
  );
}
