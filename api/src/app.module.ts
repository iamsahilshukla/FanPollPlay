import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseModule } from './firebase/firebase.module';
import { PoolsModule } from './pools/pools.module';
import { ParticipantsModule } from './participants/participants.module';
import { AuthModule } from './auth/auth.module';
import { PicksModule } from './picks/picks.module';
import { ScoresModule } from './scores/scores.module';
import { MatchesModule } from './matches/matches.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
    PoolsModule,
    ParticipantsModule,
    AuthModule,
    PicksModule,
    ScoresModule,
    MatchesModule,
  ],
})
export class AppModule {}
