import bcrypt from "bcrypt";
import { Request, Response, NextFunction } from "express";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session.adminUserId) {
    return next();
  }
  
  res.status(401).json({ error: "Authentication required" });
}

export function isAuthenticated(req: Request): boolean {
  return !!req.session.adminUserId;
}
