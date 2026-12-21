import { describe, expect, it } from 'vitest';
import { INITIAL_PATIENT_STATE } from '../core/patientStore';
import { BUNDLES, getBundleById, searchBundles } from './bundles';
import {
  SCORES,
  SCORE_MAP,
  countMatchedSharedKeys,
  getScoreById,
  searchScores,
} from './scores';

describe('GastroScore 注册表完整性', () => {
  it('注册全部 11 项 P0 评分且 ID 唯一', () => {
    expect(SCORES).toHaveLength(11);

    const ids = SCORES.map((s) => s.id);
    expect(new Set(ids).size).toBe(11);

    const expectedIds = [
      'child-pugh',
      'meld',
      'albi',
      'fib4',
      'gbs',
      'rockall',
      'aims65',
      'forrest',
      'bisap',
      'marshall',
      'mayo',
    ];
    for (const id of expectedIds) {
      expect(SCORE_MAP[id]).toBeDefined();
      expect(getScoreById(id)?.id).toBe(id);
    }
  });

  it('每项评分的指南出处与 caveats 临床警示均非空', () => {
    for (const score of SCORES) {
      expect(score.name.trim().length).toBeGreaterThan(0);
      expect(score.enName.trim().length).toBeGreaterThan(0);
      expect(score.description.trim().length).toBeGreaterThan(0);
      expect(score.guidelines.length).toBeGreaterThan(0);

      for (const guide of score.guidelines) {
        expect(guide.org.trim().length).toBeGreaterThan(0);
        expect(guide.title.trim().length).toBeGreaterThan(0);
        expect(guide.year.trim().length).toBeGreaterThan(0);
        expect(guide.caveats.length).toBeGreaterThan(0);
        for (const caveat of guide.caveats) {
          expect(caveat.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('3 大联评组合包的所有 scoreIds 均存在于注册表且共享指标无重复', () => {
    expect(BUNDLES).toHaveLength(3);
    expect(getBundleById('cirrhosis')?.scoreIds).toEqual([
      'child-pugh',
      'meld',
      'albi',
      'fib4',
    ]);
    expect(getBundleById('ugib')?.scoreIds).toEqual([
      'gbs',
      'rockall',
      'aims65',
      'forrest',
    ]);
    expect(getBundleById('pancreatitis')?.scoreIds).toEqual([
      'bisap',
      'marshall',
    ]);

    for (const bundle of BUNDLES) {
      expect(bundle.scoreIds.length).toBeGreaterThanOrEqual(2);
      expect(new Set(bundle.scoreIds).size).toBe(bundle.scoreIds.length);
      for (const scoreId of bundle.scoreIds) {
        expect(SCORE_MAP[scoreId]).toBeDefined();
      }
      expect(bundle.sharedKeys.length).toBeGreaterThan(0);
      expect(new Set(bundle.sharedKeys).size).toBe(bundle.sharedKeys.length);
    }
  });
});

describe('searchScores 与 searchBundles 检索准确性', () => {
  it('常见关键词（gbs / bisap / fib4 / ggh / mayo / 出血）命中准确', () => {
    expect(searchScores('gbs').map((s) => s.id)).toContain('gbs');
    expect(searchScores('bisap').map((s) => s.id)).toContain('bisap');
    expect(searchScores('fib4').map((s) => s.id)).toContain('fib4');
    expect(searchScores('ggh').map((s) => s.id)).toContain('child-pugh');
    expect(searchScores('mayo').map((s) => s.id)).toContain('mayo');

    const bleedingHits = searchScores('出血').map((s) => s.id);
    expect(bleedingHits).toEqual(
      expect.arrayContaining(['gbs', 'rockall', 'aims65', 'forrest'])
    );
  });

  it('支持按亚专科过滤及大小写不敏感匹配', () => {
    const liverAll = searchScores('', 'liver');
    expect(liverAll.map((s) => s.id)).toEqual([
      'child-pugh',
      'meld',
      'albi',
      'fib4',
    ]);

    const ibdOnly = searchScores('MAYO', 'ibd');
    expect(ibdOnly.map((s) => s.id)).toEqual(['mayo']);

    const mismatch = searchScores('gbs', 'liver');
    expect(mismatch).toHaveLength(0);
  });

  it('联评组合包检索可按临床场景词准确命中', () => {
    expect(searchBundles('肝硬化').map((b) => b.id)).toContain('cirrhosis');
    expect(searchBundles('出血').map((b) => b.id)).toContain('ugib');
    expect(searchBundles('胰腺炎').map((b) => b.id)).toContain('pancreatitis');
  });
});

describe('countMatchedSharedKeys 共享池命中统计', () => {
  it('空患者状态时各项评分均不误报命中', () => {
    for (const score of SCORES) {
      const { matched } = countMatchedSharedKeys(score, INITIAL_PATIENT_STATE);
      expect(matched).toBe(0);
    }
  });

  it('录入化验后准确统计已命中共享指标数量', () => {
    const patient = {
      ...INITIAL_PATIENT_STATE,
      tbil: '42',
      alb: '30',
      inr: '1.6',
      urea: '9.5',
      hb: '88',
    };

    const albiHit = countMatchedSharedKeys(SCORE_MAP.albi, patient);
    expect(albiHit).toEqual({ matched: 2, total: 2 });

    const cpHit = countMatchedSharedKeys(SCORE_MAP['child-pugh'], patient);
    expect(cpHit).toEqual({ matched: 3, total: 3 });

    const gbsHit = countMatchedSharedKeys(SCORE_MAP.gbs, patient);
    expect(gbsHit).toEqual({ matched: 2, total: 4 });

    const forrestHit = countMatchedSharedKeys(SCORE_MAP.forrest, patient);
    expect(forrestHit).toEqual({ matched: 0, total: 0 });
  });
});
