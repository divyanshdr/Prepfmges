import { ErrorFocusType, FmgeSubject } from '../types/fmge';

export const FMGE_PASSING_SCORE = 150;
export const FMGE_TOTAL_MARKS = 300;
export const FMGE_PASSING_PERCENT = 50;

export const FMGE_SUBJECTS: FmgeSubject[] = [
  // Pre-Clinical (Paper I: 51 marks)
  {
    id: 'anatomy',
    name: 'Anatomy',
    shortName: 'Anat',
    phase: 'Pre-Clinical',
    examWeightage: 17,
    paper: 'Paper I',
    starterTags: ['Neuroanatomy', 'Cranial Nerves', 'Brachial Plexus', 'Embryology', 'Histology'],
  },
  {
    id: 'physiology',
    name: 'Physiology',
    shortName: 'Physio',
    phase: 'Pre-Clinical',
    examWeightage: 17,
    paper: 'Paper I',
    starterTags: ['CVS & ECG', 'Renal Physiology', 'Respiratory', 'Endocrine', 'Neurophysiology'],
  },
  {
    id: 'biochemistry',
    name: 'Biochemistry',
    shortName: 'Biochem',
    phase: 'Pre-Clinical',
    examWeightage: 17,
    paper: 'Paper I',
    starterTags: ['Metabolic Cycles', 'Inborn Errors', 'Vitamins & Cofactors', 'Molecular Biology', 'Enzymes'],
  },

  // Para-Clinical (Paper I: 49 marks)
  {
    id: 'pathology',
    name: 'Pathology',
    shortName: 'Patho',
    phase: 'Para-Clinical',
    examWeightage: 13,
    paper: 'Paper I',
    starterTags: ['Hematology', 'Neoplasia', 'Renal Pathology', 'Inflammation', 'Immunology'],
  },
  {
    id: 'pharmacology',
    name: 'Pharmacology',
    shortName: 'Pharma',
    phase: 'Para-Clinical',
    examWeightage: 13,
    paper: 'Paper I',
    starterTags: ['Antimicrobials', 'Autonomic Drugs', 'CVS Pharmacology', 'CNS Drugs', 'Chemotherapy'],
  },
  {
    id: 'microbiology',
    name: 'Microbiology',
    shortName: 'Micro',
    phase: 'Para-Clinical',
    examWeightage: 13,
    paper: 'Paper I',
    starterTags: ['Bacteriology', 'Virology', 'Parasitology', 'Mycology', 'Sterilization'],
  },
  {
    id: 'forensic-medicine',
    name: 'Forensic Medicine',
    shortName: 'FMT',
    phase: 'Para-Clinical',
    examWeightage: 10,
    paper: 'Paper I',
    starterTags: ['Toxicology', 'Autopsy & Thanatology', 'IPC / BNS Sections', 'Asphyxia', 'Ballistics'],
  },

  // Clinical (Paper II: 200 marks)
  {
    id: 'psm',
    name: 'Community Medicine (PSM)',
    shortName: 'PSM',
    phase: 'Clinical',
    examWeightage: 30,
    paper: 'Paper II',
    starterTags: ['Epidemiology & Study Design', 'Biostatistics', 'National Health Programs', 'Immunization', 'Nutrition'],
  },
  {
    id: 'medicine',
    name: 'General Medicine',
    shortName: 'Med',
    phase: 'Clinical',
    examWeightage: 33,
    paper: 'Paper II',
    starterTags: ['Cardiology & ECG', 'Nephrology', 'Neurology', 'Endocrinology', 'Infectious Diseases'],
  },
  {
    id: 'surgery',
    name: 'General Surgery',
    shortName: 'Surg',
    phase: 'Clinical',
    examWeightage: 32,
    paper: 'Paper II',
    starterTags: ['GI & Hepatobiliary', 'Trauma & ATLS', 'Urology', 'Breast & Thyroid', 'Vascular Surgery'],
  },
  {
    id: 'obg',
    name: 'Obstetrics & Gynaecology',
    shortName: 'OBG',
    phase: 'Clinical',
    examWeightage: 30,
    paper: 'Paper II',
    starterTags: ['Labor & Partogram', 'High-Risk Pregnancy', 'Contraception', 'Gynec Oncology', 'Amenorrhea'],
  },
  {
    id: 'pediatrics',
    name: 'Pediatrics',
    shortName: 'Peds',
    phase: 'Clinical',
    examWeightage: 15,
    paper: 'Paper II',
    starterTags: ['Neonatology', 'Growth & Milestones', 'Pediatric Cardiology', 'Genetic Syndromes', 'Vaccination'],
  },
  {
    id: 'ophthalmology',
    name: 'Ophthalmology',
    shortName: 'Ophthal',
    phase: 'Clinical',
    examWeightage: 15,
    paper: 'Paper II',
    starterTags: ['Glaucoma', 'Retina & Optic Nerve', 'Lens & Cataract', 'Cornea', 'Squint'],
  },
  {
    id: 'ent',
    name: 'ENT (Otorhinolaryngology)',
    shortName: 'ENT',
    phase: 'Clinical',
    examWeightage: 15,
    paper: 'Paper II',
    starterTags: ['Audiometry & Ear', 'Larynx & Voice', 'Nose & Sinusitis', 'Vertigo', 'Head & Neck'],
  },
  {
    id: 'radiology',
    name: 'Radiology',
    shortName: 'Radio',
    phase: 'Clinical',
    examWeightage: 10,
    paper: 'Paper II',
    starterTags: ['Chest X-Ray Signs', 'CT / MRI Brain', 'Contrast Studies', 'Nuclear Medicine', 'Radiotherapy'],
  },
  {
    id: 'orthopedics',
    name: 'Orthopedics',
    shortName: 'Ortho',
    phase: 'Clinical',
    examWeightage: 5,
    paper: 'Paper II',
    starterTags: ['Fractures & Splints', 'Bone Tumors', 'Spine & TB', 'Peripheral Nerve Injuries', 'Pediatric Ortho'],
  },
  {
    id: 'psychiatry',
    name: 'Psychiatry',
    shortName: 'Psych',
    phase: 'Clinical',
    examWeightage: 5,
    paper: 'Paper II',
    starterTags: ['Mood & Psychotic Disorders', 'Substance Use', 'Psychopharmacology', 'Anxiety & OCD', 'Sleep Disorders'],
  },
  {
    id: 'dermatology',
    name: 'Dermatology',
    shortName: 'Derma',
    phase: 'Clinical',
    examWeightage: 5,
    paper: 'Paper II',
    starterTags: ['Vesiculobullous', 'STIs & Leprosy', 'Papulosquamous', 'Fungal Infections', 'Hair & Nail'],
  },
  {
    id: 'anesthesia',
    name: 'Anesthesia',
    shortName: 'Anesth',
    phase: 'Clinical',
    examWeightage: 5,
    paper: 'Paper II',
    starterTags: ['Inhalational Agents', 'Airway & Intubation', 'Regional Blocks', 'CPR & ACLS', 'Muscle Relaxants'],
  },
];

export const GT_SUBJECT: FmgeSubject = {
  id: 'full-gt',
  name: 'Full Syllabus Grand Test (GT)',
  shortName: 'GT (300)',
  phase: 'Full Syllabus',
  examWeightage: 300,
  paper: 'Full Exam',
  starterTags: ['Paper I (Pre/Para)', 'Paper II (Clinical)', 'Image-Based Questions', 'Clinical Vignettes', 'Time Management'],
};

export const ERROR_FOCUS_OPTIONS: ErrorFocusType[] = [
  'None',
  'Conceptual Gap',
  'Fact Recall',
  'Silly Mistake',
  'Time Pressure',
  'Image / Clinical Vignette',
];

export const EXAM_SESSION_OPTIONS = [
  'FMGE Dec 2026',
  'FMGE June 2027',
  'FMGE Dec 2027',
];

export function getSubjectById(id: string): FmgeSubject {
  if (id === GT_SUBJECT.id) return GT_SUBJECT;
  return FMGE_SUBJECTS.find((s) => s.id === id) ?? FMGE_SUBJECTS[0];
}
