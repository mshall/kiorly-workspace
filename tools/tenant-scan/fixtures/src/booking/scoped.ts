export async function a(prisma: any, organizationId: string, id: string) {
  await prisma.booking.findMany({ where: { organizationId, status: 'OPEN' } });
  await this.prisma.booking.update({ where: { id }, data: { status: 'X' } }); // unscoped: id only
  await prisma.booking.create({ data: { organizationId, status: 'NEW' } });
  await prisma.country.findMany({}); // not a tenant-keyed model: ignored
  await prisma.visit.findFirst({ where: { tenantId: 't', booking: { organizationId } } });
}
