const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../../src/components/dossier/PatientEditDossier.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Update imports
content = content.replace(
  'import React from "react";',
  'import React, { useState } from "react";'
);
content = content.replace(
  'import { Save, Activity, Pill, X } from "lucide-react";',
  'import { Save, Activity, Pill, X, ChevronDown, Check } from "lucide-react";'
);
if (!content.includes('COMMON_DISEASES')) {
  content = content.replace(
    'import { getTranslation } from "../../lib/translations";',
    'import { getTranslation } from "../../lib/translations";\nimport { COMMON_DISEASES } from "../../constants";'
  );
}

// 2. Add state inside PatientEditDossier
const stateMarker = 'const t = getTranslation(lang as any).app;';
const stateCode = `const t = getTranslation(lang as any).app;\n  const [showDiseasesDropdown, setShowDiseasesDropdown] = useState(false);`;
content = content.replace(stateMarker, stateCode);

// 3. Replace the medical alert field block
const oldField = `{/* Champ Maladie / Antécédents médicaux */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-rose-300 uppercase tracking-widest px-1 flex items-center gap-1.5">
                <Activity size={12} className="text-rose-400" />
                <span>{lang === "ar" ? "الأمراض و السوابق الطبية" : "Maladies / Antécédents médicaux"}</span>
              </label>
              <input
                type="text"
                placeholder={lang === "ar" ? "مثال: Diabète, Hypertension..." : "Ex: Diabète, Hypertension, Asthme..."}
                className="w-full bg-white/10 border-2 border-rose-400/40 rounded-xl py-2 px-4 outline-none focus:bg-white/30 focus:border-rose-300 transition-all font-bold text-white text-sm placeholder:text-white/40"
                value={
                  medicalAlertsInput !== undefined
                    ? medicalAlertsInput
                    : Array.isArray(editPatientData.medicalAlerts)
                    ? editPatientData.medicalAlerts.join(", ")
                    : (editPatientData.medicalAlerts || "")
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (setMedicalAlertsInput) {
                    setMedicalAlertsInput(val);
                  }
                  setEditPatientData({
                    ...editPatientData,
                    medicalAlerts: val.split(",").map((s) => s.trim()).filter(Boolean),
                  });
                }}
              />
            </div>`;

const newField = `{/* Champ Maladie / Antécédents médicaux avec Dropdown Arrow */}
            {(() => {
              const currentRawAlerts =
                medicalAlertsInput !== undefined
                  ? medicalAlertsInput
                  : Array.isArray(editPatientData.medicalAlerts)
                  ? editPatientData.medicalAlerts.join(", ")
                  : (editPatientData.medicalAlerts || "");
              const activeAlertsList = currentRawAlerts
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);

              return (
                <div className="space-y-1 relative">
                  <label className="text-[10px] font-black text-rose-300 uppercase tracking-widest px-1 flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Activity size={12} className="text-rose-400" />
                      <span>{lang === "ar" ? "الأمراض و السوابق الطبية" : "Maladies / Antécédents médicaux"}</span>
                    </div>
                  </label>
                  
                  <div className="relative w-full flex items-center">
                    <input
                      type="text"
                      placeholder={lang === "ar" ? "مثال: Diabète, Hypertension..." : "Ex: Diabète, Hypertension, Asthme..."}
                      className="w-full bg-white/10 border-2 border-rose-400/40 rounded-xl py-2 pr-10 pl-4 outline-none focus:bg-white/30 focus:border-rose-300 transition-all font-bold text-white text-sm placeholder:text-white/40"
                      value={currentRawAlerts}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (setMedicalAlertsInput) {
                          setMedicalAlertsInput(val);
                        }
                        setEditPatientData({
                          ...editPatientData,
                          medicalAlerts: val.split(",").map((s) => s.trim()).filter(Boolean),
                        });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowDiseasesDropdown(!showDiseasesDropdown)}
                      className="absolute right-2 p-1.5 text-rose-300 hover:text-white hover:bg-white/20 rounded-lg transition-all cursor-pointer flex items-center justify-center"
                      title={lang === "ar" ? "اختر مرض من القائمة" : "Sélectionner dans la liste"}
                    >
                      <ChevronDown
                        size={16}
                        className={\`transition-transform duration-300 \${showDiseasesDropdown ? "rotate-180 text-rose-200" : ""}\`}
                      />
                    </button>
                  </div>

                  {/* Dropdown Menu for Common Diseases */}
                  {showDiseasesDropdown && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-slate-900/95 backdrop-blur-xl border border-rose-400/40 rounded-2xl p-2 shadow-2xl max-h-60 overflow-y-auto space-y-1">
                      <div className="text-[10px] font-black text-rose-300 uppercase tracking-widest px-2 py-1 border-b border-white/10 flex justify-between items-center">
                        <span>{lang === "ar" ? "اختر الأمراض" : "Sélectionner les maladies"}</span>
                        <button
                          type="button"
                          onClick={() => setShowDiseasesDropdown(false)}
                          className="text-white/60 hover:text-white text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-1 pt-1">
                        {COMMON_DISEASES.map((dis) => {
                          const title = lang === "ar" ? (dis.ar || dis.fr) : dis.fr;
                          const isSelected = activeAlertsList.some(
                            (item) => item.toLowerCase() === dis.fr.toLowerCase() || item.toLowerCase() === (dis.ar || "").toLowerCase()
                          );

                          return (
                            <button
                              key={dis.id}
                              type="button"
                              onClick={() => {
                                let updatedList: string[];
                                if (isSelected) {
                                  updatedList = activeAlertsList.filter(
                                    (item) => item.toLowerCase() !== dis.fr.toLowerCase() && item.toLowerCase() !== (dis.ar || "").toLowerCase()
                                  );
                                } else {
                                  updatedList = [...activeAlertsList, title];
                                }
                                const updatedStr = updatedList.join(", ");
                                if (setMedicalAlertsInput) {
                                  setMedicalAlertsInput(updatedStr);
                                }
                                setEditPatientData({
                                  ...editPatientData,
                                  medicalAlerts: updatedList,
                                });
                              }}
                              className={\`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all text-left \${
                                isSelected
                                  ? "bg-rose-500/35 text-white border border-rose-400/60"
                                  : "bg-white/5 text-white/80 hover:bg-white/15 hover:text-white border border-transparent"
                              }\`}
                            >
                              <span className="truncate">{title}</span>
                              {isSelected && <Check size={14} className="text-rose-300 shrink-0 ml-2" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}`;

if (content.includes(oldField)) {
  content = content.replace(oldField, newField);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Successfully added diseases dropdown to PatientEditDossier.tsx!');
} else {
  console.error('Could not match oldField in PatientEditDossier.tsx');
  process.exit(1);
}
