import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CATEGORIES = [
  { name: 'Groceries', color: '#1C6B47', icon: 'basket' },
  { name: 'Dining', color: '#E2613B', icon: 'utensils' },
  { name: 'Transport', color: '#46618F', icon: 'car' },
  { name: 'Subscriptions', color: '#7C5C8A', icon: 'repeat' },
  { name: 'Utilities', color: '#2A8C8C', icon: 'bolt' },
  { name: 'Shopping', color: '#C99A2E', icon: 'bag' },
];

function daysAgo(n: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

async function main(): Promise<void> {
  const user = await prisma.user.upsert({
    where: { whatsappNumber: '+15551234567' },
    update: {},
    create: {
      whatsappNumber: '+15551234567',
      displayName: 'Demo',
      baseCurrency: 'INR',
    },
  });

  const categoryIds = new Map<string, string>();
  for (const c of CATEGORIES) {
    const cat = await prisma.category.upsert({
      where: { userId_name: { userId: user.id, name: c.name } },
      update: { color: c.color, icon: c.icon },
      create: { userId: user.id, name: c.name, color: c.color, icon: c.icon },
    });
    categoryIds.set(c.name, cat.id);
  }

  const samples: Array<[string, number, string | null, number]> = [
    ['Groceries', 1840, 'DMart', 1],
    ['Dining', 420, 'Third Wave Coffee', 1],
    ['Transport', 180, 'Uber', 2],
    ['Subscriptions', 649, 'Netflix', 3],
    ['Dining', 1260, 'Toit', 4],
    ['Utilities', 2300, 'BESCOM', 6],
    ['Shopping', 3499, 'Decathlon', 7],
    ['Groceries', 760, 'Local Market', 9],
    ['Transport', 95, 'Auto', 11],
    ['Dining', 540, 'Swiggy', 12],
    ['Shopping', 1299, 'Myntra', 15],
    ['Groceries', 2100, 'BigBasket', 18],
  ];

  await prisma.expense.deleteMany({ where: { userId: user.id } });
  for (const [cat, amount, merchant, ago] of samples) {
    await prisma.expense.create({
      data: {
        userId: user.id,
        amount,
        currency: 'INR',
        categoryId: categoryIds.get(cat) ?? null,
        merchant,
        spentAt: daysAgo(ago),
        source: 'whatsapp',
        confidence: ago === 11 ? 0.5 : 0.95,
        needsReview: ago === 11,
      },
    });
  }

  await prisma.budget.deleteMany({ where: { userId: user.id } });
  await prisma.budget.createMany({
    data: [
      { userId: user.id, categoryId: categoryIds.get('Dining'), limitAmount: 3000 },
      { userId: user.id, categoryId: categoryIds.get('Groceries'), limitAmount: 6000 },
      { userId: user.id, categoryId: categoryIds.get('Shopping'), limitAmount: 4000 },
    ],
  });

  console.log('Seed complete for user', user.whatsappNumber);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
