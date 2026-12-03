import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";

import { env } from "../config/env";
import { UserRole } from "../generated/prisma/enums";

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

// Extract and validate the Bearer token from the Authorization header.
const extractBearerToken = (req: Request): string | null => {
  const authHeader = req.headers.authorization;

  const match = authHeader?.match(/^Bearer\s+(\S+)$/i);

  return match ? match[1] : null;
};

// Validate the JWT and extract the authenticated user's details.
const verifyAccessToken = (token: string): AuthenticatedUser | null => {
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret);

    if (typeof decoded === "string") {
      return null;
    }

    const payload = decoded as JwtPayload;

    const userId = payload.sub;
    const role = payload.role;

    if (
      typeof userId !== "string" ||
      !userId.trim() ||
      (role !== UserRole.TENANT && role !== UserRole.LANDLORD)
    ) {
      return null;
    }

    return {
      id: userId,
      role,
    };
  } catch {
    return null;
  }
};

// Required authentication.
export const authenticate = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void => {
  const token = extractBearerToken(req);

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Authentication token is required.",
    });

    return;
  }

  const user = verifyAccessToken(token);

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });

    return;
  }

  req.user = user;

  next();
};

// Role-based authorization.
export const requireRole = (...roles: UserRole[]) => {
  return (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication is required.",
      });

      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: "You do not have permission to access this resource.",
      });

      return;
    }

    next();
  };
};

// Optional authentication.
// Requests without a token continue as unauthenticated visitors.
export const optionalAuthenticate = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    next();
    return;
  }

  const token = extractBearerToken(req);

  if (!token) {
    res.status(401).json({
      success: false,
      message: "Invalid authorization header.",
    });

    return;
  }

  const user = verifyAccessToken(token);

  if (!user) {
    res.status(401).json({
      success: false,
      message: "Invalid or expired authentication token.",
    });

    return;
  }

  req.user = user;

  next();
};
