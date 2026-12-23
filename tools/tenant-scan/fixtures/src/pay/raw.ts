export async function e(prisma: any, org: string) {
  await prisma.$queryRaw`SELECT id FROM bookings WHERE status = 'OPEN'`; // raw, unscoped
  await prisma.$queryRaw`SELECT id FROM bookings WHERE organization_id = ${org}`; // raw, scoped via mapped column
  await prisma.$executeRawUnsafe('UPDATE visits SET x = 1'); // raw, unscoped
  await prisma.$queryRaw`SELECT 1 FROM countries`; // not tenant-keyed
}
