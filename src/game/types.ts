export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type StationId =
  | 'alley'
  | 'darkroom'
  | 'enlarger3d'
  | 'negative'
  | 'deduction'
  | 'characters'
  | 'studio';

export type EmotionTag = '释然' | '微酸' | '怀念' | '沉默' | '温柔';

export interface DiaryEntry {
  chapterId: number;
  emotion: EmotionTag;
  note: string;
  marginNote: string;
  createdAtLabel: string;
}

export type ClarityStage = '模糊' | '初显' | '清晰' | '定影' | '永恒';

export type DevelopGrade = 'S' | 'A' | 'B';

export type DevelopMethod = 'silver' | 'cyanotype';

export interface DialogueChoice {
  id: string;
  label: string;
  replySpeaker: string;
  replyText: string;
  moodCue: string;
}

export interface DialogueLine {
  id: string;
  speaker: string;
  portrait?: 'grandma' | 'lin' | 'shen' | 'zhou' | 'lu' | 'narrator' | 'player';
  text: string;
  pauseBeforeMs?: number; // e.g. 800ms dramatic breath pause
  tone?: 'warm' | 'whisper' | 'negative';
  choices?: DialogueChoice[];
}

export interface HotspotInteraction {
  kind:
    | 'wipe_ticket'
    | 'thermometer_cal'
    | 'pager_decode'
    | 'envelope_open'
    | 'piano_keys'
    | 'cassette_rewind'
    | 'radio_tuner'
    | 'pocket_watch'
    | 'microfilm_loupe'
    | 'prescription_uv'
    | 'exposure_timer'
    | 'memory_balance';
  promptLabel: string;
  revealedTitle: string;
  revealedText: string;
}

export interface Hotspot {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  itemName: string;
  clueTitle: string;
  clueSummary: string;
  interaction?: HotspotInteraction;
  dialogue: DialogueLine[];
}

export interface NegativeRoomNode {
  id: string;
  title: string;
  xPercent: number;
  yPercent: number;
  whisper: string;
  shardText: string;
}

export interface RestorationLayer {
  id: string;
  label: string;
  currentAngle: number; // 0, 90, 180, 270
  targetAngle: number;
  offsetX: number; // -2..2
  offsetY: number; // -2..2
}

export interface DodgeBurnSpot {
  id: string;
  label: string;
  mode: 'dodge' | 'burn'; // 遮挡减光 vs 局部加曝
  xPercent: number;
  yPercent: number;
}

export interface EvidenceCard {
  id: string;
  label: string;
  caption: string;
  kind: 'cause' | 'moment' | 'truth';
}

export interface DeductionPair {
  causeId: string;
  momentId: string;
  truthId: string;
}

export type ChapterSpecialtyKind =
  | 'viewfinder'
  | 'heat_ink'
  | 'cyan_uv'
  | 'fog_nd'
  | 'overlay_diff'
  | 'dual_light';

export interface ChapterTheme {
  accentHex: string;
  filmStock: string;
  motifLabel: string;
  negativeTitle: string;
  atmosphereHint: string;
}

export interface ChapterSpecialty {
  kind: ChapterSpecialtyKind;
  title: string;
  instruction: string;
  completionLabel: string;
}

export interface ChapterData {
  id: number;
  actTitle: string;
  title: string;
  solarTerm: string;
  clientName: string;
  moodTheme: 'autumn' | 'rain' | 'frost';
  theme: ChapterTheme;
  specialty: ChapterSpecialty;
  summary: string;
  prologueLines: DialogueLine[];
  developMethod: DevelopMethod;
  targetTempC: number;
  targetDevelopSeconds: number;
  darkroomCue: {
    developing: string;
    stopBath: string;
    fixed: string;
  };
  photoTitle: string;
  photoCaption: string;
  photoMotif: 'family' | 'letter' | 'piano' | 'train' | 'medical' | 'finale';
  photoUrl: string;
  loupeInscription: string;
  hotspots: Hotspot[];
  negativeNodes: NegativeRoomNode[];
  restorationLayers: RestorationLayer[];
  dodgeBurnSpots: DodgeBurnSpot[];
  evidenceCards: EvidenceCard[];
  keyEvidencePrompt: string;
  keyEvidenceOptions: { id: string; label: string; isCorrect: boolean }[];
  solution: DeductionPair;
  grandmaHint: string;
  closingNarration: DialogueLine[];
  rewardCoins: number;
  rewardHeartfelt: number;
  rewardCharId: string;
}

export interface ChapterProgress {
  exploredHotspots: string[];
  darkroomGrade: DevelopGrade | null;
  darkroomScore: number;
  negativeNodesRead: string[];
  restored: boolean;
  deduced: boolean;
  wrongDeductions: number;
  albumPlaced: boolean;
  endingChoice?: 'step_into_spring' | 'stay_in_darkroom';
}

export interface CharacterData {
  id: string;
  name: string;
  role: string;
  eraYear: string;
  portraitUrl: string;
  representativeTitle: string;
  representativeDesc: string;
  monologues: { stage: ClarityStage; minLevel: number; text: string }[];
}

export interface CharacterState {
  id: string;
  level: number;
  exp: number;
  shards: number;
}

export interface StudioUpgrade {
  id: 'lens' | 'tray' | 'signboard';
  name: string;
  description: string;
  level: number;
  maxLevel: number;
  baseCost: number;
}

export interface CassetteTape {
  id: string;
  title: string;
  year: string;
  unlockRequirementText: string;
  requiredPlacedChapters: number;
  transcript: string[];
}

export interface Inventory {
  coins: number;       // 零钱
  heartfelt: number;   // 心意 (non-purchasable)
  developer: number;   // 显影液 (max 120)
  silverSalt: number;  // 银盐
  photoPaper: number;  // 相纸
}

export interface DarkroomAttemptInput {
  tempC: number;
  targetTempC: number;
  agitationHits: number;
  agitationTargetHits: number;
  agitationAccuracy: number; // 0..1
  heldSeconds: number;
  targetSeconds: number;
}

export interface DarkroomResult {
  score: number;
  grade: DevelopGrade;
  tempScore: number;
  agitationScore: number;
  timingScore: number;
  overexposed: boolean;
  underexposed: boolean;
  feedback: string;
  silverSaltEarned: number;
  paperEarned: number;
  shardsEarned: number;
}
