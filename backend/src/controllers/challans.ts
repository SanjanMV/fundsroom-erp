import { Response } from "express";
import { prisma } from "../config/prisma.js";
import { AuthRequest } from "../types/auth.js";
import { challanSchema } from "../validators/schemas.js";
import { ok, fail, paged } from "../utils/api.js";
async function nextNumber(tx: any) {
  const year = new Date().getFullYear();
  const prefix = `SC-${year}-`;
  const last = await tx.challan.findFirst({
    where: { challanNumber: { startsWith: prefix } },
    orderBy: { challanNumber: "desc" },
  });
  const n = last ? Number(last.challanNumber.slice(-5)) + 1 : 1;
  return `${prefix}${String(n).padStart(5, "0")}`;
}
export async function list(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1),
    limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10)),
    search = String(req.query.search || "");
  const where: any = search
    ? {
        OR: [
          { challanNumber: { contains: search, mode: "insensitive" } },
          { customer: { name: { contains: search, mode: "insensitive" } } },
        ],
      }
    : {};
  const [data, total] = await Promise.all([
    prisma.challan.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, name: true, businessName: true } },
        createdBy: { select: { name: true, role: true } },
        items: true,
      },
    }),
    prisma.challan.count({ where }),
  ]);
  return paged(res, data, page, limit, total);
}
export async function get(req: AuthRequest, res: Response) {
  const x = await prisma.challan.findUnique({
    where: { id: String(req.params.id) },
    include: {
      customer: true,
      createdBy: { select: { name: true, email: true, role: true } },
      items: {
        include: { product: { select: { id: true, name: true, sku: true } } },
      },
    },
  });
  if (!x) return fail(res, 404, "NOT_FOUND", "Challan not found");
  return ok(res, x);
}
export async function create(req: AuthRequest, res: Response) {
  const p = challanSchema.safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid challan data",
      p.error.flatten(),
    );
  try {
    const x = await prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findUnique({
        where: { id: p.data.customerId },
      });
      if (!customer)
        throw Object.assign(new Error("Customer not found"), {
          statusCode: 404,
          code: "NOT_FOUND",
          expose: true,
        });
      const ids = p.data.items.map((i) => i.productId);
      const products = await tx.product.findMany({
        where: { id: { in: ids } },
      });
      if (products.length !== ids.length)
        throw Object.assign(new Error("One or more products not found"), {
          statusCode: 404,
          code: "PRODUCT_NOT_FOUND",
          expose: true,
        });
      const map = new Map(products.map((p) => [p.id, p]));
      const number = await nextNumber(tx);
      return tx.challan.create({
        data: {
          challanNumber: number,
          customerId: p.data.customerId,
          createdById: req.user!.id,
          totalQuantity: p.data.items.reduce((a, b) => a + b.quantity, 0),
          items: {
            create: p.data.items.map((i) => {
              const pr = map.get(i.productId)!;
              return {
                productId: pr.id,
                productNameSnapshot: pr.name,
                skuSnapshot: pr.sku,
                unitPriceSnapshot: pr.unitPrice,
                quantity: i.quantity,
              };
            }),
          },
        },
        include: { items: true, customer: true },
      });
    });
    return ok(res, x, 201);
  } catch (e: any) {
    return fail(
      res,
      e.statusCode || 500,
      e.code || "INTERNAL_ERROR",
      e.message || "Internal server error",
    );
  }
}
export async function confirm(req: AuthRequest, res: Response) {
  try {
    const x = await prisma.$transaction(async (tx) => {
      const challan: any = await tx.challan.findUnique({
        where: { id: String(req.params.id) },
        include: { items: true },
      });
      if (!challan)
        throw Object.assign(new Error("Challan not found"), {
          statusCode: 404,
          code: "NOT_FOUND",
          expose: true,
        });
      if (challan.status !== "DRAFT")
        throw Object.assign(new Error(`Only draft challans can be confirmed`), {
          statusCode: 409,
          code: "INVALID_STATUS",
          expose: true,
        });
      for (const item of challan.items) {
        const result = await tx.product.updateMany({
          where: { id: item.productId, currentStock: { gte: item.quantity } },
          data: { currentStock: { decrement: item.quantity } },
        });
        if (result.count !== 1) {
          const p = await tx.product.findUnique({
            where: { id: item.productId },
          });
          throw Object.assign(new Error("Insufficient stock"), {
            statusCode: 409,
            code: "INSUFFICIENT_STOCK",
            expose: true,
            details: {
              available: p?.currentStock ?? 0,
              requested: item.quantity,
            },
          });
        }
        await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantity: item.quantity,
            type: "OUT",
            reason: `Sales challan ${challan.challanNumber}`,
            createdById: req.user!.id,
          },
        });
      }
      return tx.challan.update({
        where: { id: challan.id },
        data: { status: "CONFIRMED" },
        include: { items: true, customer: true },
      });
    });
    return ok(res, x);
  } catch (e: any) {
    return fail(
      res,
      e.statusCode || 500,
      e.code || "INTERNAL_ERROR",
      e.message || "Internal server error",
      e.details,
    );
  }
}
export async function cancel(req: AuthRequest, res: Response) {
  const x = await prisma.challan.findUnique({ where: { id: String(req.params.id) } });
  if (!x) return fail(res, 404, "NOT_FOUND", "Challan not found");
  if (x.status !== "DRAFT")
    return fail(
      res,
      409,
      "INVALID_STATUS",
      "Only draft challans can be cancelled",
    );
  return ok(
    res,
    await prisma.challan.update({
      where: { id: x.id },
      data: { status: "CANCELLED" },
    }),
  );
}
