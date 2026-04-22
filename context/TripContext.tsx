import { createContext, useState, useContext, useEffect } from 'react';

export type Trip = {
  id: number; userId: number; name: string;
  destination: string; startDate: string;
  endDate: string; notes: string | null; createdAt: string;
};

type TripContextType = {
  trips: Trip[];
  setTrips: React.Dispatch<React.SetStateAction<Trip[]>>;
  reloadTrips: () => Promise<void>;
};

export const TripContext = createContext<TripContextType | null>(null);
export const useTripContext = () => {
  const context = useContext(TripContext);
  if (!context) {
    throw new Error('useTripContext must be used within TripProvider');
  }
  return context;
};