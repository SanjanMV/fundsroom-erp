import { Response } from "express";
import { prisma } from "../config/prisma.js";
import { AuthRequest } from "../types/auth.js";
import { customerSchema, followupSchema } from "../validators/schemas.js";
import { ok, fail, paged } from "../utils/api.js";
const include = {
  followups: { orderBy: { createdAt: "desc" } },
  _count: { select: { challans: true } },
} as any;
export async function list(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1),
    limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10)),
    search = String(req.query.search || "");
  const where: any = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { mobile: { contains: search } },
          { businessName: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};
  const [data, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.customer.count({ where }),
  ]);
  return paged(res, data, page, limit, total);
}
export async function get(req: AuthRequest, res: Response) {
  const c = await prisma.customer.findUnique({
    where: { id: String(req.params.id) },
    include: {
      ...include,
      challans: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });
  if (!c) return fail(res, 404, "NOT_FOUND", "Customer not found");
  return ok(res, c);
}
export async function create(req: AuthRequest, res: Response) {
  const p = customerSchema.safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid customer data",
      p.error.flatten(),
    );
  const c = await prisma.customer.create({
    data: {
      ...p.data,
      followUpDate: p.data.followUpDate
        ? new Date(p.data.followUpDate)
        : undefined,
      email: p.data.email || undefined,
    },
  });
  return ok(res, c, 201);
}
export async function update(req: AuthRequest, res: Response) {
  const p = customerSchema.partial().safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid customer data",
      p.error.flatten(),
    );
  try {
    const c = await prisma.customer.update({
      where: { id: String(req.params.id) },
      data: {
        ...p.data,
        followUpDate: p.data.followUpDate
          ? new Date(p.data.followUpDate)
          : undefined,
        email: p.data.email || undefined,
      },
    });
    return ok(res, c);
  } catch {
    return fail(res, 404, "NOT_FOUND", "Customer not found");
  }
}
export async function followup(req: AuthRequest, res: Response) {
  const p = followupSchema.safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid follow-up",
      p.error.flatten(),
    );
  const c = await prisma.customer.findUnique({ where: { id: String(req.params.id) } });
  if (!c) return fail(res, 404, "NOT_FOUND", "Customer not found");
  const f = await prisma.$transaction(async (tx) => {
    const x = await tx.customerFollowup.create({
      data: {
        customerId: c.id,
        createdById: req.user!.id,
        followUpDate: new Date(p.data.followUpDate),
        note: p.data.note,
      },
    });
    await tx.customer.update({
      where: { id: c.id },
      data: { followUpDate: new Date(p.data.followUpDate) },
    });
    return x;
  });
  return ok(res, f, 201);
}
