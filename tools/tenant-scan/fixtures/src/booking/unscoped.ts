export async function b(tx: any, id: string) {
  await tx.booking.findMany();
  await tx.booking.findUnique({ where: { id }, select: { organizationId: true } }); // organizationId only selected, not a predicate
  await tx.visit.deleteMany({ where: { bookingId: id } });
  await tx.booking.create({ data: { status: 'NEW' } });
}
export async function c(prisma: any, where: any, scope: any) {
  await prisma.booking.findMany({ where });
  await prisma.booking.findMany({ where: { ...scope(), status: 'OPEN' } });
}
