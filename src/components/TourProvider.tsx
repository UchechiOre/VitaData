import React, { createContext, useContext, useState } from "react";

interface TourContextType {
  activeTourId: string | null;
  activeStepIndex: number;
  completedTours: string[];
  startTour: (tourId: string) => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  restartTour: (tourId: string) => void;
  isTourActive: boolean;
}

const TourContext = createContext<TourContextType | undefined>(undefined);

export const useTour = () => {
  const context = useContext(TourContext);
  if (!context) {
    throw new Error("useTour must be used within a TourProvider");
  }
  return context;
};

interface TourProviderProps {
  children: React.ReactNode;
  userId: string | undefined;
  userRole: string | undefined;
  currentTab: string;
  onTabChange: (tabId: any) => void;
}

export const TourProvider: React.FC<TourProviderProps> = ({ children }) => {
  // Return stubbed values since onboarding tour is disabled completely
  const [completedTours] = useState<string[]>([]);
  
  const startTour = () => {};
  const nextStep = () => {};
  const prevStep = () => {};
  const skipTour = () => {};
  const restartTour = () => {};

  return (
    <TourContext.Provider
      value={{
        activeTourId: null,
        activeStepIndex: 0,
        completedTours,
        startTour,
        nextStep,
        prevStep,
        skipTour,
        restartTour,
        isTourActive: false,
      }}
    >
      {children}
    </TourContext.Provider>
  );
};
