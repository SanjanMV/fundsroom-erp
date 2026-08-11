import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../config/prisma.js";
import { env } from "../config/env.js";
import { loginSchema, registerSchemaWithRole } from "../validators/schemas.js";
import { ok, fail } from "../utils/api.js";
export async function register(req: Request, res: Response) {
  const parsed = registerSchemaWithRole.safeParse(req.body);
  if (!parsed.success)
    return fail(
      res,
      400,
      "VALIDATION_ERROR",
      "Invalid registration data",
      parsed.error.flatten(),
    );
  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing)
    return fail(
      res,
      409,
      "EMAIL_EXISTS",
      "An account with this email already exists",
    );
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const u = await prisma.user.create({
    data: { name: parsed.data.name, email, passwordHash, role: parsed.data.requestedRole, requestedRole: parsed.data.requestedRole, status: "PENDING" },
  });
  return ok(
    res,
    { user: { id: u.id, name: u.name, email: u.email, requestedRole: u.requestedRole, status: u.status } },
    201,
  );
}
export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success)
    return fail(
      res,
      400,
      "VALIDATION_ERROR",
      "Invalid login data",
      parsed.error.flatten(),
    );
  const u = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });
  if (!u || !(await bcrypt.compare(parsed.data.password, u.passwordHash)))
    return fail(res, 401, "INVALID_CREDENTIALS", "Invalid email or password");
  if (u.status !== "APPROVED")
    return fail(res, 403, u.status === "PENDING" ? "ACCOUNT_PENDING" : "ACCOUNT_REJECTED", u.status === "PENDING" ? "Your account is awaiting admin approval" : "Your account was rejected by an administrator");
  const token = jwt.sign(
    { id: u.id, email: u.email, name: u.name, role: u.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any },
  );
  return ok(res, {
    token,
    user: { id: u.id, name: u.name, email: u.email, role: u.role },
  });
}
export async function pending(req: Request, res: Response) {
  return ok(res, await prisma.user.findMany({ where: { status: "PENDING" }, select: { id: true, name: true, email: true, requestedRole: true, status: true, createdAt: true }, orderBy: { createdAt: "asc" } }));
}
export async function approve(req: Request, res: Response) {
  const u = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
  if (!u) return fail(res, 404, "NOT_FOUND", "User not found");
  if (u.status !== "PENDING") return fail(res, 409, "INVALID_STATUS", "Only pending accounts can be approved");
  return ok(res, await prisma.user.update({ where: { id: u.id }, data: { role: u.requestedRole, status: "APPROVED" }, select: { id: true, name: true, email: true, role: true, status: true } }));
}
export async function reject(req: Request, res: Response) {
  const u = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
  if (!u) return fail(res, 404, "NOT_FOUND", "User not found");
  if (u.status !== "PENDING") return fail(res, 409, "INVALID_STATUS", "Only pending accounts can be rejected");
  return ok(res, await prisma.user.update({ where: { id: u.id }, data: { status: "REJECTED" }, select: { id: true, name: true, email: true, requestedRole: true, status: true } }));
}
