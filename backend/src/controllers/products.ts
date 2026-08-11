import { Response } from "express";
import { prisma } from "../config/prisma.js";
import { AuthRequest } from "../types/auth.js";
import { productSchema, movementSchema } from "../validators/schemas.js";
import { ok, fail, paged } from "../utils/api.js";
export async function list(req: AuthRequest, res: Response) {
  const page = Math.max(1, Number(req.query.page) || 1),
    limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10)),
    search = String(req.query.search || "");
  const where: any = search
    ? {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { sku: { contains: search, mode: "insensitive" } },
          { category: { contains: search, mode: "insensitive" } },
        ],
      }
    : {};
  const [data, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.product.count({ where }),
  ]);
  return paged(res, data, page, limit, total);
}
export async function get(req: AuthRequest, res: Response) {
  const p = await prisma.product.findUnique({
    where: { id: String(req.params.id) },
    include: { stockMovements: { orderBy: { createdAt: "desc" }, take: 50 } },
  });
  if (!p) return fail(res, 404, "NOT_FOUND", "Product not found");
  return ok(res, p);
}
export async function create(req: AuthRequest, res: Response) {
  const p = productSchema.safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid product data",
      p.error.flatten(),
    );
  try {
    const product = await prisma.$transaction(async (tx) => {
      const x = await tx.product.create({ data: p.data });
      if (p.data.currentStock > 0)
        await tx.stockMovement.create({
          data: {
            productId: x.id,
            quantity: p.data.currentStock,
            type: "IN",
            reason: "Opening stock",
            createdById: req.user!.id,
          },
        });
      return x;
    });
    return ok(res, product, 201);
  } catch (e: any) {
    if (e.code === "P2002")
      return fail(res, 409, "DUPLICATE_SKU", "SKU already exists");
    throw e;
  }
}
export async function update(req: AuthRequest, res: Response) {
  const p = productSchema.partial().safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid product data",
      p.error.flatten(),
    );
  try {
    const x = await prisma.product.update({
      where: { id: String(req.params.id) },
      data: p.data,
    });
    return ok(res, x);
  } catch (e: any) {
    if (e.code === "P2002")
      return fail(res, 409, "DUPLICATE_SKU", "SKU already exists");
    return fail(res, 404, "NOT_FOUND", "Product not found");
  }
}
export async function movement(req: AuthRequest, res: Response) {
  const p = movementSchema.safeParse(req.body);
  if (!p.success)
    return fail(
      res,
      422,
      "VALIDATION_ERROR",
      "Invalid stock movement",
      p.error.flatten(),
    );
  try {
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: String(req.params.id) },
      });
      if (!product)
        throw Object.assign(new Error("Product not found"), {
          statusCode: 404,
          code: "NOT_FOUND",
          expose: true,
        });
      const next =
        product.currentStock +
        (p.data.type === "IN" ? p.data.quantity : -p.data.quantity);
      if (next < 0)
        throw Object.assign(new Error("Insufficient stock"), {
          statusCode: 409,
          code: "INSUFFICIENT_STOCK",
          expose: true,
        });
      await tx.product.update({
        where: { id: product.id },
        data: { currentStock: next },
      });
      return tx.stockMovement.create({
        data: { productId: product.id, ...p.data, createdById: req.user!.id },
      });
    });
    return ok(res, result, 201);
  } catch (e: any) {
    return fail(
      res,
      e.statusCode || 500,
      e.code || "INTERNAL_ERROR",
      e.message || "Internal server error",
    );
  }
}
