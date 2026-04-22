import { db } from '../db/client';
import { seedIfEmpty } from '../db/seed';

jest.mock('../db/client', () => ({
  db: {
    select: jest.fn().mockReturnValue({
      from: jest.fn().mockResolvedValue([]),
    }),
    insert: jest.fn().mockReturnValue({
      values: jest.fn().mockResolvedValue(undefined),
    }),
  },
}));

jest.mock('../db/schema', () => ({
  users:      'users',
  categories: 'categories',
  trips:      'trips',
  activities: 'activities',
  targets:    'targets',
}));

jest.mock('date-fns', () => ({
  format:  jest.fn().mockReturnValue('2025-01-01'),
  subDays: jest.fn().mockReturnValue(new Date('2025-01-01')),
}));

describe('seedIfEmpty', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (db.insert as jest.Mock).mockReturnValue({
      values: jest.fn().mockResolvedValue(undefined),
    });
    (db.select as jest.Mock).mockReturnValue({
      from: jest.fn().mockResolvedValue([]),
    });
  });

  it('inserts data into all 5 core tables when database is empty', async () => {
    await seedIfEmpty();
    const insertedTables = (db.insert as jest.Mock).mock.calls.map(c => c[0]);
    expect(insertedTables).toContain('users');
    expect(insertedTables).toContain('categories');
    expect(insertedTables).toContain('trips');
    expect(insertedTables).toContain('activities');
    expect(insertedTables).toContain('targets');
  });

  it('does not insert when data already exists', async () => {
    (db.select as jest.Mock).mockReturnValue({
      from: jest.fn().mockResolvedValue([{ id: 1 }]),
    });
    await seedIfEmpty();
    expect(db.insert).not.toHaveBeenCalled();
  });
});