import { db } from './client';
import { users, categories, trips, activities, targets } from './schema';
import { eq } from 'drizzle-orm';
import { format, subDays } from 'date-fns';


function dt(daysAgo: number, time: string): string {
  const d = subDays(new Date(), daysAgo);
  return `${format(d, 'yyyy-MM-dd')}T${time}:00`;
}

export async function seedIfEmpty() {
  console.log('SEED CALLED');
  const existingUsers = await db.select().from(users);
  console.log('EXISTING USERS:', existingUsers.length);
  if (existingUsers.length > 0) return;
  console.log('SEEDING NOW...');

  const now = new Date().toISOString();

 
  await db.insert(users).values([
    { email: 'demo@holiplan.app', passwordHash: 'demo123hash',
      displayName: 'Demo User', createdAt: now },
  ]);

  const insertedUser = await db.select().from(users)
    .where(eq(users.email, 'demo@holiplan.app'));
  const demoUserId = insertedUser[0].id;


  await db.insert(categories).values([
    { name: 'Sightseeing', color: '#E74C3C', icon: '🏛️' },
    { name: 'Outdoor',     color: '#27AE60', icon: '🥾' },
    { name: 'Food & Drink',color: '#F39C12', icon: '🍽️' },
    { name: 'Transport',   color: '#2980B9', icon: '🚗' },
    { name: 'Relaxation',  color: '#8E44AD', icon: '🏖️' },
  ]);


  await db.insert(trips).values([
    {
      userId: demoUserId,
      name: 'Majorca Sunshine',
      destination: 'Majorca, Spain',
      startDate: format(subDays(new Date(), 60), 'yyyy-MM-dd'),
      endDate:   format(subDays(new Date(), 53), 'yyyy-MM-dd'),
      notes: 'Family summer holiday',
      createdAt: now,
    },
    {
      userId: demoUserId,
      name: 'Alicante Getaway',
      destination: 'Alicante, Spain',
      startDate: format(subDays(new Date(), 40), 'yyyy-MM-dd'),
      endDate:   format(subDays(new Date(), 35), 'yyyy-MM-dd'),
      notes: 'Long weekend break',
      createdAt: now,
    },
    {
      userId: demoUserId,
      name: 'Benalmádena Break',
      destination: 'Benalmádena, Spain',
      startDate: format(subDays(new Date(), 20), 'yyyy-MM-dd'),
      endDate:   format(subDays(new Date(), 16), 'yyyy-MM-dd'),
      notes: 'Short break with friends',
      createdAt: now,
    },
    {
      userId: demoUserId,
      name: 'London City Trip',
      destination: 'London, UK',
      startDate: format(subDays(new Date(), -7), 'yyyy-MM-dd'),  // upcoming
      endDate:   format(subDays(new Date(), -1), 'yyyy-MM-dd'),
      notes: 'City break, lots planned!',
      createdAt: now,
    },
  ]);

  
  const insertedTrips = await db.select().from(trips)
    .where(eq(trips.userId, demoUserId));
  const [majorca, alicante, benalmadena, london] = insertedTrips;



  
  await db.insert(activities).values([
    {
      tripId: majorca.id, categoryId: 1,
      title: 'Palma Cathedral visit',
      startTime: dt(59, '09:00'), endTime: dt(59, '11:00'),
      count: 1, completed: 1, notes: 'Stunning architecture', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 2,
      title: 'Snorkelling at Cala Mondragó',
      startTime: dt(58, '10:30'), endTime: dt(58, '13:30'),
      count: 1, completed: 1, notes: 'Crystal clear water', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 3,
      title: 'Tapas night in Palma',
      startTime: dt(58, '19:00'), endTime: dt(58, '21:30'),
      count: 1, completed: 1, notes: 'Amazing local food', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 4,
      title: 'Hire car drive to Formentor',
      startTime: dt(57, '09:00'), endTime: dt(57, '10:30'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 5,
      title: 'Beach day at Alcudia',
      startTime: dt(57, '11:00'), endTime: dt(57, '16:00'),
      count: 1, completed: 1, notes: 'Best beach on the island', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 2,
      title: 'Serra de Tramuntana hike',
      startTime: dt(56, '08:00'), endTime: dt(56, '12:00'),
      count: 1, completed: 1, notes: 'Tough but worth it', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 5,
      title: 'Boat trip to Sa Dragonera',
      startTime: dt(55, '10:00'), endTime: dt(55, '13:00'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 3,
      title: 'Local market visit',
      startTime: dt(54, '09:30'), endTime: dt(54, '10:30'),
      count: 1, completed: 1, notes: 'Great fresh produce', createdAt: now,
    },
  ]);


  await db.insert(activities).values([
    {
      tripId: alicante.id, categoryId: 1,
      title: 'Santa Bárbara Castle',
      startTime: dt(39, '10:00'), endTime: dt(39, '11:30'),
      count: 1, completed: 1, notes: 'Great views over the city', createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: 4,
      title: 'Tabarca Island ferry',
      startTime: dt(38, '09:30'), endTime: dt(38, '10:30'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: 2,
      title: 'Tabarca snorkelling',
      startTime: dt(38, '11:00'), endTime: dt(38, '13:30'),
      count: 1, completed: 1, notes: 'Incredible marine life', createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: 3,
      title: 'Mercado Central food tour',
      startTime: dt(37, '11:00'), endTime: dt(37, '12:30'),
      count: 1, completed: 1, notes: 'Try the fresh seafood', createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: 5,
      title: 'Postiguet Beach afternoon',
      startTime: dt(37, '14:00'), endTime: dt(37, '18:00'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: 3,
      title: 'El Barrio tapas crawl',
      startTime: dt(36, '20:00'), endTime: dt(36, '23:00'),
      count: 1, completed: 1, notes: 'Great atmosphere', createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: 2,
      title: 'Cabo de las Huertas walk',
      startTime: dt(35, '09:00'), endTime: dt(35, '10:15'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
  ]);


  await db.insert(activities).values([
    {
      tripId: benalmadena.id, categoryId: 1,
      title: 'Benalmádena Pueblo walk',
      startTime: dt(19, '10:00'), endTime: dt(19, '11:30'),
      count: 1, completed: 1, notes: 'Charming white village', createdAt: now,
    },
    {
      tripId: benalmadena.id, categoryId: 2,
      title: 'Teleférico cable car',
      startTime: dt(19, '14:00'), endTime: dt(19, '16:00'),
      count: 1, completed: 1, notes: 'Amazing views of the coast', createdAt: now,
    },
    {
      tripId: benalmadena.id, categoryId: 5,
      title: 'Puerto Marina evening',
      startTime: dt(18, '19:00'), endTime: dt(18, '21:30'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
    {
      tripId: benalmadena.id, categoryId: 1,
      title: 'Selwo Marina visit',
      startTime: dt(18, '10:00'), endTime: dt(18, '13:00'),
      count: 1, completed: 1, notes: 'Kids loved it', createdAt: now,
    },
    {
      tripId: benalmadena.id, categoryId: 5,
      title: 'Beach day at Arroyo',
      startTime: dt(17, '10:00'), endTime: dt(17, '15:00'),
      count: 1, completed: 1, notes: '', createdAt: now,
    },
    {
      tripId: benalmadena.id, categoryId: 3,
      title: 'Seafood dinner',
      startTime: dt(16, '19:30'), endTime: dt(16, '21:30'),
      count: 1, completed: 1, notes: 'Best calamari ever', createdAt: now,
    },
  ]);


  await db.insert(activities).values([
    {
      tripId: london.id, categoryId: 1,
      title: 'Tower of London',
      startTime: dt(-7, '09:30'), endTime: dt(-7, '12:30'),
      count: 1, completed: 0, notes: 'Book tickets in advance', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 3,
      title: 'Borough Market food tour',
      startTime: dt(-7, '13:00'), endTime: dt(-7, '15:00'),
      count: 1, completed: 0, notes: '', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 2,
      title: 'Hyde Park walk',
      startTime: dt(-6, '10:00'), endTime: dt(-6, '11:30'),
      count: 1, completed: 0, notes: '', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 1,
      title: 'Tate Modern',
      startTime: dt(-6, '13:00'), endTime: dt(-6, '15:30'),
      count: 1, completed: 0, notes: 'Free entry', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 5,
      title: 'Thames river cruise',
      startTime: dt(-5, '14:00'), endTime: dt(-5, '15:30'),
      count: 1, completed: 0, notes: '', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 1,
      title: 'West End show',
      startTime: dt(-5, '19:30'), endTime: dt(-5, '22:00'),
      count: 1, completed: 0, notes: 'Get tickets early', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 2,
      title: 'Notting Hill explore',
      startTime: dt(-4, '11:00'), endTime: dt(-4, '12:15'),
      count: 1, completed: 0, notes: '', createdAt: now,
    },
    {
      tripId: london.id, categoryId: 3,
      title: 'Afternoon tea',
      startTime: dt(-4, '14:00'), endTime: dt(-4, '15:30'),
      count: 1, completed: 0, notes: 'Very British!', createdAt: now,
    },
  ]);

  await db.insert(targets).values([
    {
      tripId: majorca.id, categoryId: null,
      period: 'weekly', metric: 'duration',
      targetValue: 600, createdAt: now,
    },
    {
      tripId: majorca.id, categoryId: 1,
      period: 'weekly', metric: 'count',
      targetValue: 3, createdAt: now,
    },
    {
      tripId: alicante.id, categoryId: null,
      period: 'daily', metric: 'duration',
      targetValue: 180, createdAt: now,
    },
    {
      tripId: benalmadena.id, categoryId: null,
      period: 'weekly', metric: 'duration',
      targetValue: 480, createdAt: now,
    },
    {
      tripId: london.id, categoryId: null,
      period: 'daily', metric: 'count',
      targetValue: 2, createdAt: now,
    },
  ]);

  console.log('SEED COMPLETE');
}