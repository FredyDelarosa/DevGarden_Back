import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/user';

export interface AuthRequest extends Request {
  user?: User;
}

export async function verifyToken(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer '))
      return res.status(401).json({ error: 'Token no proporcionado' });

    const token = authHeader.split(' ')[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      userId: number;
      email: string;
    };

    const user = await User.findByPk(decoded.userId);
    if (!user)
      return res.status(401).json({ error: 'Usuario no encontrado' });

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

// Middleware adicional: verifica que además tenga suscripción activa
export async function verifySubscription(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  await verifyToken(req, res, async () => {
    const user = req.user!;

    if (user.subscriptionStatus !== 'active')
      return res.status(403).json({
        error: 'Suscripción inactiva',
        subscriptionStatus: user.subscriptionStatus,
      });

    // Verificar que no haya expirado localmente
    if (user.subscriptionExpiresAt && new Date() > user.subscriptionExpiresAt)
      return res.status(403).json({
        error: 'Suscripción expirada',
        subscriptionStatus: user.subscriptionStatus,
      });

    next();
  });
}