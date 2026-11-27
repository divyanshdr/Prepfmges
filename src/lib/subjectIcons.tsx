import React from 'react';
import {
  Activity,
  Baby,
  Bone,
  Brain,
  Bug,
  ClipboardCheck,
  Ear,
  Eye,
  FlaskConical,
  Globe,
  HeartHandshake,
  HeartPulse,
  Layers,
  Microscope,
  Pill,
  Scale,
  ScanLine,
  Scissors,
  Stethoscope,
  Wind,
} from 'lucide-react';

export interface SubjectVisualMeta {
  icon: React.ComponentType<{ className?: string }>;
  tileBg: string;
  iconColor: string;
  ring: string;
}

const SUBJECT_VISUAL_MAP: Record<string, SubjectVisualMeta> = {
  anatomy: {
    icon: Bone,
    tileBg: 'bg-sky-50 dark:bg-sky-950/60',
    iconColor: 'text-sky-600 dark:text-sky-400',
    ring: 'ring-sky-200/70 dark:ring-sky-800/60',
  },
  physiology: {
    icon: HeartPulse,
    tileBg: 'bg-rose-50 dark:bg-rose-950/60',
    iconColor: 'text-rose-600 dark:text-rose-400',
    ring: 'ring-rose-200/70 dark:ring-rose-800/60',
  },
  biochemistry: {
    icon: FlaskConical,
    tileBg: 'bg-amber-50 dark:bg-amber-950/60',
    iconColor: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-200/70 dark:ring-amber-800/60',
  },
  pathology: {
    icon: Microscope,
    tileBg: 'bg-indigo-50 dark:bg-indigo-950/60',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    ring: 'ring-indigo-200/70 dark:ring-indigo-800/60',
  },
  pharmacology: {
    icon: Pill,
    tileBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    ring: 'ring-emerald-200/70 dark:ring-emerald-800/60',
  },
  microbiology: {
    icon: Bug,
    tileBg: 'bg-lime-50 dark:bg-lime-950/60',
    iconColor: 'text-lime-700 dark:text-lime-400',
    ring: 'ring-lime-200/70 dark:ring-lime-800/60',
  },
  'forensic-medicine': {
    icon: Scale,
    tileBg: 'bg-slate-100 dark:bg-slate-800',
    iconColor: 'text-slate-700 dark:text-slate-300',
    ring: 'ring-slate-200/80 dark:ring-slate-700',
  },
  psm: {
    icon: Globe,
    tileBg: 'bg-teal-50 dark:bg-teal-950/60',
    iconColor: 'text-teal-700 dark:text-teal-400',
    ring: 'ring-teal-200/70 dark:ring-teal-800/60',
  },
  medicine: {
    icon: Stethoscope,
    tileBg: 'bg-blue-50 dark:bg-blue-950/60',
    iconColor: 'text-blue-600 dark:text-blue-400',
    ring: 'ring-blue-200/70 dark:ring-blue-800/60',
  },
  surgery: {
    icon: Scissors,
    tileBg: 'bg-cyan-50 dark:bg-cyan-950/60',
    iconColor: 'text-cyan-700 dark:text-cyan-400',
    ring: 'ring-cyan-200/70 dark:ring-cyan-800/60',
  },
  obg: {
    icon: HeartHandshake,
    tileBg: 'bg-pink-50 dark:bg-pink-950/60',
    iconColor: 'text-pink-600 dark:text-pink-400',
    ring: 'ring-pink-200/70 dark:ring-pink-800/60',
  },
  pediatrics: {
    icon: Baby,
    tileBg: 'bg-orange-50 dark:bg-orange-950/60',
    iconColor: 'text-orange-600 dark:text-orange-400',
    ring: 'ring-orange-200/70 dark:ring-orange-800/60',
  },
  ophthalmology: {
    icon: Eye,
    tileBg: 'bg-sky-50 dark:bg-sky-950/60',
    iconColor: 'text-sky-600 dark:text-sky-400',
    ring: 'ring-sky-200/70 dark:ring-sky-800/60',
  },
  ent: {
    icon: Ear,
    tileBg: 'bg-amber-50 dark:bg-amber-950/60',
    iconColor: 'text-amber-600 dark:text-amber-400',
    ring: 'ring-amber-200/70 dark:ring-amber-800/60',
  },
  radiology: {
    icon: ScanLine,
    tileBg: 'bg-slate-100 dark:bg-slate-800',
    iconColor: 'text-slate-700 dark:text-slate-300',
    ring: 'ring-slate-200/80 dark:ring-slate-700',
  },
  orthopedics: {
    icon: Activity,
    tileBg: 'bg-teal-50 dark:bg-teal-950/60',
    iconColor: 'text-teal-700 dark:text-teal-400',
    ring: 'ring-teal-200/70 dark:ring-teal-800/60',
  },
  psychiatry: {
    icon: Brain,
    tileBg: 'bg-violet-50 dark:bg-violet-950/60',
    iconColor: 'text-violet-600 dark:text-violet-400',
    ring: 'ring-violet-200/70 dark:ring-violet-800/60',
  },
  dermatology: {
    icon: Layers,
    tileBg: 'bg-rose-50 dark:bg-rose-950/60',
    iconColor: 'text-rose-600 dark:text-rose-400',
    ring: 'ring-rose-200/70 dark:ring-rose-800/60',
  },
  anesthesia: {
    icon: Wind,
    tileBg: 'bg-cyan-50 dark:bg-cyan-950/60',
    iconColor: 'text-cyan-600 dark:text-cyan-400',
    ring: 'ring-cyan-200/70 dark:ring-cyan-800/60',
  },
  'full-gt': {
    icon: ClipboardCheck,
    tileBg: 'bg-teal-50 dark:bg-teal-950/60',
    iconColor: 'text-teal-700 dark:text-teal-400',
    ring: 'ring-teal-200/80 dark:ring-teal-800/60',
  },
};

const FALLBACK_META: SubjectVisualMeta = {
  icon: Stethoscope,
  tileBg: 'bg-teal-50 dark:bg-teal-950/60',
  iconColor: 'text-teal-700 dark:text-teal-400',
  ring: 'ring-teal-200/70 dark:ring-teal-800/60',
};

export function getSubjectVisualMeta(subjectId: string): SubjectVisualMeta {
  return SUBJECT_VISUAL_MAP[subjectId] ?? FALLBACK_META;
}

interface SubjectIconTileProps {
  subjectId: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  className?: string;
}

export const SubjectIconTile: React.FC<SubjectIconTileProps> = ({
  subjectId,
  size = 'sm',
  active = false,
  className = '',
}) => {
  const meta = getSubjectVisualMeta(subjectId);
  const Icon = meta.icon;

  const boxClass =
    size === 'xs'
      ? 'w-6 h-6 rounded-lg'
      : size === 'sm'
        ? 'w-8 h-8 rounded-xl'
        : size === 'md'
          ? 'w-9 h-9 rounded-xl'
          : 'w-11 h-11 rounded-2xl';

  const iconClass =
    size === 'xs'
      ? 'w-3.5 h-3.5'
      : size === 'sm'
        ? 'w-4 h-4'
        : size === 'md'
          ? 'w-4.5 h-4.5'
          : 'w-5 h-5';

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 transition-transform ${boxClass} ${
        active
          ? 'bg-white/20 text-white ring-1 ring-white/30'
          : `${meta.tileBg} ${meta.iconColor} ring-1 ${meta.ring}`
      } ${className}`}
      aria-hidden="true"
    >
      <Icon className={iconClass} />
    </span>
  );
};
