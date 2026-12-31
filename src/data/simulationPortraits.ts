import simFaceManYoung from "../assets/images/sim_face_man_young_1796036225257.jpg";
import simFaceManMid from "../assets/images/sim_face_man_mid_1796036227089.jpg";
import simFaceManSenior from "../assets/images/sim_face_man_senior_1796036225325.jpg";
import simFaceWomanYoung from "../assets/images/sim_face_woman_young_1796036226214.jpg";
import simFaceWomanAdult from "../assets/images/sim_face_woman_adult_1796036225538.jpg";
import simFaceWomanMature from "../assets/images/sim_face_woman_mature_1796036226929.jpg";

export function getSimulationPatientPhotoUrl(gender?: string, age?: number): string {
  const g = String(gender || "").toLowerCase();
  const numericAge = Number(age) || 32;
  const isWoman =
    g.includes("woman") ||
    g.includes("femme") ||
    g.includes("female") ||
    g === "f";

  if (isWoman) {
    if (numericAge < 27) return simFaceWomanYoung;
    if (numericAge < 38) return simFaceWomanAdult;
    return simFaceWomanMature;
  }

  if (numericAge < 36) return simFaceManYoung;
  if (numericAge < 50) return simFaceManMid;
  return simFaceManSenior;
}
