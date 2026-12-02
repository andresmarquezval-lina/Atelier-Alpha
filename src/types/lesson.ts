export type FleLevel = 'Alpha' | 'A0' | 'A1';

export type BelgianRegion = 'Wallonie' | 'Bruxelles';

export type SupportType = 'dialogue' | 'document';

export type ActionVerb =
  | 'Écoutez'
  | 'Lisez'
  | 'Cochez'
  | 'Reliez'
  | 'Entourez'
  | 'Complétez'
  | 'Parlez';

export type VisualIconKey =
  | 'building'
  | 'id-card'
  | 'calendar'
  | 'stethoscope'
  | 'pill'
  | 'heart-handshake'
  | 'school'
  | 'backpack'
  | 'book-open'
  | 'briefcase'
  | 'file-text'
  | 'bus'
  | 'home'
  | 'scale'
  | 'users'
  | 'euro'
  | 'clock'
  | 'phone'
  | 'mail'
  | 'map-pin'
  | 'check-circle'
  | 'message-circle';

export type InstructionLanguageCode =
  | 'ar'
  | 'ru'
  | 'ka'
  | 'ti'
  | 'tr'
  | 'en'
  | 'uk'
  | 'prs';

export interface InstructionLanguageMeta {
  code: InstructionLanguageCode;
  label: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export interface VocabItem {
  id: string;
  article: string;
  word: string;
  exampleSentence: string;
  visualCue: string;
  iconKey: VisualIconKey;
}

export interface DialogueLine {
  speaker: string;
  role: string;
  text: string;
}

export interface DocumentRow {
  label: string;
  value: string;
}

export interface TriggerSupport {
  type: SupportType;
  title: string;
  contextNote: string;
  dialogueLines?: DialogueLine[];
  documentRows?: DocumentRow[];
  documentFooter?: string;
}

export interface MatchingPair {
  id: string;
  leftText: string;
  rightText: string;
  visualCue: string;
}

export interface ComprehensionQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  feedbackText: string;
}

export interface RoleplayStep {
  speaker: string;
  prompt: string;
  starter: string;
}

export interface MultilingualVerbTranslation {
  languageCode: InstructionLanguageCode;
  languageLabel: string;
  dir: 'ltr' | 'rtl';
  listen: string;
  read: string;
  match: string;
  tick: string;
  circle: string;
  complete: string;
  speak: string;
}

export interface PedagogicalSheet {
  id: string;
  title: string;
  theme: string;
  level: FleLevel;
  region: BelgianRegion;
  durationMinutes: number;
  imagePath?: string;
  imageCaption?: string;
  objective: {
    communicative: string;
    citizenship: string;
  };
  vocabulary: VocabItem[];
  trigger: TriggerSupport;
  activities: {
    matching: {
      verb: ActionVerb;
      instruction: string;
      visualCue: string;
      pairs: MatchingPair[];
    };
    comprehension: {
      verb: ActionVerb;
      instruction: string;
      visualCue: string;
      questions: ComprehensionQuestion[];
    };
    oralRoleplay: {
      verb: ActionVerb;
      instruction: string;
      visualCue: string;
      scenario: string;
      steps: RoleplayStep[];
    };
  };
  multilingualInstructions: MultilingualVerbTranslation[];
  teacherNotes: string[];
}
