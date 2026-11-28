export type BodyRegion =
  | 'head'
  | 'eyes'
  | 'throat'
  | 'chest'
  | 'heart'
  | 'lungs'
  | 'arteries'
  | 'stomach'
  | 'back'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'left_arm'
  | 'right_arm'
  | 'left_hand'
  | 'right_hand'
  | 'hips'
  | 'left_thigh'
  | 'right_thigh'
  | 'left_knee'
  | 'right_knee'
  | 'left_calf'
  | 'right_calf'
  | 'left_foot'
  | 'right_foot'
  | 'whole_body';

export type EffectType =
  | 'pain'
  | 'pressure'
  | 'flow'
  | 'inflammation'
  | 'nerve'
  | 'fever'
  | 'sugar'
  | 'acid'
  | 'breath';

export type StepIconType =
  | 'measure_bp'
  | 'less_salt'
  | 'water'
  | 'walk'
  | 'raise_leg'
  | 'rest'
  | 'sleep'
  | 'food'
  | 'doctor';

export type FocusZone =
  | 'full'
  | 'head'
  | 'chest'
  | 'heart_arteries'
  | 'abdomen'
  | 'left_leg'
  | 'right_leg'
  | 'legs'
  | 'arms';

export interface StepItem {
  sourceIcon?: string;
  picture?: string;
  mode?: string;
  icon: StepIconType;
  caption: string;
}

export interface VitalReading {
  type: 'bp' | 'temp' | 'sugar';
  value: number;
  secondaryValue?: number;
  unit: string;
  label: string;
  elevated?: boolean;
}

export type SceneCommand =
  | {
      type: 'show_body';
      sentence_index: number;
      regions: BodyRegion[];
      focus: FocusZone;
    }
  | {
      type: 'animate';
      sentence_index: number;
      effect: EffectType;
      regions: BodyRegion[];
      level: 1 | 2 | 3;
    }
  | {
      type: 'show_cause';
      sentence_index: number;
      effect: EffectType;
      caption: string;
    }
  | {
      type: 'show_steps';
      sentence_index: number;
      steps: StepItem[];
    }
  | {
      type: 'red_flag';
      sentence_index: number;
      message: string;
      number: string;
      helpline_type: 'emergency' | 'suicide';
      helpline_name?: string;
    }
  | {
      type: 'remember';
      sentence_index: number;
      complaint: string;
      region: BodyRegion | string;
      reading?: string;
      reading_value?: number;
      reading_type?: 'bp' | 'temp' | 'sugar';
    }
  | {
      type: 'ask_body_tap';
      sentence_index: number;
      caption: string;
    };

export interface BrainTurnResponse {
  sentences: string[];
  commands: SceneCommand[];
  detected_language: string;
  is_rtl: boolean;
  caption?: string;
  reading?: VitalReading | null;
  red_flag?: {
    message: string;
    number: string;
    helpline_type: 'emergency' | 'suicide';
    helpline_name?: string;
  } | null;
}

export interface ConversationTurn {
  role: 'user' | 'munde';
  text: string;
  language?: string;
  timestamp: number;
}

export interface MemoryRecord {
  id?: number;
  complaint: string;
  region: BodyRegion;
  reading?: string;
  readingValue?: number;
  readingType?: 'bp' | 'temp' | 'sugar';
  steps: StepItem[];
  language: string;
  effect?: EffectType;
  focus?: FocusZone;
  causeCaption?: string;
  createdAt: number;
}

export interface ActiveScene {
  regions: BodyRegion[];
  focus: FocusZone;
  effect: EffectType | null;
  effectLevel: 1 | 2 | 3;
  causeCaption: string;
  steps: StepItem[];
  reading: VitalReading | null;
  askBodyTap: boolean;
  redFlag: {
    message: string;
    number: string;
    helpline_type: 'emergency' | 'suicide';
    helpline_name?: string;
  } | null;
}

export type AppPhase = 'home' | 'listening' | 'thinking' | 'speaking' | 'ready';

export interface LanguageOption {
  code: string;
  bcp47: string;
  label: string;
  nativeLabel: string;
  isRtl: boolean;
  isIndian: boolean;
  sarvamCode?: string;
}
