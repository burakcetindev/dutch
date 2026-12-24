import {
  BrainCircuit,
  Keyboard,
  ListChecks,
  BookA,
  Headphones,
  TextCursorInput,
  Shuffle,
  Languages,
  Puzzle,
} from 'lucide-react';
import { StudyMode } from '@/types/learning';
export const modeDefinitions = [
  {
    id: 'mixed',
    title: 'Mix it up',
    description: 'A little of everything. Keep your memory on its toes.',
    icon: Shuffle,
    color: 'violet',
  },
  {
    id: 'choice',
    title: 'Pick the word',
    description: 'Spot the Dutch word that fits the meaning.',
    icon: ListChecks,
    color: 'sky',
  },
  {
    id: 'typing',
    title: 'Write it out',
    description: 'Recall the word, including its de or het.',
    icon: Keyboard,
    color: 'mint',
  },
  {
    id: 'article',
    title: 'De or het?',
    description: 'Give every noun the right little companion.',
    icon: BookA,
    color: 'amber',
  },
  {
    id: 'recall',
    title: 'Memory cards',
    description: 'Think first. Reveal. Rate your recall honestly.',
    icon: BrainCircuit,
    color: 'rose',
  },
  {
    id: 'cloze',
    title: 'Fill the gap',
    description: 'Find the missing word in a real sentence.',
    icon: TextCursorInput,
    color: 'sky',
  },
  {
    id: 'meaning',
    title: 'Find the meaning',
    description: 'Read Dutch and choose its English meaning.',
    icon: Languages,
    color: 'mint',
  },
  {
    id: 'order',
    title: 'Build a sentence',
    description: 'Put Dutch word tiles in the right order.',
    icon: Puzzle,
    color: 'rose',
  },
  {
    id: 'listening',
    title: 'Listen closely',
    description: 'Hear a recorded word, then write it in Dutch.',
    icon: Headphones,
    color: 'violet',
  },
] as const;
export function ModePicker({
  value,
  onChange,
}: {
  value: StudyMode;
  onChange: (mode: StudyMode) => void;
}) {
  return (
    <div className="mode-grid" role="group" aria-label="Practice mode">
      {modeDefinitions.map(({ id, title, description, icon: Icon, color }) => (
        <button
          key={id}
          type="button"
          className={`mode-card ${value === id ? 'selected' : ''}`}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          <span className={`mode-icon ${color}`}>
            <Icon size={23} />
          </span>
          <strong>{title}</strong>
          <p>{description}</p>
          <span className="mode-selected-dot" />
        </button>
      ))}
    </div>
  );
}
