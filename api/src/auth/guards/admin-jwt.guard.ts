import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AdminJwtGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing admin token');
    }

    const token = authHeader.slice(7);
    let payload: { sub: string; role: string };
    try {
      payload = this.jwt.verify(token, { secret: this.config.getOrThrow('JWT_SECRET') }) as { sub: string; role: string };
    } catch {
      throw new UnauthorizedException('Invalid or expired admin token');
    }

    if (payload.role !== 'admin') throw new UnauthorizedException('Not an admin token');
    request.admin = payload;
    return true;
  }
}
