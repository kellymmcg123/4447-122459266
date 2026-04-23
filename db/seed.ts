import { db } from './client';
import { users, categories, trips, activities, targets } from './schema';
import { eq } from 'drizzle-orm';
import { format, subDays, addDays } from 'date-fns';

function hashPassword(pw: string) {
  let hash = 0;
  for (let i = 0; i < pw.length; i++) {
    hash = ((hash << 5) - hash) + pw.charCodeAt(i);
    hash |= 0;
  }
  return String(Math.abs(hash));
}

function dt(daysAgo: number, time: string): string {
  const d = subDays(new Date(), daysAgo);
  return `${format(d, 'yyyy-MM-dd')}T${time}:00`;
}

function dtFuture(daysAhead: number, time: string): string {
  const d = addDays(new Date(), daysAhead);
  return `${format(d, 'yyyy-MM-dd')}T${time}:00`;
}

export async function seedIfEmpty() {
  console.log('SEED CALLED');
  const existingUsers = await db.select().from(users);
  console.log('EXISTING USERS:', existingUsers.length);
  if (existingUsers.length > 0) return;
  console.log('SEEDING NOW...');

  const now = new Date().toISOString();

  // Users
  await db.insert(users).values([
    { email: 'mary@gmail.com', passwordHash: hashPassword('demo123'),
      displayName: 'Mary', createdAt: now },
  ]);
  const insertedUser = await db.select().from(users)
    .where(eq(users.email, 'mary@gmail.com'));
  const demoUserId = insertedUser[0].id;

  // Categories
  await db.insert(categories).values([
    { name: 'Sightseeing', color: '#eb1177', icon: '🏛️' },
    { name: 'Relaxation',  color: '#8E44AD', icon: '🏖️' },
    { name: 'Outdoor/Sport', color: '#2980B9', icon: '☀️' },
    { name: 'Food & Drink',color: '#F1C40F', icon: '🍽️' },
    { name: 'Transport',   color: '#1ed369', icon: '🚗' },
  ]);


  const insertedCats = await db.select().from(categories);
  const cat = Object.fromEntries(insertedCats.map(c => [c.name, c.id]));
  const sight    = cat['Sightseeing'];
  const relax    = cat['Relaxation'];
  const outdoor  = cat['Outdoor/Sport'];
  const food     = cat['Food & Drink'];
  const transport = cat['Transport'];
  

  // Trips
  await db.insert(trips).values([
    { userId: demoUserId, name: 'Majorca Sunshine',
      destination: 'Majorca, Spain',
      startDate: format(subDays(new Date(), 60), 'yyyy-MM-dd'),
      endDate:   format(subDays(new Date(), 53), 'yyyy-MM-dd'),
      notes: 'Family summer holiday', createdAt: now },
    { userId: demoUserId, name: 'Alicante Getaway',
      destination: 'Alicante, Spain',
      startDate: format(subDays(new Date(), 40), 'yyyy-MM-dd'),
      endDate:   format(subDays(new Date(), 35), 'yyyy-MM-dd'),
      notes: 'Long weekend break', createdAt: now },
    { userId: demoUserId, name: 'Benalmádena Break',
      destination: 'Benalmádena, Spain',
      startDate: format(subDays(new Date(), 20), 'yyyy-MM-dd'),
      endDate:   format(subDays(new Date(), 16), 'yyyy-MM-dd'),
      notes: 'Short break with friends', createdAt: now },
    { userId: demoUserId, name: 'London City Trip',
      destination: 'London, UK',
      startDate: format(addDays(new Date(), 2), 'yyyy-MM-dd'),
      endDate:   format(addDays(new Date(), 8), 'yyyy-MM-dd'),
      notes: 'City break', createdAt: now },
  ]);

  const insertedTrips = await db.select().from(trips)
    .where(eq(trips.userId, demoUserId));
  const [majorca, alicante, benalmadena, london] = insertedTrips;

  // Activities for Majorca
  await db.insert(activities).values([
    { tripId: majorca.id, categoryId: sight,     title: 'Palma Cathedral visit',
      startTime: dt(59, '09:00'), endTime: dt(59, '11:00'),
      count: 1, completed: 1, notes: 'Fab architecture', createdAt: now },
    { tripId: majorca.id, categoryId: outdoor,   title: 'Snorkelling at Cala Mondragó',
      startTime: dt(58, '10:30'), endTime: dt(58, '13:30'),
      count: 1, completed: 1, notes: 'Crystal clear water', createdAt: now },
    { tripId: majorca.id, categoryId: food,      title: 'Tapas night in Palma',
      startTime: dt(58, '19:00'), endTime: dt(58, '21:30'),
      count: 1, completed: 1, notes: 'Such interesting choice of local food', createdAt: now },
    { tripId: majorca.id, categoryId: transport, title: 'Hire car drive to Formentor',
      startTime: dt(57, '09:00'), endTime: dt(57, '10:30'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: majorca.id, categoryId: relax,     title: 'Beach day at Alcudia',
      startTime: dt(57, '11:00'), endTime: dt(57, '16:00'),
      count: 1, completed: 1, notes: 'Lovely beach', createdAt: now },
    { tripId: majorca.id, categoryId: outdoor,   title: 'Serra de Tramuntana hike',
      startTime: dt(56, '08:00'), endTime: dt(56, '12:00'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: majorca.id, categoryId: relax,     title: 'Boat trip to Sa Dragonera',
      startTime: dt(55, '10:00'), endTime: dt(55, '13:00'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: majorca.id, categoryId: food,      title: 'Local market visit',
      startTime: dt(54, '09:30'), endTime: dt(54, '10:30'),
      count: 1, completed: 1, notes: 'Nice selection', createdAt: now },
  ]);

  // Activities for Alicante
  await db.insert(activities).values([
    { tripId: alicante.id, categoryId: sight,     title: 'Santa Bárbara Castle',
      startTime: dt(39, '10:00'), endTime: dt(39, '11:30'),
      count: 1, completed: 1, notes: 'Lovely view of the city', createdAt: now },
    { tripId: alicante.id, categoryId: transport, title: 'Tabarca Island ferry',
      startTime: dt(38, '09:30'), endTime: dt(38, '10:30'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: alicante.id, categoryId: outdoor,   title: 'Tabarca snorkelling',
      startTime: dt(38, '11:00'), endTime: dt(38, '13:30'),
      count: 1, completed: 1, notes: 'Great experience', createdAt: now },
    { tripId: alicante.id, categoryId: food,      title: 'Mercado Central food tour',
      startTime: dt(37, '11:00'), endTime: dt(37, '12:30'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: alicante.id, categoryId: relax,     title: 'Postiguet Beach afternoon',
      startTime: dt(37, '14:00'), endTime: dt(37, '18:00'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: alicante.id, categoryId: food,      title: 'El Barrio tapas crawl',
      startTime: dt(36, '20:00'), endTime: dt(36, '23:00'),
      count: 1, completed: 1, notes: 'Great atmosphere', createdAt: now },
    { tripId: alicante.id, categoryId: outdoor,   title: 'Cabo de las Huertas walk',
      startTime: dt(35, '09:00'), endTime: dt(35, '10:15'),
      count: 1, completed: 1, notes: '', createdAt: now },
  ]);

  // Activities for Benalmádena
  await db.insert(activities).values([
    { tripId: benalmadena.id, categoryId: sight,   title: 'Benalmádena Pueblo walk',
      startTime: dt(19, '10:00'), endTime: dt(19, '11:30'),
      count: 1, completed: 1, notes: 'Lovely little village but very high up', createdAt: now },
    { tripId: benalmadena.id, categoryId: outdoor, title: 'Teleférico cable car',
      startTime: dt(19, '14:00'), endTime: dt(19, '16:00'),
      count: 1, completed: 1, notes: 'Amazing views', createdAt: now },
    { tripId: benalmadena.id, categoryId: relax,   title: 'Puerto Marina evening',
      startTime: dt(18, '19:00'), endTime: dt(18, '21:30'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: benalmadena.id, categoryId: sight,   title: 'Selwo Marina visit',
      startTime: dt(18, '10:00'), endTime: dt(18, '13:00'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: benalmadena.id, categoryId: relax,   title: 'Beach day at Arroyo',
      startTime: dt(17, '10:00'), endTime: dt(17, '15:00'),
      count: 1, completed: 1, notes: '', createdAt: now },
    { tripId: benalmadena.id, categoryId: food,    title: 'Seafood dinner',
      startTime: dt(16, '19:30'), endTime: dt(16, '21:30'),
      count: 1, completed: 1, notes: 'Really nice Paella', createdAt: now },
  ]);

  // Activities for London 
  await db.insert(activities).values([
    { tripId: london.id, categoryId: sight,   title: 'Tower of London',
      startTime: dtFuture(2, '09:30'), endTime: dtFuture(2, '12:30'),
      count: 1, completed: 0, notes: 'Book tickets in advance', createdAt: now },
    { tripId: london.id, categoryId: food,    title: 'Borough Market food tour',
      startTime: dtFuture(2, '13:00'), endTime: dtFuture(2, '15:00'),
      count: 1, completed: 0, notes: '', createdAt: now },
    { tripId: london.id, categoryId: outdoor, title: 'Hyde Park walk',
      startTime: dtFuture(3, '10:00'), endTime: dtFuture(3, '11:30'),
      count: 1, completed: 0, notes: '', createdAt: now },
    { tripId: london.id, categoryId: sight,   title: 'Tate Modern',
      startTime: dtFuture(3, '13:00'), endTime: dtFuture(3, '15:30'),
      count: 1, completed: 0, notes: 'Free entry', createdAt: now },
    { tripId: london.id, categoryId: relax,   title: 'Thames river cruise',
      startTime: dtFuture(4, '14:00'), endTime: dtFuture(4, '15:30'),
      count: 1, completed: 0, notes: '', createdAt: now },
    { tripId: london.id, categoryId: sight,   title: 'West End show',
      startTime: dtFuture(4, '19:30'), endTime: dtFuture(4, '22:00'),
      count: 1, completed: 0, notes: 'Get tickets early', createdAt: now },
    { tripId: london.id, categoryId: outdoor, title: 'Notting Hill explore',
      startTime: dtFuture(5, '11:00'), endTime: dtFuture(5, '12:15'),
      count: 1, completed: 0, notes: '', createdAt: now },
    { tripId: london.id, categoryId: food,    title: 'Afternoon tea',
      startTime: dtFuture(5, '14:00'), endTime: dtFuture(5, '15:30'),
      count: 1, completed: 0, notes: '', createdAt: now },
  ]);

  // Targets
  await db.insert(targets).values([
    { tripId: majorca.id,     categoryId: null,  period: 'weekly', metric: 'duration',
      targetValue: 600, createdAt: now },
    { tripId: majorca.id,     categoryId: sight, period: 'weekly', metric: 'count',
      targetValue: 3,   createdAt: now },
    { tripId: alicante.id,    categoryId: null,  period: 'daily',  metric: 'duration',
      targetValue: 180, createdAt: now },
    { tripId: benalmadena.id, categoryId: null,  period: 'weekly', metric: 'duration',
      targetValue: 480, createdAt: now },
    { tripId: london.id,      categoryId: null,  period: 'daily',  metric: 'count',
      targetValue: 2,   createdAt: now },
  ]);

  console.log('SEED COMPLETE');
}