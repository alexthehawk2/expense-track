import { prisma } from '../db';

/** A small, pleasant default palette for auto-created categories. */
const PALETTE = [
  '#1C6B47',
  '#E2613B',
  '#C99A2E',
  '#2A8C8C',
  '#7C5C8A',
  '#46618F',
];

/**
 * Resolve a category name to an id for this user, matching case-insensitively
 * against existing (user + system) categories, creating one if none match.
 */
export async function resolveCategoryId(
  userId: string,
  name: string,
): Promise<string> {
  const trimmed = name.trim();
  const existing = await prisma.category.findFirst({
    where: {
      OR: [{ userId }, { isSystem: true }],
      name: { equals: trimmed, mode: 'insensitive' },
    },
  });
  if (existing) return existing.id;

  const count = await prisma.category.count({ where: { userId } });
  const created = await prisma.category.create({
    data: {
      userId,
      name: trimmed,
      color: PALETTE[count % PALETTE.length] as string,
      isSystem: false,
    },
  });
  return created.id;
}

export async function knownCategoryNames(userId: string): Promise<string[]> {
  const rows = await prisma.category.findMany({
    where: { OR: [{ userId }, { isSystem: true }] },
    select: { name: true },
    orderBy: { name: 'asc' },
  });
  return rows.map((r) => r.name);
}
