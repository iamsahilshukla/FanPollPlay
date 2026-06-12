import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { FirebaseService } from '../firebase/firebase.service';

export interface Participant {
  participantId: string;
  name: string;
  token: string;
  joinedAt: Date;
}

@Injectable()
export class ParticipantsService {
  constructor(private readonly firebase: FirebaseService) {}

  async findByName(poolId: string, name: string): Promise<Participant | null> {
    const snap = await this.firebase.db
      .collection('participants')
      .doc(poolId)
      .collection('members')
      .where('name', '==', name)
      .orderBy('joinedAt', 'desc')
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { participantId: doc.id, ...(doc.data() as Omit<Participant, 'participantId'>) };
  }

  async findByToken(poolId: string, token: string): Promise<Participant | null> {
    const snap = await this.firebase.db
      .collection('participants')
      .doc(poolId)
      .collection('members')
      .where('token', '==', token)
      .limit(1)
      .get();

    if (snap.empty) return null;
    const doc = snap.docs[0];
    return { participantId: doc.id, ...(doc.data() as Omit<Participant, 'participantId'>) };
  }

  async create(poolId: string, name: string): Promise<{ participantId: string; token: string }> {
    const token = uuidv4();
    const ref = this.firebase.db
      .collection('participants')
      .doc(poolId)
      .collection('members')
      .doc();

    await ref.set({ name, token, joinedAt: new Date() });
    return { participantId: ref.id, token };
  }

  async listAll(poolId: string): Promise<Participant[]> {
    const snap = await this.firebase.db
      .collection('participants')
      .doc(poolId)
      .collection('members')
      .orderBy('joinedAt')
      .get();

    return snap.docs.map((doc) => ({
      participantId: doc.id,
      ...(doc.data() as Omit<Participant, 'participantId'>),
    }));
  }
}
