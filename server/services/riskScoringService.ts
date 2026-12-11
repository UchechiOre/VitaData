import { collection, doc, getDocs, setDoc, query } from "firebase/firestore";
import { db, isRealFirebase } from "../config/firebase";

export interface HistoricalRisk {
  riskId: string;
  areaName: string;
  date: string;
  foodSecurity: number; // 0-100 index (Higher is worse/higher risk or better? In the UI: overallRisk score higher is higher risk)
  health: number;
  education: number;
  income: number;
  overallRisk: number;
}

const mockHistoricalRisks: HistoricalRisk[] = [
  { riskId: "km-1", areaName: "Kano Municipal", date: "2026-05-22", foodSecurity: 95, health: 88, education: 90, income: 94, overallRisk: 92 },
  { riskId: "kn-1", areaName: "Kano North", date: "2026-05-22", foodSecurity: 80, health: 75, education: 82, income: 76, overallRisk: 78 },
  { riskId: "ks-1", areaName: "Kano South", date: "2026-05-22", foodSecurity: 68, health: 60, education: 70, income: 62, overallRisk: 65 },
  { riskId: "kb-1", areaName: "Kumbotso", date: "2026-05-22", foodSecurity: 60, health: 55, education: 58, income: 59, overallRisk: 58 },
  { riskId: "dl-1", areaName: "Dala", date: "2026-05-22", foodSecurity: 38, health: 32, education: 35, income: 35, overallRisk: 35 }
];

export async function getRisksSummary(): Promise<HistoricalRisk[]> {
  if (isRealFirebase && db) {
    try {
      const snap = await getDocs(collection(db, "historicalRisks"));
      if (snap.empty) {
        // Boostrap the DB with base mock values so the database is pre-populated
        for (const item of mockHistoricalRisks) {
          await setDoc(doc(db, "historicalRisks", item.riskId), item);
        }
        return mockHistoricalRisks;
      }
      const data: HistoricalRisk[] = [];
      snap.forEach((d) => {
        const item = d.data() as HistoricalRisk;
        data.push({
          ...item,
          riskId: d.id
        });
      });
      return data;
    } catch (e) {
      console.error("[Risk Scoring Service Exception]: Unable to retrieve risks from DB, using fallback", e);
      return mockHistoricalRisks;
    }
  } else {
    return mockHistoricalRisks;
  }
}

export async function updateRiskData(riskId: string, updates: Partial<HistoricalRisk>): Promise<void> {
  if (isRealFirebase && db) {
    try {
      await setDoc(doc(db, "historicalRisks", riskId), updates, { merge: true });
    } catch (e) {
      console.error(`[Risk Scoring Service Exception]: Failed updating doc ${riskId}`, e);
    }
  } else {
    const foundIdx = mockHistoricalRisks.findIndex((item) => item.riskId === riskId);
    if (foundIdx !== -1) {
      mockHistoricalRisks[foundIdx] = { ...mockHistoricalRisks[foundIdx], ...updates };
    }
  }
}
