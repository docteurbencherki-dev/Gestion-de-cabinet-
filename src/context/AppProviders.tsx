import React from "react";
import { SettingsProvider } from "./SettingsContext";
import { AuthProvider } from "./AuthContext";
import { SanedDzProvider } from "./SanedDzContext";
import { PatientsProvider } from "./PatientsContext";
import { WaitingRoomProvider } from "./WaitingRoomContext";
import { AppointmentsProvider } from "./AppointmentsContext";
import { NurseProvider } from "./NurseContext";
import { TreatmentsProvider } from "./TreatmentsContext";
import { PrescriptionsProvider } from "./PrescriptionsContext";
import { QuranAudioProvider } from "./QuranAudioContext";

export const AppProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <SettingsProvider>
      <AuthProvider>
        <SanedDzProvider>
          <PatientsProvider>
            <WaitingRoomProvider>
              <AppointmentsProvider>
                <NurseProvider>
                  <TreatmentsProvider>
                    <PrescriptionsProvider>
                      <QuranAudioProvider>
                        {children}
                      </QuranAudioProvider>
                    </PrescriptionsProvider>
                  </TreatmentsProvider>
                </NurseProvider>
              </AppointmentsProvider>
            </WaitingRoomProvider>
          </PatientsProvider>
        </SanedDzProvider>
      </AuthProvider>
    </SettingsProvider>
  );
};

export default AppProviders;
