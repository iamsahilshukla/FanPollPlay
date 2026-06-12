import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ParticipantsService } from '../../participants/participants.service';

@Injectable()
export class ParticipantTokenGuard implements CanActivate {
  constructor(private readonly participants: ParticipantsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const poolId = request.params.poolId as string;
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing participant token');
    }

    const token = authHeader.slice(7);
    const participant = await this.participants.findByToken(poolId, token);
    if (!participant) throw new UnauthorizedException('Invalid or expired token');

    request.participant = participant;
    return true;
  }
}
