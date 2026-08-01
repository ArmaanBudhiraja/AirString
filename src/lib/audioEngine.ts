import * as Tone from 'tone';
import type { MusicEvent } from './gestureToMusic';
import { TONIC, degreeToSemitoneOffset, qualityToIntervals } from './musicTheory';

export type Instrument = 'piano' | 'guitar' | 'bass' | 'synth';

interface InstrumentDef {
  synth: Tone.PolySynth;
  // Bass should sound an octave lower than what the gesture "octave"
  // value says, without you having to think about that in the gesture
  // logic — so each instrument can nudge the register up/down here.
  octaveShift: number;
}

let distortionNode: Tone.Distortion | null = null;
let instruments: Record<Instrument, InstrumentDef> | null = null;
let currentInstrument: Instrument = 'piano';
let currentNotes: string[] = [];
// Which instrument's synth is actually holding the currently-sounding
// notes. If you switch instruments mid-chord, the release needs to go
// to the OLD synth, not whichever one is selected now.
let currentPlayingInstrument: Instrument | null = null;

// Four different oscillator/envelope combinations, all built from
// Tone.Synth — this isn't physical modeling (a real plucked string or a
// piano hammer is a much deeper rabbit hole), just four distinct-enough
// timbres: bright/plucky, sharp/plucky, low/round, slow/swelling.
function makeSynth(
  oscType: string,
  envelope: { attack: number; decay: number; sustain: number; release: number }
): Tone.PolySynth {
  return new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: oscType as any },
    envelope,
  }).connect(distortionNode!);
}

export async function initAudio() {
  if (instruments) return;
  await Tone.start();

  distortionNode = new Tone.Distortion(0).toDestination();

  instruments = {
    piano: {
      synth: makeSynth('triangle', { attack: 0.005, decay: 0.3, sustain: 0.15, release: 1.2 }),
      octaveShift: 0,
    },
    guitar: {
      synth: makeSynth('sawtooth', { attack: 0.004, decay: 0.5, sustain: 0.05, release: 0.8 }),
      octaveShift: 0,
    },
    bass: {
      synth: makeSynth('sine', { attack: 0.02, decay: 0.4, sustain: 0.4, release: 0.6 }),
      octaveShift: -1,
    },
    synth: {
      synth: makeSynth('fatsawtooth', { attack: 0.4, decay: 0.3, sustain: 0.6, release: 1.5 }),
      octaveShift: 0,
    },
  };
}

export function setInstrument(name: Instrument) {
  currentInstrument = name;
}

export function getInstrument(): Instrument {
  return currentInstrument;
}

function eventToNotes(event: MusicEvent, octaveShift: number): string[] {
  const rootOffset = degreeToSemitoneOffset(event.mode, event.degree);
  const root = Tone.Frequency(`${TONIC}${event.octave + octaveShift}`).transpose(rootOffset).toNote();
  return qualityToIntervals(event.quality).map((semi) => Tone.Frequency(root).transpose(semi).toNote());
}

export function playMusicEvent(event: MusicEvent | null) {
  if (!instruments || !distortionNode) return;

  const def = instruments[currentInstrument];

  if (event) {
    const minDb = -24;
    def.synth.volume.value = event.volume <= 0 ? -Infinity : minDb * (1 - event.volume);
    distortionNode.distortion = event.distortion;
  }

  const nextNotes = event ? eventToNotes(event, def.octaveShift) : [];
  const changed =
    currentPlayingInstrument !== currentInstrument ||
    nextNotes.length !== currentNotes.length ||
    nextNotes.some((n, i) => n !== currentNotes[i]);
  if (!changed) return;

  if (currentNotes.length && currentPlayingInstrument) {
    instruments[currentPlayingInstrument].synth.triggerRelease(currentNotes);
  }
  if (nextNotes.length) def.synth.triggerAttack(nextNotes);

  currentNotes = nextNotes;
  currentPlayingInstrument = nextNotes.length ? currentInstrument : null;
}