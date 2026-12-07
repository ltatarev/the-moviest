import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { waitForAssets } from './export';
import { studioFontVariables } from './fonts';
import { frameTimes, type SlideMotion } from './motion';
import { writeMp4, type Mp4Sample } from './mp4';
import { CARD_HEIGHT, CARD_WIDTH } from './theme';

/**
 * MP4 export of an animated card. The studio page imports this module on
 * demand: it pulls in React DOM's client root and the studio fonts.
 */

/** H.264 profiles to try, best first. All of them fit 1080×1350 at 30 fps. */
const AVC_CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42e028'];
const VIDEO_BITRATE = 8_000_000;
const KEYFRAME_EVERY = 60;
/** Microseconds per second: the WebCodecs time unit. */
const MICROS = 1_000_000;

async function pickAvcConfig(fps: number): Promise<VideoEncoderConfig> {
  if (typeof VideoEncoder === 'undefined') {
    throw new Error(
      'This browser cannot encode video. Use a current Chrome, Edge or Safari.',
    );
  }

  for (const codec of AVC_CODECS) {
    const config: VideoEncoderConfig = {
      codec,
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      bitrate: VIDEO_BITRATE,
      framerate: fps,
      avc: { format: 'avc' },
    };
    const { supported } = await VideoEncoder.isConfigSupported(config);

    if (supported) {
      return config;
    }
  }

  throw new Error('This browser cannot encode H.264 video.');
}

/**
 * MP4 export of an animated card. Renders each state of the motion into an
 * offscreen node, captures it, and encodes one frame per frame time. A new
 * capture happens only when the state changes; a hold re-encodes the last one.
 */
export async function renderCardVideo<S>(
  motion: SlideMotion<S>,
  onProgress?: (fraction: number) => void,
): Promise<Blob> {
  const config = await pickAvcConfig(motion.fps);
  const host = document.createElement('div');

  // The fonts come from CSS variables on this class, as in the studio shell.
  host.className = studioFontVariables;
  Object.assign(host.style, {
    position: 'fixed',
    left: '-20000px',
    top: '0',
    width: `${CARD_WIDTH}px`,
    height: `${CARD_HEIGHT}px`,
    pointerEvents: 'none',
  });
  host.setAttribute('aria-hidden', 'true');
  document.body.appendChild(host);

  const root = createRoot(host);
  const samples: Mp4Sample[] = [];
  let avcC: Uint8Array | null = null;
  let encodeError: unknown = null;
  const timescale = motion.fps * 1000;
  const frameDuration = 1000;
  const encoder = new VideoEncoder({
    output: (chunk, metadata) => {
      const description = metadata?.decoderConfig?.description;

      if (description && !avcC) {
        avcC = new Uint8Array(
          ArrayBuffer.isView(description)
            ? description.buffer.slice(
                description.byteOffset,
                description.byteOffset + description.byteLength,
              )
            : description,
        );
      }

      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      samples.push({
        data,
        pts: Math.round((chunk.timestamp * timescale) / MICROS),
        isKey: chunk.type === 'key',
      });
    },
    error: (error) => {
      encodeError = error;
    },
  });

  try {
    encoder.configure(config);

    const { createContext, domToCanvas, destroyContext } =
      await import('modern-screenshot');
    const times = frameTimes(motion);
    let lastKey: string | null = null;
    let canvas: HTMLCanvasElement | null = null;
    let context: Awaited<ReturnType<typeof createContext>> | null = null;

    for (const [index, t] of times.entries()) {
      const state = motion.stateAt(t);
      const key = JSON.stringify(state);

      if (key !== lastKey) {
        flushSync(() => root.render(motion.render(state)));

        const node = host.firstElementChild as HTMLElement | null;

        if (!node) {
          throw new Error('The card rendered nothing');
        }

        // A context caches fonts and images, and clones its node on each
        // capture. React keeps the same root node, so one context serves all.
        if (!context || context.node !== node) {
          if (context) {
            destroyContext(context);
          }

          await waitForAssets(node);
          context = await createContext(node, {
            width: CARD_WIDTH,
            height: CARD_HEIGHT,
            scale: 1,
          });
        }

        canvas = await domToCanvas(context);
        lastKey = key;
      }

      if (encodeError) {
        throw encodeError;
      }

      const frame = new VideoFrame(canvas!, {
        timestamp: Math.round((index * MICROS) / motion.fps),
        duration: Math.round(MICROS / motion.fps),
      });

      encoder.encode(frame, { keyFrame: index % KEYFRAME_EVERY === 0 });
      frame.close();

      // Keep the encoder queue short, so frames do not pile up in memory.
      while (encoder.encodeQueueSize > 4) {
        await new Promise((resolve) => setTimeout(resolve, 5));
      }

      onProgress?.((index + 1) / times.length);
    }

    await encoder.flush();

    if (context) {
      destroyContext(context);
    }

    if (encodeError) {
      throw encodeError;
    }

    if (!avcC) {
      throw new Error('The encoder gave no H.264 configuration');
    }

    const bytes = writeMp4({
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      timescale,
      frameDuration,
      avcC,
      samples,
    });

    return new Blob([bytes as BlobPart], { type: 'video/mp4' });
  } finally {
    if (encoder.state !== 'closed') {
      encoder.close();
    }

    root.unmount();
    host.remove();
  }
}
