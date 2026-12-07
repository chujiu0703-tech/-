import type {
  ChapterSpecialtyKind,
  CharacterState,
  ChapterProgress,
  ClarityStage,
  DarkroomAttemptInput,
  DarkroomResult,
  DeductionPair,
  EmotionTag,
  RestorationLayer,
} from './types';

export const MAX_DEVELOPER = 120;
export const MAX_CHARACTER_LEVEL = 60;

/**
 * Evaluates darkroom developing performance across 3 tactile parameters:
 * 1) Chemical temperature (18-24°C, penalized if too hot -> overexposed)
 * 2) Tray agitation rhythm accuracy
 * 3) Exposure duration relative to contrast peak
 * Never destroys materials — failure only softens the grade to B.
 */
export function evaluateDarkroomDevelopment(
  input: DarkroomAttemptInput
): DarkroomResult {
  const tempDiff = Math.abs(input.tempC - input.targetTempC);
  // Steep overexposure penalty if hotter than target + 1.5°C
  const overTempPenalty = input.tempC > input.targetTempC + 1.2 ? 12 : 0;
  const tempScore = Math.max(0, Math.min(100, Math.round(100 - tempDiff * 24 - overTempPenalty)));

  const hitRatio =
    input.agitationTargetHits > 0
      ? Math.min(1, input.agitationHits / input.agitationTargetHits)
      : 1;
  const clampedAccuracy = Math.max(0, Math.min(1, input.agitationAccuracy));
  const agitationScore = Math.round((hitRatio * 0.45 + clampedAccuracy * 0.55) * 100);

  const timeDiff = Math.abs(input.heldSeconds - input.targetSeconds);
  const timingScore = Math.max(0, Math.min(100, Math.round(100 - timeDiff * 30)));

  const score = Math.round(tempScore * 0.3 + agitationScore * 0.3 + timingScore * 0.4);
  const overexposed =
    input.heldSeconds > input.targetSeconds + 0.9 || input.tempC >= input.targetTempC + 1.8;
  const underexposed = input.heldSeconds < input.targetSeconds - 0.9;

  let grade: 'S' | 'A' | 'B' = 'B';
  if (score >= 84 && !overexposed && !underexposed) {
    grade = 'S';
  } else if (score >= 62) {
    grade = 'A';
  }

  let feedback = '药液均匀漫过相纸，银盐颗粒稳稳定住了那一秒的光。';
  if (grade === 'B') {
    if (overexposed) {
      feedback = '显影稍过头了些，高光处泛白，不过底片里的轮廓还在，改天再洗一遍也无妨。';
    } else if (underexposed) {
      feedback = '起盘略早了半拍，影子还藏在银雾里，但已经能辨出当年的神情。';
    } else {
      feedback = '温度或摇盘节奏略微偏了些，好在旧相纸宽容，留住了七分真切。';
    }
  } else if (grade === 'A') {
    feedback = '层次温润分明，暗部留着细微的呼吸感，是一张拿得出手的好片子。';
  }

  const silverSaltEarned = grade === 'S' ? 28 : grade === 'A' ? 20 : 14;
  const paperEarned = grade === 'S' ? 3 : 2;
  const shardsEarned = grade === 'S' ? 4 : grade === 'A' ? 3 : 2;

  return {
    score,
    grade,
    tempScore,
    agitationScore,
    timingScore,
    overexposed,
    underexposed,
    feedback,
    silverSaltEarned,
    paperEarned,
    shardsEarned,
  };
}

/**
 * Exponential 1.08 growth curve per design spec:
 * Nodes sit at Lv 1 / 10 / 25 / 40 / 60.
 */
export function calculateCharacterExpForLevel(level: number): number {
  const safeLevel = Math.max(1, Math.min(MAX_CHARACTER_LEVEL, Math.floor(level)));
  return Math.round(24 * Math.pow(1.08, safeLevel - 1));
}

export function getClarityStage(level: number): ClarityStage {
  if (level >= 60) return '永恒';
  if (level >= 40) return '定影';
  if (level >= 25) return '清晰';
  if (level >= 10) return '初显';
  return '模糊';
}

