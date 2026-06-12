import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, getApp, getApps, App, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';

@Injectable()
export class FirebaseService {
  private readonly app: App;

  constructor(private readonly config: ConfigService) {
    if (!getApps().length) {
      this.app = initializeApp({
        credential: cert({
          projectId: this.config.getOrThrow('FIREBASE_PROJECT_ID'),
          clientEmail: this.config.getOrThrow('FIREBASE_CLIENT_EMAIL'),
          privateKey: this.config
            .getOrThrow<string>('FIREBASE_PRIVATE_KEY')
            .replace(/\\n/g, '\n'),
        }),
      });
    } else {
      this.app = getApp();
    }
  }

  get db() {
    return getFirestore(this.app);
  }

  get auth() {
    return getAuth(this.app);
  }
}
