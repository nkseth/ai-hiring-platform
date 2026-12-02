'use client';

import React, { createContext, useContext, useState } from 'react';
import { endOfDay, startOfDay, subDays } from 'date-fns';

export interface DateRange {
  from: Date;
  to: Date;
}

interface DashboardDateContextType {
  dateRange: DateRange;
  setDateRange: (range: DateRange) => void;
  resetToDefault: () => void;
}

const DashboardDateContext = createContext<DashboardDateContextType | undefined>(undefined);

export const useDashboardDate = () => {
  const context = useContext(DashboardDateContext);
  if (!context) {
    throw new Error('useDashboardDate must be used within a DashboardDateProvider');
  }
  return context;
};

interface DashboardDateProviderProps {
  children: React.ReactNode;
}

export const DashboardDateProvider: React.FC<DashboardDateProviderProps> = ({ children }) => {
  // Default to last 7 days INCLUDING today (today + 6 previous days = 7 total)
  const getDefaultRange = (): DateRange => {
    const today = new Date();
    return {
      from: startOfDay(subDays(today, 6)), // 6 days ago + today = 7 days total
      to: endOfDay(today) // Include all of today
    };
  };

  const [dateRange, setDateRange] = useState<DateRange>(getDefaultRange());

  const resetToDefault = () => {
    setDateRange(getDefaultRange());
  };

  return (
    <DashboardDateContext.Provider 
      value={{ 
        dateRange, 
        setDateRange, 
        resetToDefault 
      }}
    >
      {children}
    </DashboardDateContext.Provider>
  );
};