export function getClarityFilterValues(level: number): {
  blurPx: number;
  sepia: number;
  contrast: number;
  meterDegrees: number;
} {
  const ratio = Math.max(0, Math.min(1, (level - 1) / (MAX_CHARACTER_LEVEL - 1)));
  return {
    blurPx: Number((3.8 * (1 - ratio)).toFixed(2)),
    sepia: Number((0.42 * (1 - ratio * 0.7)).toFixed(2)),
    contrast: Number((0.92 + ratio * 0.12).toFixed(2)),
    meterDegrees: Math.round(-65 + ratio * 130),
  };
}

export interface FixingCost {
  shards: number;
  silverSalt: number;
  photoPaper: number;
}

export function getFixingCost(level: number): FixingCost {
  return {
    shards: 1 + Math.floor(level / 15),
    silverSalt: 8 + Math.floor(level * 0.8),
    photoPaper: 1,
  };
}

export function canApplyFixing(
  charState: CharacterState,
  silverSalt: number,
  photoPaper: number
): boolean {
  if (charState.level >= MAX_CHARACTER_LEVEL) return false;
  const cost = getFixingCost(charState.level);
  return (
    charState.shards >= cost.shards &&
    silverSalt >= cost.silverSalt &&
    photoPaper >= cost.photoPaper
  );
}

