import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import TripsScreen from '../app/(tabs)/index';
import { TripContext } from '../context/TripContext';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock('../context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      background: '#FFFFFF',
      card:       '#F5F5F5',
      text:       '#1A1A2E',
      subtext:    '#666666',
      primary:    '#1E3A5F',
      accent:     '#2E86C1',
      border:     '#DDDDDD',
    },
  }),
}));

jest.mock('date-fns', () => ({
  format: jest.fn().mockReturnValue('01 Jan 2025'),
}));

const seededTrips = [
  {
    id:          1,
    userId:      1,
    name:        'Italian Adventure',
    destination: 'Rome, Italy',
    startDate:   '2025-06-01',
    endDate:     '2025-06-14',
    notes:       'Family holiday',
    createdAt:   '2025-06-01T00:00:00.000Z',
  },
  {
    id:          2,
    userId:      1,
    name:        'Weekend in Paris',
    destination: 'Paris, France',
    startDate:   '2025-03-21',
    endDate:     '2025-03-23',
    notes:       '',
    createdAt:   '2025-03-21T00:00:00.000Z',
  },
];

function WithTripContext({ children }: { children: React.ReactNode }) {
  return (
    <TripContext.Provider
      value={{
        trips:       seededTrips,
        setTrips:    jest.fn(),
        reloadTrips: jest.fn().mockResolvedValue(undefined),
      }}
    >
      {children}
    </TripContext.Provider>
  );
}

describe('TripsScreen (integration)', () => {
  it('renders seeded trip names from context', async () => {
    const { getByText } = render(
      <WithTripContext><TripsScreen /></WithTripContext>
    );
    await waitFor(() => {
      expect(getByText(/Italian Adventure/)).toBeTruthy();
      expect(getByText(/Weekend in Paris/)).toBeTruthy();
    });
  });

  it('renders trip destinations', async () => {
    const { getByText } = render(
      <WithTripContext><TripsScreen /></WithTripContext>
    );
    await waitFor(() => {
      expect(getByText(/Rome, Italy/)).toBeTruthy();
      expect(getByText(/Paris, France/)).toBeTruthy();
    });
  });

  it('shows empty state when no trips exist', async () => {
    const { getByText } = render(
      <TripContext.Provider
        value={{
          trips:       [],
          setTrips:    jest.fn(),
          reloadTrips: jest.fn().mockResolvedValue(undefined),
        }}
      >
        <TripsScreen />
      </TripContext.Provider>
    );
    await waitFor(() => {
      expect(getByText(/No trips yet/)).toBeTruthy();
    });
  });
});
