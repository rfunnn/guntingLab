export interface HairstyleOption {
  id: string;
  label: string;
  emoji: string;
  description: string;
}

export const HAIRSTYLES: HairstyleOption[] = [
  { id: 'buzz_cut',    label: 'Buzz Cut',      emoji: '✂️', description: 'Ultra short, clean all over' },
  { id: 'crew_cut',    label: 'Crew Cut',       emoji: '💈', description: 'Short sides, slightly longer top' },
  { id: 'short_taper', label: 'Short Taper',    emoji: '🔱', description: 'Tapered sides, clean finish' },
  { id: 'pompadour',   label: 'Pompadour',      emoji: '🎸', description: 'Classic volume swept back' },
  { id: 'undercut',    label: 'Undercut',       emoji: '⚡', description: 'Shaved sides, longer on top' },
  { id: 'slick_back',  label: 'Slick Back',     emoji: '💼', description: 'Polished, combed back' },
  { id: 'wavy_medium', label: 'Wavy Medium',    emoji: '🌊', description: 'Natural waves, medium length' },
  { id: 'curly',       label: 'Curly Natural',  emoji: '🌀', description: 'Full natural curls' },
];

export const HAIR_COLORS = [
  { id: 'black',      label: 'Black',      hex: '#1A1008' },
  { id: 'dark_brown', label: 'Dark Brown', hex: '#3D1E0A' },
  { id: 'brown',      label: 'Brown',      hex: '#7B4A2D' },
  { id: 'blonde',     label: 'Blonde',     hex: '#C8A050' },
  { id: 'ginger',     label: 'Ginger',     hex: '#B84A18' },
  { id: 'gray',       label: 'Gray',       hex: '#888898' },
];
