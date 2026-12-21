import type { PatientState } from '../core/patientStore';
import type { RiskLevel, SummaryFragment } from '../core/types';
import { evaluateChildPughFromPatient } from '../scores/child-pugh/logic';
import { evaluateMeldFromPatient } from '../scores/meld/logic';
import { evaluateAlbiFromPatient } from '../scores/albi/logic';
import { evaluateFib4FromPatient } from '../scores/fib4/logic';
import { calculateGbs } from '../scores/gbs/logic';
import { calculateRockall } from '../scores/rockall/logic';
import { calculateAims65 } from '../scores/aims65/logic';
import { evaluateForrest } from '../scores/forrest/logic';
import { calculateBisap } from '../scores/bisap/logic';
import { calculateMarshall } from '../scores/marshall/logic';

export interface BundleEvaluatedItem {
  scoreId: string;
  badgeLabel: string;
  valueText: string;
  riskLevel: RiskLevel;
  summary: SummaryFragment;
}

export function evaluateAims65Safe(patient: PatientState) {
  return calculateAims65({
    alb: patient.alb,
    albUnit: patient.albUnit,
    inr: patient.inr,
    coagulationMode: patient.coagulationMode,
    alteredMental: patient.aimsAlteredMental,
    sbp: patient.sbp,
    age: patient.age,
  });
}

/**
 * 纯函数分发：基于当前 PatientState 实时计算组合包内单项评分的 SummaryFragment 与展示徽标
 */
export function evaluateBundleScore(
  scoreId: string,
  patient: PatientState
): BundleEvaluatedItem {
  switch (scoreId) {
    case 'child-pugh': {
      const res = evaluateChildPughFromPatient(patient);
      return {
        scoreId,
        badgeLabel: 'Child-Pugh',
        valueText: `${res.grade}级 ${res.totalScore}分`,
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    case 'meld': {
      const ev = evaluateMeldFromPatient(patient);
      if (ev.valid) {
        return {
          scoreId,
          badgeLabel: ev.result.primaryLabel,
          valueText: `${ev.result.primaryScore}分`,
          riskLevel: ev.result.riskLevel,
          summary: ev.summary,
        };
      }
      return {
        scoreId,
        badgeLabel: 'MELD',
        valueText: '待完善',
        riskLevel: 'neutral',
        summary: ev.summary,
      };
    }

    case 'albi': {
      const ev = evaluateAlbiFromPatient(patient);
      if (ev.valid) {
        return {
          scoreId,
          badgeLabel: 'ALBI',
          valueText: `${ev.result.mAlbiGrade}级 (${ev.result.scoreText})`,
          riskLevel: ev.result.riskLevel,
          summary: ev.summary,
        };
      }
      return {
        scoreId,
        badgeLabel: 'ALBI',
        valueText: '待完善',
        riskLevel: 'neutral',
        summary: ev.summary,
      };
    }

    case 'fib4': {
      const ev = evaluateFib4FromPatient(patient);
      if (ev.valid) {
        return {
          scoreId,
          badgeLabel: 'FIB-4',
          valueText: `${ev.result.scoreText} ${ev.result.categoryShortLabel}`,
          riskLevel: ev.result.riskLevel,
          summary: ev.summary,
        };
      }
      return {
        scoreId,
        badgeLabel: 'FIB-4',
        valueText: '待完善',
        riskLevel: 'neutral',
        summary: ev.summary,
      };
    }

    case 'gbs': {
      const res = calculateGbs({
        urea: patient.urea,
        ureaUnit: patient.ureaUnit,
        hb: patient.hb,
        hbUnit: patient.hbUnit,
        sex: patient.sex,
        sbp: patient.sbp,
        hr: patient.hr,
        melena: patient.gbsMelena,
        syncope: patient.gbsSyncope,
        liverDisease: patient.gbsLiverDisease,
        heartFailure: patient.gbsHeartFailure,
      });
      return {
        scoreId,
        badgeLabel: 'GBS',
        valueText: res.complete ? `${res.score}分 ${res.riskLabel}` : `已计${res.score}分`,
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    case 'rockall': {
      const res = calculateRockall({
        age: patient.age,
        sbp: patient.sbp,
        hr: patient.hr,
        comorbidity: patient.rockallComorbidity,
        diagnosis: patient.rockallDiagnosis,
        srh: patient.rockallSrh,
      });
      const valueText =
        res.fullScore !== null
          ? `完整${res.fullScore}分 ${res.riskLabel}`
          : res.clinicalComplete
            ? `临床${res.clinicalScore}分 ${res.riskLabel}`
            : '待补全';
      return {
        scoreId,
        badgeLabel: 'Rockall',
        valueText,
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    case 'aims65': {
      const res = evaluateAims65Safe(patient);
      return {
        scoreId,
        badgeLabel: 'AIMS65',
        valueText: res.complete ? `${res.score}分 ${res.riskLabel}` : `已计${res.score}分`,
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    case 'forrest': {
      const res = evaluateForrest(patient.forrestGrade);
      return {
        scoreId,
        badgeLabel: 'Forrest',
        valueText: res.grade ? `${res.grade}级` : '未选',
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    case 'bisap': {
      const res = calculateBisap({
        urea: patient.urea,
        ureaUnit: patient.ureaUnit,
        impairedMental: patient.bisapImpairedMental,
        sirs: {
          temp: patient.bisapSirsTemp,
          hr: patient.bisapSirsHr,
          resp: patient.bisapSirsResp,
          wbc: patient.bisapSirsWbc,
        },
        age: patient.age,
        pleuralEffusion: patient.bisapPleuralEffusion,
      });
      return {
        scoreId,
        badgeLabel: 'BISAP',
        valueText: res.complete ? `${res.score}分 ${res.gradeLabel}` : '待补全',
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    case 'marshall': {
      const res = calculateMarshall({
        pao2: patient.pao2,
        fio2: patient.fio2,
        cr: patient.cr,
        crUnit: patient.crUnit,
        cvState: patient.marshallCvState,
      });
      return {
        scoreId,
        badgeLabel: 'Marshall',
        valueText: res.complete
          ? res.hasOrganFailure
            ? `${res.totalScore}分 器官衰竭`
            : `${res.totalScore}分 无衰竭`
          : '待补全',
        riskLevel: res.riskLevel,
        summary: res.summary,
      };
    }

    default:
      return {
        scoreId,
        badgeLabel: scoreId,
        valueText: '待评估',
        riskLevel: 'neutral',
        summary: {
          scoreId,
          shortLabel: scoreId,
          shortLine: `${scoreId} 待评估`,
          fullLine: `${scoreId}：暂无评估数据。`,
          complete: false,
          riskLevel: 'neutral',
        },
      };
  }
}
