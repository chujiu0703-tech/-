import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFixingStep,
  applyStopAndFixBonus,
  calculateCharacterExpForLevel,
  canApplyFixing,
  computeChapterCompletionRatio,
  evaluateDarkroomDevelopment,
  evaluateDeductionChain,
  generateAlbumMarginNote,
  getClarityStage,
  isChapterSpecialtySolved,
  isFullOpticalRestorationComplete,
  isRestorationComplete,
} from './rules';

test('evaluateDarkroomDevelopment awards S grade on peak temperature, agitation, and timing', () => {
  const result = evaluateDarkroomDevelopment({
    tempC: 20.5,
    targetTempC: 20.5,
    agitationHits: 6,
    agitationTargetHits: 6,
    agitationAccuracy: 0.95,
    heldSeconds: 4.5,
    targetSeconds: 4.5,
  });

  assert.equal(result.grade, 'S');
  assert.ok(result.score >= 90);
  assert.equal(result.overexposed, false);
  assert.equal(result.underexposed, false);
  assert.equal(result.silverSaltEarned, 28);
});

test('evaluateDarkroomDevelopment softens grade to B without destroying materials when overexposed', () => {
  const result = evaluateDarkroomDevelopment({
    tempC: 23.5,
    targetTempC: 20.5,
    agitationHits: 2,
    agitationTargetHits: 6,
    agitationAccuracy: 0.4,
    heldSeconds: 6.4,
    targetSeconds: 4.5,
  });

  assert.equal(result.grade, 'B');
  assert.equal(result.overexposed, true);
  assert.ok(result.silverSaltEarned > 0);
  assert.ok(result.paperEarned > 0);
});

test('applyStopAndFixBonus penalizes delayed stop bath and rewards fixer rinse', () => {
  const base = evaluateDarkroomDevelopment({
    tempC: 20.0,
    targetTempC: 20.0,
    agitationHits: 6,
    agitationTargetHits: 6,
    agitationAccuracy: 0.9,
    heldSeconds: 4.2,
    targetSeconds: 4.2,
  });
  const locked = applyStopAndFixBonus(base, 1.2, true);
  const delayed = applyStopAndFixBonus(base, 6.0, false);
  assert.ok(locked.score > delayed.score);
});

test('character clarity curve follows 1.08 growth and 5-stage thresholds', () => {
  assert.equal(getClarityStage(1), '模糊');
  assert.equal(getClarityStage(10), '初显');
  assert.equal(getClarityStage(25), '清晰');
  assert.equal(getClarityStage(40), '定影');
  assert.equal(getClarityStage(60), '永恒');

  const lv1 = calculateCharacterExpForLevel(1);
  const lv10 = calculateCharacterExpForLevel(10);
  assert.ok(lv10 > lv1 * 1.8);
});

test('applyFixingStep advances level and deducts shards, silverSalt, and photoPaper', () => {
  const initialChar = { id: 'grandma', level: 1, exp: 0, shards: 3 };
  assert.equal(canApplyFixing(initialChar, 20, 2), true);

  const res = applyFixingStep(initialChar, 20, 2, 30);
  assert.equal(res.leveledUp, true);
  assert.equal(res.nextChar.level, 2);
  assert.equal(res.nextChar.shards, 2);
  assert.equal(res.nextPhotoPaper, 1);
  assert.ok(res.nextSilverSalt < 20);
});

test('gentle deduction chain surfaces Grandma hint after 2 wrong attempts', () => {
  const solution = { causeId: 'c1', momentId: 'm1', truthId: 't1' };

  const miss1 = evaluateDeductionChain({ causeId: 'c2', momentId: 'm1', truthId: 't1' }, solution, 0);
  assert.equal(miss1.solved, false);
  assert.equal(miss1.wrongCount, 1);
  assert.equal(miss1.showHint, false);

  const miss2 = evaluateDeductionChain({ causeId: 'c2', momentId: 'm1', truthId: 't1' }, solution, miss1.wrongCount);
  assert.equal(miss2.solved, false);
  assert.equal(miss2.wrongCount, 2);
  assert.equal(miss2.showHint, true);

  const solved = evaluateDeductionChain(solution, solution, miss2.wrongCount);
  assert.equal(solved.solved, true);
});

test('isRestorationComplete and isFullOpticalRestorationComplete enforce focus ring and dodge/burn spots', () => {
  const alignedLayers = [
    { id: 'l1', label: 'A', currentAngle: 0, targetAngle: 0, offsetX: 0, offsetY: 0 },
    { id: 'l2', label: 'B', currentAngle: 360, targetAngle: 0, offsetX: 0, offsetY: 0 },
  ];
  assert.equal(isRestorationComplete(alignedLayers), true);
  assert.equal(
    isFullOpticalRestorationComplete(alignedLayers, 2.8, ['s1', 's2'], ['s1', 's2']),
    false
  );
  assert.equal(
    isFullOpticalRestorationComplete(alignedLayers, 5.6, ['s1'], ['s1', 's2']),
    false
  );
  assert.equal(
    isFullOpticalRestorationComplete(alignedLayers, 5.6, ['s1', 's2'], ['s1', 's2'], false),
    false
  );
  assert.equal(
    isFullOpticalRestorationComplete(alignedLayers, 5.6, ['s1', 's2'], ['s1', 's2'], true),
    true
  );
  assert.equal(isChapterSpecialtySolved('viewfinder', 70), true);
  assert.equal(isChapterSpecialtySolved('heat_ink', 90), true);
  assert.equal(isChapterSpecialtySolved('cyan_uv', 120), true);
  assert.equal(isChapterSpecialtySolved('fog_nd', 19), true);
  assert.equal(isChapterSpecialtySolved('overlay_diff', 50), true);
  assert.equal(isChapterSpecialtySolved('dual_light', 50), true);
  assert.equal(isChapterSpecialtySolved('viewfinder', 20), false);
});

test('computeChapterCompletionRatio and generateAlbumMarginNote produce deterministic output', () => {
  const pct = computeChapterCompletionRatio(
    {
      exploredHotspots: ['h1', 'h2'],
      darkroomGrade: 'S',
      darkroomScore: 92,
      negativeNodesRead: ['n1'],
      restored: true,
      deduced: false,
      wrongDeductions: 0,
      albumPlaced: false,
    },
    4,
    3
  );
  assert.ok(pct > 40 && pct < 80);

  const margin = generateAlbumMarginNote(2, '温柔', '下雨天的邮筒真好看');
  assert.ok(margin.includes('温柔'));
  assert.ok(margin.includes('下雨天的邮筒真好看'));
});
