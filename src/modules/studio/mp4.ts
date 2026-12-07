/**
 * A minimal MP4 writer for one H.264 video track, as WebCodecs encodes it
 * (`avc` format: length-prefixed NAL units, avcC in the decoder config).
 * The `moov` box comes before `mdat` ("fast start"), so a player can start
 * before the whole file loads. All samples go into one chunk.
 */

export type Mp4Sample = {
  data: Uint8Array;
  /** Presentation time in timescale units. */
  pts: number;
  isKey: boolean;
};

export type Mp4Track = {
  width: number;
  height: number;
  /** Units per second for `pts` and `frameDuration`. */
  timescale: number;
  frameDuration: number;
  /** The avcC record: `decoderConfig.description` from the encoder. */
  avcC: Uint8Array;
  /** Samples in decode order, as the encoder outputs them. */
  samples: Mp4Sample[];
};

const MOVIE_TIMESCALE = 1000;
const MATRIX = [0x00010000, 0, 0, 0, 0x00010000, 0, 0, 0, 0x40000000];

type Part = Uint8Array | number[];

function u8(value: number): number[] {
  return [value & 0xff];
}

function u16(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function u32(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function ascii(text: string): number[] {
  return Array.from(text, (char) => char.charCodeAt(0));
}

function zeros(count: number): number[] {
  return new Array<number>(count).fill(0);
}

function concat(parts: Part[]): Uint8Array {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;

  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }

  return out;
}

function box(type: string, ...payload: Part[]): Uint8Array {
  const body = concat(payload);

  return concat([u32(body.length + 8), ascii(type), body]);
}

function fullBox(
  type: string,
  version: number,
  flags: number,
  ...payload: Part[]
): Uint8Array {
  return box(type, [version, ...u32(flags).slice(1)], ...payload);
}

function matrix(): number[] {
  return MATRIX.flatMap(u32);
}

function avc1(track: Mp4Track): Uint8Array {
  return box(
    'avc1',
    zeros(6),
    u16(1), // data reference index
    zeros(16), // pre-defined and reserved
    u16(track.width),
    u16(track.height),
    u32(0x00480000), // 72 dpi
    u32(0x00480000),
    zeros(4),
    u16(1), // one frame per sample
    zeros(32), // compressor name
    u16(0x0018), // depth
    u16(0xffff),
    box('avcC', track.avcC),
  );
}

function stbl(track: Mp4Track, chunkOffset: number): Uint8Array {
  const { samples, frameDuration } = track;
  const keyIndexes = samples
    .map((sample, index) => (sample.isKey ? index + 1 : 0))
    .filter(Boolean);
  // Decode time of sample i is i × frameDuration. A frame that the encoder
  // reordered shows at a different time: ctts holds that offset.
  const offsets = samples.map(
    (sample, index) => sample.pts - index * frameDuration,
  );
  const needsCtts = offsets.some((offset) => offset !== 0);

  return box(
    'stbl',
    fullBox('stsd', 0, 0, u32(1), avc1(track)),
    fullBox('stts', 0, 0, u32(1), u32(samples.length), u32(frameDuration)),
    ...(needsCtts
      ? [
          fullBox(
            'ctts',
            1,
            0,
            u32(samples.length),
            offsets.flatMap((offset) => [...u32(1), ...u32(offset >>> 0)]),
          ),
        ]
      : []),
    fullBox('stss', 0, 0, u32(keyIndexes.length), keyIndexes.flatMap(u32)),
    fullBox('stsc', 0, 0, u32(1), u32(1), u32(samples.length), u32(1)),
    fullBox(
      'stsz',
      0,
      0,
      u32(0),
      u32(samples.length),
      samples.flatMap((sample) => u32(sample.data.length)),
    ),
    fullBox('stco', 0, 0, u32(1), u32(chunkOffset)),
  );
}

function moov(track: Mp4Track, chunkOffset: number): Uint8Array {
  const mediaDuration = track.samples.length * track.frameDuration;
  const movieDuration = Math.round(
    (mediaDuration * MOVIE_TIMESCALE) / track.timescale,
  );

  return box(
    'moov',
    fullBox(
      'mvhd',
      0,
      0,
      u32(0),
      u32(0),
      u32(MOVIE_TIMESCALE),
      u32(movieDuration),
      u32(0x00010000), // rate 1.0
      u16(0x0100), // volume 1.0
      zeros(10),
      matrix(),
      zeros(24),
      u32(2), // next track id
    ),
    box(
      'trak',
      fullBox(
        'tkhd',
        0,
        3, // enabled, in movie
        u32(0),
        u32(0),
        u32(1), // track id
        zeros(4),
        u32(movieDuration),
        zeros(8),
        u16(0), // layer
        u16(0), // alternate group
        u16(0), // volume: video has none
        zeros(2),
        matrix(),
        u32(track.width * 0x10000),
        u32(track.height * 0x10000),
      ),
      box(
        'mdia',
        fullBox(
          'mdhd',
          0,
          0,
          u32(0),
          u32(0),
          u32(track.timescale),
          u32(mediaDuration),
          u16(0x55c4), // language "und"
          u16(0),
        ),
        fullBox(
          'hdlr',
          0,
          0,
          u32(0),
          ascii('vide'),
          zeros(12),
          ascii('VideoHandler'),
          u8(0),
        ),
        box(
          'minf',
          fullBox('vmhd', 0, 1, zeros(8)),
          box('dinf', fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1))),
          stbl(track, chunkOffset),
        ),
      ),
    ),
  );
}

/** The bytes of a playable MP4 file for this track. */
export function writeMp4(track: Mp4Track): Uint8Array {
  if (track.samples.length === 0) {
    throw new Error('The video has no frames');
  }

  const ftyp = box(
    'ftyp',
    ascii('isom'),
    u32(0x200),
    ascii('isom'),
    ascii('iso2'),
    ascii('avc1'),
    ascii('mp41'),
  );
  const mdatBody = concat(track.samples.map((sample) => sample.data));
  // The moov size does not depend on the offset value, so measure it first.
  const moovSize = moov(track, 0).length;
  const chunkOffset = ftyp.length + moovSize + 8;

  return concat([
    ftyp,
    moov(track, chunkOffset),
    u32(mdatBody.length + 8),
    ascii('mdat'),
    mdatBody,
  ]);
}
