export async function d(prisma: any, orgId: string) {
  await prisma.visit.findMany({ where: { booking: { is: { organizationId: orgId } } }, include: { booking: true } }); // nested relation, scoped (organizationId inside)
  await prisma.visit.findMany({ where: { booking: { is: { status: 'OPEN' } } } }); // nested relation without tenant: unscoped
}