export function applyFixingStep(
  charState: CharacterState,
  silverSalt: number,
  photoPaper: number,
  expGain = 40
): {
  nextChar: CharacterState;
  nextSilverSalt: number;
  nextPhotoPaper: number;
  leveledUp: boolean;
  levelsGained: number;
} {
  if (!canApplyFixing(charState, silverSalt, photoPaper)) {
    return {
      nextChar: charState,
      nextSilverSalt: silverSalt,
      nextPhotoPaper: photoPaper,
      leveledUp: false,
      levelsGained: 0,
    };
  }

  const cost = getFixingCost(charState.level);
  let level = charState.level;
  let exp = charState.exp + expGain;
  let levelsGained = 0;

  while (level < MAX_CHARACTER_LEVEL) {
    const needed = calculateCharacterExpForLevel(level);
    if (exp >= needed) {
      exp -= needed;
      level += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }
  if (level >= MAX_CHARACTER_LEVEL) {
    exp = 0;
  }

  return {
    nextChar: {
      ...charState,
      level,
      exp,
      shards: charState.shards - cost.shards,
    },
    nextSilverSalt: silverSalt - cost.silverSalt,
    nextPhotoPaper: photoPaper - cost.photoPaper,
    leveledUp: levelsGained > 0,
    levelsGained,
  };
}

export function isLayerAligned(layer: RestorationLayer): boolean {
  const normalized = ((layer.currentAngle % 360) + 360) % 360;
  const target = ((layer.targetAngle % 360) + 360) % 360;
  return normalized === target && layer.offsetX === 0 && layer.offsetY === 0;
}

export function isRestorationComplete(layers: RestorationLayer[]): boolean {
  return layers.length > 0 && layers.every(isLayerAligned);
}

/**
 * Gentle Deduction Rule:
 * Wrong links do not punish with defeat; after 2 wrong attempts Grandma's hint surfaces.
 */
export function evaluateDeductionChain(
  attempt: Partial<DeductionPair>,
  solution: DeductionPair,
  priorWrongCount: number
): {
  solved: boolean;
  wrongCount: number;
  showHint: boolean;
  message: string;
} {
  if (!attempt.causeId || !attempt.momentId || !attempt.truthId) {
    return {
      solved: false,
      wrongCount: priorWrongCount,
      showHint: priorWrongCount >= 2,
      message: '请先将“前因 · 瞬间 · 真相”三枚线索放入心证板。',
    };
  }

  const solved =
    attempt.causeId === solution.causeId &&
    attempt.momentId === solution.momentId &&
    attempt.truthId === solution.truthId;

  if (solved) {
    return {
      solved: true,
      wrongCount: priorWrongCount,
      showHint: false,
      message: '因果串连成了清晰的底片——原来那天的沉默，是这样来的。',
    };
  }

  const nextWrong = priorWrongCount + 1;
  return {
    solved: false,
    wrongCount: nextWrong,
    showHint: nextWrong >= 2,
    message:
      nextWrong >= 2
        ? '相纸轻轻失焦了些，不过外婆在桌角留下了手写批注。'
        : '连线稍微错位，照片边缘微微泛灰，再细看一眼线索吧。',
  };
}

export function computeChapterCompletionRatio(
  progress: ChapterProgress,
  totalHotspots: number,
  totalNegativeNodes: number
): number {
  const steps = 6;
  let score = 0;
  if (totalHotspots > 0) {
    score += Math.min(1, progress.exploredHotspots.length / totalHotspots);
  }
  if (progress.darkroomGrade !== null) score += 1;
  if (totalNegativeNodes > 0) {
    score += Math.min(1, progress.negativeNodesRead.length / totalNegativeNodes);
  }
  if (progress.restored) score += 1;
  if (progress.deduced) score += 1;
  if (progress.albumPlaced) score += 1;
  return Math.round((score / steps) * 100);
}

export function getUpgradeCost(baseCost: number, currentLevel: number): number {
  return Math.round(baseCost * Math.pow(1.45, currentLevel - 1));
}

export function computeDailyCommissionReward(studioReputationLevel: number): {
  coins: number;
  silverSalt: number;
  developerCost: number;
} {
  return {
    coins: 30 + studioReputationLevel * 12,
    silverSalt: 12 + studioReputationLevel * 4,
    developerCost: 12,
  };
}

export const EMOTION_TAGS: EmotionTag[] = ['释然', '微酸', '怀念', '沉默', '温柔'];

const MARGIN_NOTE_TEMPLATES: Record<EmotionTag, Record<number, string>> = {
  释然: {
    1: '相纸晾干时，外婆笑纹里的风好像也轻了。有些告别不必等当面，看清了便算重逢。',
    2: '那封信终于在记忆里落了邮戳。雨停之后，临水巷的石板路还会照常反光。',
    3: '琴声没有停在1994年，它只是换成了卡带里的沙沙底噪，陪人继续往前走。',
    4: '绿皮车开远以后，站台上的怀表终于重新走动。原来没赶上的那一班，并没有带走全部答案。',
    5: '旧病历夹层里的那行小字亮起来时，十年的雨雪好像一下子就化了。',
    6: '红灯熄灭又亮起。不管推开门走向春天，还是留在暗房守夜，这卷底片终于不再过曝。',
  },
  微酸: {
    1: '定影液凉得像秋水。原来大人把照片剪去一角，是为了不让孩子看到没寄出的车票。',
    2: '红邮筒还是那样站着，只是收信的人换了城市，发信的人学会了低头赶路。',
    3: '旧琴键按下去还有一点回响，可惜最想弹给的那个人，已经听不见现场了。',
    4: '晚点了十七分钟的站台风很大，怀表盖内侧那张一寸照已经磨淡了边角。',
    5: '十年前谁也没说破那夜调换的药单，各自背着愧疚走过了整整十个冬天。',
    6: '原来外婆用三十年替我定过一次影，而我居然直到今天才认出她指尖的药水疤。',
  },
  怀念: {
    1: '八八年立秋的风吹过白墙，老风车和冰棍纸的味道，都被这一格底片悄悄留住了。',
    2: '甜汤摊的热气和BB机的嘀嘀声混在一起，1998年的夏天其实离我们并不远。',
    3: '磁带转动的时候，好像还能看见少年趴在琴盖上写谱子的侧影。',
    4: '铁轨尽头还留着1992年广播里的报站女声，一声声穿过老木窗。',
    5: '白大褂口袋里的手电筒光束很暖，照亮过凌晨两点整条医院走廊。',
    6: '临水巷的铜门铃、木柜台、红灯下的药盘——每一格都像童年午后没醒的梦。',
  },
  沉默: {
    1: '暗房红灯下最适合不说话。有些话没写进信纸，反倒被银盐一笔一划留在了底片上。',
    2: '她把信折成很小的一方，我也替她把那句“保重”折进了相册夹层。',
    3: '有些心事不需要被大声讲出来，只要知道曾经有人认真听过，就够了。',
    4: '老周伯捧着怀表坐在长椅上，很久没说话，只是替我合上了相册。',
    5: '有些愧疚比夜色还深，直到微缩胶片重新对焦，才听见一声迟到的“不怪你”。',
    6: '当我知道自己也是底片里走出来的人，整个暗房忽然安静得只剩显影液的水声。',
  },
  温柔: {
    1: '原来外婆一直站在镜头后面，把最亮的一束光留给相框里的人。',
    2: '谢谢你替那年夏末的雨天留下一张底片——原来被人记住，是这样暖的事。',
    3: '所有走散的人，大概都在某一张尚未冲洗的胶卷里，安静地等一次显影。',
    4: '他在站台留下的不是遗憾，是怕父亲路上着凉才塞进背包里的那件旧毛衣。',
    5: '那支没亮过红灯的旧手电，原来一直替当年慌乱的实习生照着退路。',
    6: '愿我们都能在被银盐温柔定影之后，不害怕忘记，也不害怕天亮。',
  },
};

export function generateAlbumMarginNote(
  chapterId: number,
  emotion: EmotionTag,
  customNote: string
): string {
  const cleaned = customNote.trim();
  const base =
    MARGIN_NOTE_TEMPLATES[emotion]?.[chapterId] ??
    '把模糊的昨天洗干净以后，相册又多了一页可以翻看的晴天。';
  if (!cleaned) {
    return `【侧记 · ${emotion}】${base}`;
  }
  const snippet = cleaned.length > 36 ? `${cleaned.slice(0, 36)}…` : cleaned;
  return `【侧记 · ${emotion}】${base}（记：“${snippet}”）`;
}

/**
 * Evaluates full 3-bath darkroom sequence (Developer + Stop Bath + Fixer lock).
 * Quick stop-bath neutralization prevents over-development drift and awards bonus.
 */
export function applyStopAndFixBonus(
  baseResult: DarkroomResult,
  stopBathDelaySec: number,
  didFixerRinse: boolean
): DarkroomResult {
  const stopPenalty = stopBathDelaySec > 4 ? 8 : 0;
  const fixBonus = didFixerRinse ? 4 : -6;
  const adjustedScore = Math.max(
    45,
    Math.min(100, baseResult.score - stopPenalty + fixBonus)
  );
  const grade: 'S' | 'A' | 'B' =
    adjustedScore >= 84 && !baseResult.overexposed && !baseResult.underexposed
      ? 'S'
      : adjustedScore >= 62
        ? 'A'
        : 'B';
  return {
    ...baseResult,
    score: adjustedScore,
    grade,
    silverSaltEarned: grade === 'S' ? 28 : grade === 'A' ? 20 : 14,
    paperEarned: grade === 'S' ? 3 : 2,
    shardsEarned: grade === 'S' ? 4 : grade === 'A' ? 3 : 2,
  };
}

export function isChapterSpecialtySolved(
  kind: ChapterSpecialtyKind,
  value: number
): boolean {
  switch (kind) {
    case 'viewfinder':
      // Empty right chair framing target: 62..78
      return value >= 62 && value <= 78;
    case 'heat_ink':
      // Heat reveal ink >= 85%
      return value >= 85;
    case 'cyan_uv':
      // UV lamp arc locked at 115..125 deg
      return value >= 115 && value <= 125;
    case 'fog_nd':
      // ND filter density 1.6..2.2 EV
      return value >= 16 && value <= 22;
    case 'overlay_diff':
      // Dual-negative overlay locked at 45..55% split
      return value >= 45 && value <= 55;
    case 'dual_light':
      // Crimson / Daylight balance at 45..55%
      return value >= 45 && value <= 55;
  }
}

/**
 * Checks whether all optical restoration conditions are satisfied:
 * 1) All layers aligned (angle + X/Y offsets)
 * 2) Enlarger aperture focus ring inside crisp depth-of-field [5.6, 8.0]
 * 3) All local dodge/burn emulsion spots retouched
 * 4) Chapter-specific optical specialty puzzle solved
 */
export function isFullOpticalRestorationComplete(
  layers: RestorationLayer[],
  apertureF: number,
  retouchedSpotIds: string[],
  requiredSpotIds: string[],
  specialtySolved = true
): boolean {
  const layersOk = isRestorationComplete(layers);
  const focusOk = apertureF >= 5.6 && apertureF <= 8.0;
  const spotsOk = requiredSpotIds.every((id) => retouchedSpotIds.includes(id));
  return layersOk && focusOk && spotsOk && specialtySolved;
}

