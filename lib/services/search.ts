import { prisma, type Db } from "@/lib/db"

export async function searchWorkspace(
  companyId: string,
  q: string,
  db: Db = prisma
) {
  const term = q.trim()
  if (term.length < 2) return { employees: [], departments: [] }
  const [employees, departments] = await Promise.all([
    db.employee.findMany({
      where: {
        companyId,
        OR: [
          { firstName: { contains: term } },
          { lastName: { contains: term } },
          { workEmail: { contains: term } },
          { employeeCode: { contains: term } },
        ],
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        designation: true,
        employeeCode: true,
        isActive: true,
      },
      take: 8,
      orderBy: { firstName: "asc" },
    }),
    db.department.findMany({
      where: {
        companyId,
        OR: [{ name: { contains: term } }, { code: { contains: term } }],
      },
      select: { id: true, name: true, code: true },
      take: 5,
    }),
  ])
  return { employees, departments }
}
