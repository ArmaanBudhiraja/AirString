import { useState } from 'react';
import { setInstrument, type Instrument } from '../lib/audioEngine';
import './InstrumentSelector.css';

const INSTRUMENTS: { id: Instrument; label: string }[] = [
  { id: 'piano', label: 'Piano' },
  { id: 'guitar', label: 'Guitar' },
  { id: 'bass', label: 'Bass' },
  { id: 'synth', label: 'Synth' },
];

export default function InstrumentSelector() {
  const [active, setActive] = useState<Instrument>('piano');

  function choose(id: Instrument) {
    setActive(id);
    setInstrument(id);
  }

  return (
    <div className="instrument-selector">
      {INSTRUMENTS.map((inst) => (
        <button
          key={inst.id}
          className={inst.id === active ? 'instrument-btn active' : 'instrument-btn'}
          onClick={() => choose(inst.id)}
        >
          {inst.label}
        </button>
      ))}
    </div>
  );
}