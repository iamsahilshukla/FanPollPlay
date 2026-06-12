import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AdminJwtGuard } from './guards/admin-jwt.guard';
import { ParticipantTokenGuard } from './guards/participant-token.guard';
import { PoolsModule } from '../pools/pools.module';
import { ParticipantsModule } from '../participants/participants.module';

@Module({
  imports: [
    forwardRef(() => PoolsModule),
    forwardRef(() => ParticipantsModule),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_SECRET'),
        signOptions: { expiresIn: `${config.get('JWT_EXPIRY', '86400')}s` },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AdminJwtGuard, ParticipantTokenGuard],
  exports: [AuthService, AdminJwtGuard, ParticipantTokenGuard, JwtModule],
})
export class AuthModule {}
