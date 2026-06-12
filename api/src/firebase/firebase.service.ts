import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { initializeApp, getApp, getApps, cert, App } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getAuth, Auth } from 'firebase-admin/auth';

@Injectable()
export class FirebaseService {
  private readonly app: App;
  private readonly _db: Firestore;
  private readonly _auth: Auth;

  constructor(private readonly config: ConfigService) {
    this.app = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert({
            projectId: this.config.getOrThrow('FIREBASE_PROJECT_ID'),
            clientEmail: this.config.getOrThrow('FIREBASE_CLIENT_EMAIL'),
            privateKey: this.config
              .getOrThrow<string>('FIREBASE_PRIVATE_KEY')
              .replace(/\\n/g, '\n'),
          }),
        });

    this._db = getFirestore(this.app);
    this._auth = getAuth(this.app);
  }

  get db(): Firestore {
    return this._db;
  }

  get auth(): Auth {
    return this._auth;
  }
}
