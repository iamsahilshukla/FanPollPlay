import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FieldValue } from 'firebase-admin/firestore';
import { FirebaseService } from '../firebase/firebase.service';
import { CreatePoolDto } from './dto/create-pool.dto';

const PASSCODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export interface PoolData {
  name: string;
  adminPhone: string;
  eventId: string;
  passcode: string;
  participantCount: number;
  isPaid: boolean;
  createdAt: FirebaseFirestore.Timestamp | FirebaseFirestore.FieldValue;
}

export interface Pool extends PoolData {
  poolId: string;
}

@Injectable()
export class PoolsService {
  private readonly FREE_TIER_LIMIT = 15;

  constructor(
    private readonly firebase: FirebaseService,
    private readonly config: ConfigService,
  ) {}

  private generatePasscode(): string {
    return Array.from(
      { length: 6 },
      () => PASSCODE_CHARS[Math.floor(Math.random() * PASSCODE_CHARS.length)],
    ).join('');
  }

  async createPool(dto: CreatePoolDto & { adminPhone: string }): Promise<{ poolId: string; passcode: string; shareableLink: string }> {
    const ref = this.firebase.db.collection('pools').doc();
    const passcode = this.generatePasscode();
    const frontendUrl = this.config.get('FRONTEND_URL') ?? 'http://localhost:3000';

    await ref.set({
      name: dto.name,
      adminPhone: dto.adminPhone,
      eventId: dto.eventId,
      passcode,
      participantCount: 0,
      isPaid: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    return {
      poolId: ref.id,
      passcode,
      shareableLink: `${frontendUrl}/pools/${ref.id}`,
    };
  }

  async listPoolsByAdmin(adminPhone: string): Promise<Pool[]> {
    const snap = await this.firebase.db
      .collection('pools')
      .where('adminPhone', '==', adminPhone)
      .get();
    return snap.docs
      .map(doc => ({ poolId: doc.id, ...(doc.data() as PoolData) }))
      .sort((a, b) => {
        const ta = (a.createdAt as FirebaseFirestore.Timestamp)?.toMillis?.() ?? 0;
        const tb = (b.createdAt as FirebaseFirestore.Timestamp)?.toMillis?.() ?? 0;
        return tb - ta;
      });
  }

  async getPool(poolId: string): Promise<Pool> {
    const snap = await this.firebase.db.collection('pools').doc(poolId).get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    return { poolId: snap.id, ...(snap.data() as PoolData) };
  }

  async validatePasscode(poolId: string, passcode: string): Promise<boolean> {
    const snap = await this.firebase.db.collection('pools').doc(poolId).get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    return (snap.data() as PoolData).passcode === passcode.toUpperCase();
  }

  async isAtCapacity(poolId: string): Promise<boolean> {
    const snap = await this.firebase.db.collection('pools').doc(poolId).get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    const pool = snap.data() as PoolData;
    return !pool.isPaid && pool.participantCount >= this.FREE_TIER_LIMIT;
  }

  async incrementParticipantCount(poolId: string): Promise<void> {
    const ref = this.firebase.db.collection('pools').doc(poolId);
    const snap = await ref.get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    await ref.update({ participantCount: FieldValue.increment(1) });
  }
}
