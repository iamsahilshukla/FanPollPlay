import { Injectable, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { FirebaseService } from '../firebase/firebase.service';
import { PoolsService } from '../pools/pools.service';
import { ParticipantsService } from '../participants/participants.service';
import { JoinPoolDto } from './dto/join-pool.dto';

const OTP_TTL_MS = 10 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly pools: PoolsService,
    private readonly participants: ParticipantsService,
    private readonly jwt: JwtService,
  ) {}

  async joinPool(dto: JoinPoolDto): Promise<{ participantId: string; token: string }> {
    const valid = await this.pools.validatePasscode(dto.poolId, dto.passcode);
    if (!valid) throw new ForbiddenException('Invalid passcode');

    // Check if returning participant BEFORE capacity check — their slot is already counted
    const existing = await this.participants.findByName(dto.poolId, dto.name);
    if (existing) return { participantId: existing.participantId, token: existing.token };

    const atCap = await this.pools.isAtCapacity(dto.poolId);
    if (atCap) throw new ForbiddenException('Pool is full — ask the organiser to upgrade to continue');

    const created = await this.participants.create(dto.poolId, dto.name);
    await this.pools.incrementParticipantCount(dto.poolId);
    return created;
  }

  async sendAdminOtp(phone: string): Promise<void> {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.firebase.db.collection('admin_otps').doc(phone).set({ otp, expiresAt });

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] OTP for ${phone}: ${otp}`);
    }
  }

  async verifyAdminOtp(phone: string, otp: string): Promise<{ accessToken: string }> {
    const snap = await this.firebase.db.collection('admin_otps').doc(phone).get();
    if (!snap.exists) throw new ForbiddenException('No OTP found — request a new one');

    const data = snap.data() as { otp: string; expiresAt: { toDate: () => Date } };

    if (data.expiresAt.toDate() < new Date()) {
      await this.firebase.db.collection('admin_otps').doc(phone).delete();
      throw new ForbiddenException('OTP expired — request a new one');
    }

    if (data.otp !== otp) throw new ForbiddenException('Invalid OTP');

    // Only delete on success
    await this.firebase.db.collection('admin_otps').doc(phone).delete();

    const accessToken = this.jwt.sign({ sub: phone, role: 'admin' });
    return { accessToken };
  }
}
