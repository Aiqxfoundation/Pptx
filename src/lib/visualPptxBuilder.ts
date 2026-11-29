import PptxGenJS from 'pptxgenjs';
import { SLIDES } from '../data/slidesData';
import { convertPptxBufferToAnimatedPpsx } from './ppsxTimingXml';

export async function buildVisualPptx(slideImages: string[]): Promise<Uint8Array> {
  if (slideImages.length !== SLIDES.length) {
    throw new Error(`Expected ${SLIDES.length} rendered slides, received ${slideImages.length}.`);
  }

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_WIDE';
  pptx.author = SLIDES[0]?.metadata?.presenter ?? 'Presentation';
  pptx.subject = 'Photochemical Reactions';
  pptx.title = SLIDES[0]?.title ?? 'Presentation';

  SLIDES.forEach((definition, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: definition.layout === 'title' ? '0A1628' : 'F8FAFC' };
    slide.addImage({ data: slideImages[index], x: 0, y: 0, w: 13.333, h: 7.5 });
  });

  const rawBuffer = (await pptx.write({ outputType: 'uint8array' })) as Uint8Array;
  return convertPptxBufferToAnimatedPpsx(
    rawBuffer,
    SLIDES.map((definition, index) => ({
      slideNumber: index + 1,
      durationMs: Math.round(definition.durationSec * 1000),
      transition: definition.transition,
    })),
    { format: 'pptx', animateElements: false },
  );
}
