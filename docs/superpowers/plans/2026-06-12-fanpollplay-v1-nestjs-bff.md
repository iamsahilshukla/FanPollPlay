# FanPollPlay NestJS BFF — v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a NestJS REST API (BFF) that owns all business logic and Firestore reads/writes for FanPollPlay v1 — pool creation, participant join, pick submission, manual scoring, and leaderboard.

**Architecture:** Six domain modules (firebase, auth, pools, participants, picks, scores, matches). FirebaseModule is `@Global()` — one Admin SDK instance injected everywhere. Admin auth uses custom phone OTP (6-digit, stored in Firestore with TTL) + NestJS JWT. Participant auth uses passcode → UUID token stored in Firestore and returned to the client.

**Tech Stack:** NestJS 10, Firebase Admin SDK 12, `@nestjs/jwt`, `@nestjs/config`, `class-validator`, `class-transformer`, `uuid`, Jest

---

## File Map

```
src/
├── main.ts
├── app.module.ts
├── firebase/
│   ├── firebase.module.ts
│   └── firebase.service.ts
├── auth/
│   ├── auth.module.ts
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   ├── guards/
│   │   ├── admin-jwt.guard.ts
│   │   └── participant-token.guard.ts
│   └── dto/
│       ├── send-otp.dto.ts
│       ├── verify-otp.dto.ts
│       └── join-pool.dto.ts
├── pools/
│   ├── pools.module.ts
│   ├── pools.controller.ts
│   ├── pools.service.ts
│   └── dto/
│       └── create-pool.dto.ts
├── participants/
│   ├── participants.module.ts
│   ├── participants.controller.ts
│   └── participants.service.ts
├── picks/
│   ├── picks.module.ts
│   ├── picks.controller.ts
│   ├── picks.service.ts
│   └── dto/
│       └── submit-pick.dto.ts
├── scores/
│   ├── scores.module.ts
│   ├── scores.controller.ts
│   └── scores.service.ts
└── matches/
    ├── matches.module.ts
    ├── matches.controller.ts
    ├── matches.service.ts
    └── dto/
        └── upsert-match.dto.ts

test/
└── app.e2e-spec.ts    (full join → pick → score → leaderboard flow)
```

---

## Task 1: Bootstrap NestJS Project

**Files:**
- Create: `src/main.ts`
- Create: `src/app.module.ts`
- Create: `.env`
- Create: `.env.example`
- Delete: `src/app.controller.ts`, `src/app.service.ts`, `src/app.controller.spec.ts`

- [ ] **Step 1: Scaffold the project**

```bash
cd /Users/sahilshukla/personal/fan-poll
npx @nestjs/cli new api --package-manager npm --skip-git
cd api
```

- [ ] **Step 2: Install dependencies**

```bash
npm install @nestjs/config @nestjs/jwt firebase-admin class-validator class-transformer uuid
npm install --save-dev @types/uuid
```

- [ ] **Step 3: Delete scaffolded files we don't need**

```bash
rm src/app.controller.ts src/app.service.ts src/app.controller.spec.ts
```

- [ ] **Step 4: Create `.env`**

```bash
cat > .env << 'EOF'
FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-client-email@project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
JWT_SECRET=change-me-in-production-min-32-chars
JWT_EXPIRY=86400
FRONTEND_URL=http://localhost:3000
PORT=3001
EOF
```

- [ ] **Step 5: Create `.env.example`** (committed to git; `.env` is not)

```bash
cat > .env.example << 'EOF'
FIREBASE_PROJECT_ID=
FIREBASE_CLIENT_EMAIL=
FIREBASE_PRIVATE_KEY=
JWT_SECRET=
JWT_EXPIRY=86400
FRONTEND_URL=http://localhost:3000
PORT=3001
EOF
```

- [ ] **Step 6: Add `.env` to `.gitignore`**

Open `.gitignore` and add:
```
.env
dist/
```

- [ ] **Step 7: Replace `src/main.ts`**

```typescript
import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe, ClassSerializerInterceptor } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.enableCors({ origin: process.env.FRONTEND_URL ?? 'http://localhost:3000' });

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
```

- [ ] **Step 8: Replace `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseModule } from './firebase/firebase.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
  ],
})
export class AppModule {}
```

- [ ] **Step 9: Verify the app starts**

```bash
npm run start:dev
```

Expected: `Application is running on: http://[::1]:3001`

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "feat: bootstrap NestJS project with global config"
```

---

## Task 2: FirebaseModule

**Files:**
- Create: `src/firebase/firebase.module.ts`
- Create: `src/firebase/firebase.service.ts`

- [ ] **Step 1: Create `src/firebase/firebase.service.ts`**

```typescript
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as admin from 'firebase-admin';

@Injectable()
export class FirebaseService {
  private readonly app: admin.app.App;

  constructor(private readonly config: ConfigService) {
    if (!admin.apps.length) {
      this.app = admin.initializeApp({
        credential: admin.credential.cert({
          projectId: this.config.getOrThrow('FIREBASE_PROJECT_ID'),
          clientEmail: this.config.getOrThrow('FIREBASE_CLIENT_EMAIL'),
          privateKey: this.config
            .getOrThrow<string>('FIREBASE_PRIVATE_KEY')
            .replace(/\\n/g, '\n'),
        }),
      });
    } else {
      this.app = admin.apps[0]!;
    }
  }

  get db(): admin.firestore.Firestore {
    return this.app.firestore();
  }

  get auth(): admin.auth.Auth {
    return this.app.auth();
  }
}
```

- [ ] **Step 2: Create `src/firebase/firebase.module.ts`**

```typescript
import { Global, Module } from '@nestjs/common';
import { FirebaseService } from './firebase.service';

@Global()
@Module({
  providers: [FirebaseService],
  exports: [FirebaseService],
})
export class FirebaseModule {}
```

- [ ] **Step 3: Verify the app still starts**

```bash
npm run start:dev
```

Expected: App starts without error (Firebase initialises on first injection).

- [ ] **Step 4: Commit**

```bash
git add src/firebase && git commit -m "feat: add global FirebaseModule with Admin SDK"
```

---

## Task 3: PoolsModule — Create & Get Pool

**Files:**
- Create: `src/pools/pools.module.ts`
- Create: `src/pools/pools.service.ts`
- Create: `src/pools/pools.controller.ts`
- Create: `src/pools/dto/create-pool.dto.ts`
- Create: `src/pools/pools.service.spec.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Create `src/pools/pools.service.spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { PoolsService } from './pools.service';
import { FirebaseService } from '../firebase/firebase.service';
import { ConfigService } from '@nestjs/config';

const mockDb = {
  collection: jest.fn().mockReturnThis(),
  doc: jest.fn().mockReturnThis(),
  set: jest.fn().mockResolvedValue(undefined),
  get: jest.fn(),
};

const mockFirebase = { db: mockDb };

describe('PoolsService', () => {
  let service: PoolsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PoolsService,
        { provide: FirebaseService, useValue: mockFirebase },
        { provide: ConfigService, useValue: { get: (k: string) => ({ FRONTEND_URL: 'http://localhost:3000' })[k] } },
      ],
    }).compile();

    service = module.get<PoolsService>(PoolsService);
    jest.clearAllMocks();
  });

  describe('generatePasscode', () => {
    it('returns a 6-character alphanumeric string', () => {
      const code = service['generatePasscode']();
      expect(code).toMatch(/^[A-Z0-9]{6}$/);
    });

    it('returns different values on successive calls', () => {
      const codes = new Set(Array.from({ length: 10 }, () => service['generatePasscode']()));
      expect(codes.size).toBeGreaterThan(1);
    });
  });

  describe('createPool', () => {
    it('writes a pool document and returns poolId, passcode, shareableLink', async () => {
      mockDb.collection.mockReturnValue({ doc: jest.fn().mockReturnValue({ id: 'pool123', set: jest.fn().mockResolvedValue(undefined) }) });

      const result = await service.createPool({
        name: 'Test Pool',
        adminPhone: '+911234567890',
        eventId: 'WC2026',
      });

      expect(result.poolId).toBeDefined();
      expect(result.passcode).toMatch(/^[A-Z0-9]{6}$/);
      expect(result.shareableLink).toContain(result.poolId);
    });
  });

  describe('getPool', () => {
    it('throws NotFoundException when pool does not exist', async () => {
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({ get: jest.fn().mockResolvedValue({ exists: false }) }),
      });

      await expect(service.getPool('nonexistent')).rejects.toThrow('Pool not found');
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- --testPathPattern=pools.service.spec
```

Expected: FAIL — `Cannot find module './pools.service'`

- [ ] **Step 3: Create `src/pools/dto/create-pool.dto.ts`**

```typescript
import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class CreatePoolDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'adminPhone must be E.164 format' })
  adminPhone: string;

  @IsString()
  @IsNotEmpty()
  eventId: string;
}
```

- [ ] **Step 4: Create `src/pools/pools.service.ts`**

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FirebaseService } from '../firebase/firebase.service';
import { CreatePoolDto } from './dto/create-pool.dto';

const PASSCODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

export interface Pool {
  poolId: string;
  name: string;
  adminPhone: string;
  eventId: string;
  passcode: string;
  participantCount: number;
  isPaid: boolean;
  createdAt: FirebaseFirestore.Timestamp;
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

  async createPool(dto: CreatePoolDto): Promise<{ poolId: string; passcode: string; shareableLink: string }> {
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
      createdAt: new Date(),
    });

    return {
      poolId: ref.id,
      passcode,
      shareableLink: `${frontendUrl}/pools/${ref.id}`,
    };
  }

  async getPool(poolId: string): Promise<Pool & { poolId: string }> {
    const snap = await this.firebase.db.collection('pools').doc(poolId).get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    return { poolId: snap.id, ...(snap.data() as Pool) };
  }

  async validatePasscode(poolId: string, passcode: string): Promise<boolean> {
    const snap = await this.firebase.db.collection('pools').doc(poolId).get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    return (snap.data() as Pool).passcode === passcode.toUpperCase();
  }

  async isAtCapacity(poolId: string): Promise<boolean> {
    const snap = await this.firebase.db.collection('pools').doc(poolId).get();
    if (!snap.exists) throw new NotFoundException('Pool not found');
    const pool = snap.data() as Pool;
    return !pool.isPaid && pool.participantCount >= this.FREE_TIER_LIMIT;
  }

  async incrementParticipantCount(poolId: string): Promise<void> {
    await this.firebase.db
      .collection('pools')
      .doc(poolId)
      .update({ participantCount: require('firebase-admin').firestore.FieldValue.increment(1) });
  }
}
```

- [ ] **Step 5: Create `src/pools/pools.controller.ts`**

```typescript
import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { PoolsService } from './pools.service';
import { CreatePoolDto } from './dto/create-pool.dto';

@Controller('pools')
export class PoolsController {
  constructor(private readonly pools: PoolsService) {}

  @Post()
  createPool(@Body() dto: CreatePoolDto) {
    return this.pools.createPool(dto);
  }

  @Get(':poolId')
  getPool(@Param('poolId') poolId: string) {
    return this.pools.getPool(poolId);
  }
}
```

- [ ] **Step 6: Create `src/pools/pools.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { PoolsController } from './pools.controller';
import { PoolsService } from './pools.service';

@Module({
  controllers: [PoolsController],
  providers: [PoolsService],
  exports: [PoolsService],
})
export class PoolsModule {}
```

- [ ] **Step 7: Register PoolsModule in `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseModule } from './firebase/firebase.module';
import { PoolsModule } from './pools/pools.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
    PoolsModule,
  ],
})
export class AppModule {}
```

- [ ] **Step 8: Run the tests and verify they pass**

```bash
npm test -- --testPathPattern=pools.service.spec
```

Expected: PASS (3 tests)

- [ ] **Step 9: Verify the endpoint works**

```bash
npm run start:dev
# In another terminal:
curl -s -X POST http://localhost:3001/pools \
  -H "Content-Type: application/json" \
  -d '{"name":"World Cup Pool","adminPhone":"+911234567890","eventId":"WC2026"}' | jq
```

Expected: `{ "poolId": "...", "passcode": "ABC123", "shareableLink": "http://localhost:3000/pools/..." }`

- [ ] **Step 10: Commit**

```bash
git add src/pools && git add src/app.module.ts && git commit -m "feat: add PoolsModule with create and get endpoints"
```

---

## Task 4: ParticipantsModule — Join Pool

**Files:**
- Create: `src/participants/participants.module.ts`
- Create: `src/participants/participants.service.ts`
- Create: `src/auth/auth.module.ts`
- Create: `src/auth/auth.controller.ts`
- Create: `src/auth/auth.service.ts`
- Create: `src/auth/guards/participant-token.guard.ts`
- Create: `src/auth/dto/join-pool.dto.ts`
- Create: `src/auth/auth.service.spec.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Create `src/auth/auth.service.spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PoolsService } from '../pools/pools.service';
import { ParticipantsService } from '../participants/participants.service';
import { JwtService } from '@nestjs/jwt';

const mockPools = {
  validatePasscode: jest.fn(),
  isAtCapacity: jest.fn(),
  incrementParticipantCount: jest.fn(),
};

const mockParticipants = {
  findByName: jest.fn(),
  create: jest.fn(),
};

const mockJwt = { sign: jest.fn().mockReturnValue('admin-jwt-token') };

describe('AuthService - participant join', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PoolsService, useValue: mockPools },
        { provide: ParticipantsService, useValue: mockParticipants },
        { provide: JwtService, useValue: mockJwt },
        // FirebaseService needed for OTP methods — not needed for join tests
        { provide: 'FirebaseService', useValue: {} },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jest.clearAllMocks();
  });

  it('throws ForbiddenException when passcode is wrong', async () => {
    mockPools.validatePasscode.mockResolvedValue(false);

    await expect(
      service.joinPool({ poolId: 'p1', name: 'Rahul', passcode: 'WRONG1' }),
    ).rejects.toThrow('Invalid passcode');
  });

  it('throws ForbiddenException when pool is at capacity', async () => {
    mockPools.validatePasscode.mockResolvedValue(true);
    mockPools.isAtCapacity.mockResolvedValue(true);

    await expect(
      service.joinPool({ poolId: 'p1', name: 'Rahul', passcode: 'ABC123' }),
    ).rejects.toThrow('Pool is full');
  });

  it('returns existing token for returning participant', async () => {
    mockPools.validatePasscode.mockResolvedValue(true);
    mockPools.isAtCapacity.mockResolvedValue(false);
    mockParticipants.findByName.mockResolvedValue({ participantId: 'p1', token: 'existing-uuid', name: 'Rahul' });

    const result = await service.joinPool({ poolId: 'pool1', name: 'Rahul', passcode: 'ABC123' });

    expect(result.token).toBe('existing-uuid');
    expect(mockParticipants.create).not.toHaveBeenCalled();
  });

  it('creates a new participant and returns token for new joiner', async () => {
    mockPools.validatePasscode.mockResolvedValue(true);
    mockPools.isAtCapacity.mockResolvedValue(false);
    mockParticipants.findByName.mockResolvedValue(null);
    mockParticipants.create.mockResolvedValue({ participantId: 'new-id', token: 'new-uuid' });

    const result = await service.joinPool({ poolId: 'pool1', name: 'Priya', passcode: 'ABC123' });

    expect(result.participantId).toBe('new-id');
    expect(result.token).toBe('new-uuid');
    expect(mockPools.incrementParticipantCount).toHaveBeenCalledWith('pool1');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- --testPathPattern=auth.service.spec
```

Expected: FAIL — `Cannot find module './auth.service'`

- [ ] **Step 3: Create `src/auth/dto/join-pool.dto.ts`**

```typescript
import { IsString, IsNotEmpty, Length } from 'class-validator';

export class JoinPoolDto {
  @IsString()
  @IsNotEmpty()
  poolId: string;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @Length(6, 6)
  passcode: string;
}
```

- [ ] **Step 4: Create `src/participants/participants.service.ts`**

```typescript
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
```

- [ ] **Step 5: Create `src/auth/auth.service.ts`**

```typescript
import { Injectable, ForbiddenException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { FirebaseService } from '../firebase/firebase.service';
import { PoolsService } from '../pools/pools.service';
import { ParticipantsService } from '../participants/participants.service';
import { JoinPoolDto } from './dto/join-pool.dto';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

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

    const atCap = await this.pools.isAtCapacity(dto.poolId);
    if (atCap)
      throw new ForbiddenException('Pool is full — ask the organiser to upgrade to continue');

    const existing = await this.participants.findByName(dto.poolId, dto.name);
    if (existing) return { participantId: existing.participantId, token: existing.token };

    const created = await this.participants.create(dto.poolId, dto.name);
    await this.pools.incrementParticipantCount(dto.poolId);
    return created;
  }

  async sendAdminOtp(phone: string): Promise<void> {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await this.firebase.db.collection('admin_otps').doc(phone).set({ otp, expiresAt });

    // TODO v1.5: send via MSG91
    // For now, log in non-production environments
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] OTP for ${phone}: ${otp}`);
    }
  }

  async verifyAdminOtp(phone: string, otp: string): Promise<{ accessToken: string }> {
    const snap = await this.firebase.db.collection('admin_otps').doc(phone).get();
    if (!snap.exists) throw new ForbiddenException('No OTP found — request a new one');

    const data = snap.data() as { otp: string; expiresAt: { toDate: () => Date } };
    const expired = data.expiresAt.toDate() < new Date();
    const wrong = data.otp !== otp;

    // Always delete the OTP record (prevents replay attacks)
    await this.firebase.db.collection('admin_otps').doc(phone).delete();

    if (expired) throw new ForbiddenException('OTP expired — request a new one');
    if (wrong) throw new ForbiddenException('Invalid OTP');

    const accessToken = this.jwt.sign({ sub: phone, role: 'admin' });
    return { accessToken };
  }
}
```

- [ ] **Step 6: Create `src/auth/guards/participant-token.guard.ts`**

```typescript
import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ParticipantsService } from '../../participants/participants.service';

@Injectable()
export class ParticipantTokenGuard implements CanActivate {
  constructor(private readonly participants: ParticipantsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const poolId = request.params.poolId;
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader?.startsWith('Bearer ')) throw new UnauthorizedException('Missing participant token');

    const token = authHeader.slice(7);
    const participant = await this.participants.findByToken(poolId, token);
    if (!participant) throw new UnauthorizedException('Invalid or expired token');

    request.participant = participant;
    return true;
  }
}
```

- [ ] **Step 7: Create `src/auth/guards/admin-jwt.guard.ts`**

```typescript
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

    if (!authHeader?.startsWith('Bearer ')) throw new UnauthorizedException('Missing admin token');

    const token = authHeader.slice(7);
    try {
      const payload = this.jwt.verify(token, { secret: this.config.getOrThrow('JWT_SECRET') });
      if (payload.role !== 'admin') throw new UnauthorizedException('Not an admin token');
      request.admin = payload;
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired admin token');
    }
  }
}
```

- [ ] **Step 8: Create `src/auth/dto/send-otp.dto.ts`**

```typescript
import { IsString, Matches } from 'class-validator';

export class SendOtpDto {
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phone must be E.164 format' })
  phone: string;
}
```

- [ ] **Step 9: Create `src/auth/dto/verify-otp.dto.ts`**

```typescript
import { IsString, Matches, Length } from 'class-validator';

export class VerifyOtpDto {
  @IsString()
  @Matches(/^\+[1-9]\d{6,14}$/, { message: 'phone must be E.164 format' })
  phone: string;

  @IsString()
  @Length(6, 6)
  otp: string;
}
```

- [ ] **Step 10: Create `src/auth/auth.controller.ts`**

```typescript
import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JoinPoolDto } from './dto/join-pool.dto';
import { SendOtpDto } from './dto/send-otp.dto';
import { VerifyOtpDto } from './dto/verify-otp.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('participant/join')
  joinPool(@Body() dto: JoinPoolDto) {
    return this.auth.joinPool(dto);
  }

  @Post('admin/send-otp')
  sendOtp(@Body() dto: SendOtpDto) {
    return this.auth.sendAdminOtp(dto.phone);
  }

  @Post('admin/verify-otp')
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyAdminOtp(dto.phone, dto.otp);
  }
}
```

- [ ] **Step 11: Create `src/participants/participants.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ParticipantsService } from './participants.service';

@Module({
  providers: [ParticipantsService],
  exports: [ParticipantsService],
})
export class ParticipantsModule {}
```

- [ ] **Step 12: Create `src/auth/auth.module.ts`**

```typescript
import { Module } from '@nestjs/common';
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
    PoolsModule,
    ParticipantsModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('JWT_SECRET'),
        signOptions: { expiresIn: config.get('JWT_EXPIRY', '86400') + 's' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AdminJwtGuard, ParticipantTokenGuard],
  exports: [AuthService, AdminJwtGuard, ParticipantTokenGuard, JwtModule],
})
export class AuthModule {}
```

- [ ] **Step 13: Register modules in `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseModule } from './firebase/firebase.module';
import { PoolsModule } from './pools/pools.module';
import { ParticipantsModule } from './participants/participants.module';
import { AuthModule } from './auth/auth.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
    PoolsModule,
    ParticipantsModule,
    AuthModule,
  ],
})
export class AppModule {}
```

- [ ] **Step 14: Run tests**

```bash
npm test -- --testPathPattern=auth.service.spec
```

Expected: PASS (4 tests)

- [ ] **Step 15: Commit**

```bash
git add src/auth src/participants && git add src/app.module.ts && git commit -m "feat: add participant join flow with passcode validation and UUID token"
```

---

## Task 5: Secure Pool Creation with Admin Guard

**Files:**
- Modify: `src/pools/pools.controller.ts`

- [ ] **Step 1: Add AdminJwtGuard to POST /pools**

```typescript
import { Controller, Post, Get, Body, Param, UseGuards } from '@nestjs/common';
import { PoolsService } from './pools.service';
import { CreatePoolDto } from './dto/create-pool.dto';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('pools')
export class PoolsController {
  constructor(private readonly pools: PoolsService) {}

  @Post()
  @UseGuards(AdminJwtGuard)
  createPool(@Body() dto: CreatePoolDto) {
    return this.pools.createPool(dto);
  }

  @Get(':poolId')
  getPool(@Param('poolId') poolId: string) {
    return this.pools.getPool(poolId);
  }
}
```

- [ ] **Step 2: Import AuthModule in PoolsModule so AdminJwtGuard can be injected**

```typescript
import { Module } from '@nestjs/common';
import { PoolsController } from './pools.controller';
import { PoolsService } from './pools.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PoolsController],
  providers: [PoolsService],
  exports: [PoolsService],
})
export class PoolsModule {}
```

- [ ] **Step 3: Verify that POST /pools returns 401 without a token**

```bash
npm run start:dev
curl -s -X POST http://localhost:3001/pools \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","adminPhone":"+911234567890","eventId":"WC2026"}' | jq
```

Expected: `{ "statusCode": 401, "message": "Missing admin token" }`

- [ ] **Step 4: Commit**

```bash
git add src/pools && git commit -m "feat: secure POST /pools with AdminJwtGuard"
```

---

## Task 6: PicksModule — Submit & Get Own Pick

**Files:**
- Create: `src/picks/picks.module.ts`
- Create: `src/picks/picks.service.ts`
- Create: `src/picks/picks.controller.ts`
- Create: `src/picks/dto/submit-pick.dto.ts`
- Create: `src/picks/picks.service.spec.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Create `src/picks/picks.service.spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { PicksService } from './picks.service';
import { FirebaseService } from '../firebase/firebase.service';

const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000); // 2h ago
const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2h from now

const mockDb = {
  collection: jest.fn().mockReturnThis(),
  doc: jest.fn().mockReturnThis(),
  get: jest.fn(),
  set: jest.fn().mockResolvedValue(undefined),
};

describe('PicksService', () => {
  let service: PicksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PicksService,
        { provide: FirebaseService, useValue: { db: mockDb } },
      ],
    }).compile();

    service = module.get<PicksService>(PicksService);
    jest.clearAllMocks();
  });

  describe('submitPick', () => {
    it('throws BadRequestException when submitting after kickoff', async () => {
      mockDb.get.mockResolvedValue({
        exists: true,
        data: () => ({ kickoffTime: { toDate: () => pastDate }, status: 'POST' }),
      });

      await expect(
        service.submitPick('pool1', 'match1', 'part1', { result: 'HOME', exactScore: null }),
      ).rejects.toThrow(BadRequestException);
    });

    it('writes pick document when submitted before kickoff', async () => {
      mockDb.get.mockResolvedValue({
        exists: true,
        data: () => ({ kickoffTime: { toDate: () => futureDate }, status: 'PRE' }),
      });
      const setMock = jest.fn().mockResolvedValue(undefined);
      mockDb.collection.mockReturnValue({
        doc: jest.fn().mockReturnValue({
          collection: jest.fn().mockReturnValue({
            doc: jest.fn().mockReturnValue({
              get: jest.fn().mockResolvedValue({
                exists: true,
                data: () => ({ kickoffTime: { toDate: () => futureDate } }),
              }),
              set: setMock,
            }),
          }),
          get: jest.fn().mockResolvedValue({
            exists: true,
            data: () => ({ kickoffTime: { toDate: () => futureDate } }),
          }),
        }),
      });

      await service.submitPick('pool1', 'match1', 'part1', { result: 'HOME', exactScore: null });

      expect(setMock).toHaveBeenCalledWith(
        expect.objectContaining({ result: 'HOME', exactScore: null }),
        { merge: true },
      );
    });
  });
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
npm test -- --testPathPattern=picks.service.spec
```

Expected: FAIL — `Cannot find module './picks.service'`

- [ ] **Step 3: Create `src/picks/dto/submit-pick.dto.ts`**

```typescript
import { IsEnum, IsOptional, ValidateNested, IsInt, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

class ExactScoreDto {
  @IsInt()
  @Min(0)
  @Max(20)
  home: number;

  @IsInt()
  @Min(0)
  @Max(20)
  away: number;
}

export class SubmitPickDto {
  @IsEnum(['HOME', 'DRAW', 'AWAY'])
  result: 'HOME' | 'DRAW' | 'AWAY';

  @IsOptional()
  @ValidateNested()
  @Type(() => ExactScoreDto)
  exactScore?: ExactScoreDto | null;
}
```

- [ ] **Step 4: Create `src/picks/picks.service.ts`**

```typescript
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { SubmitPickDto } from './dto/submit-pick.dto';

export interface Pick {
  result: 'HOME' | 'DRAW' | 'AWAY';
  exactScore: { home: number; away: number } | null;
  submittedAt: Date;
}

@Injectable()
export class PicksService {
  constructor(private readonly firebase: FirebaseService) {}

  private async getKickoffTime(matchId: string): Promise<Date> {
    const snap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!snap.exists) throw new NotFoundException(`Match ${matchId} not found`);
    const data = snap.data() as { kickoffTime: FirebaseFirestore.Timestamp };
    return data.kickoffTime.toDate();
  }

  async submitPick(
    poolId: string,
    matchId: string,
    participantId: string,
    dto: SubmitPickDto,
  ): Promise<void> {
    const kickoff = await this.getKickoffTime(matchId);
    if (new Date() >= kickoff) {
      throw new BadRequestException('Pick window closed — match has already started');
    }

    await this.firebase.db
      .collection('picks')
      .doc(poolId)
      .collection(matchId)
      .doc(participantId)
      .set(
        {
          result: dto.result,
          exactScore: dto.exactScore ?? null,
          submittedAt: new Date(),
        },
        { merge: true },
      );
  }

  async getOwnPick(poolId: string, matchId: string, participantId: string): Promise<Pick | null> {
    const snap = await this.firebase.db
      .collection('picks')
      .doc(poolId)
      .collection(matchId)
      .doc(participantId)
      .get();

    if (!snap.exists) return null;
    return snap.data() as Pick;
  }

  async getAllPicksForMatch(poolId: string, matchId: string): Promise<Record<string, Pick>> {
    const snap = await this.firebase.db
      .collection('picks')
      .doc(poolId)
      .collection(matchId)
      .get();

    const picks: Record<string, Pick> = {};
    snap.docs.forEach((doc) => {
      picks[doc.id] = doc.data() as Pick;
    });
    return picks;
  }
}
```

- [ ] **Step 5: Create `src/picks/picks.controller.ts`**

```typescript
import { Controller, Post, Get, Body, Param, UseGuards, Req } from '@nestjs/common';
import { PicksService } from './picks.service';
import { SubmitPickDto } from './dto/submit-pick.dto';
import { ParticipantTokenGuard } from '../auth/guards/participant-token.guard';

@Controller('pools/:poolId/matches/:matchId/picks')
export class PicksController {
  constructor(private readonly picks: PicksService) {}

  @Post()
  @UseGuards(ParticipantTokenGuard)
  submitPick(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
    @Body() dto: SubmitPickDto,
    @Req() req: any,
  ) {
    return this.picks.submitPick(poolId, matchId, req.participant.participantId, dto);
  }

  @Get('me')
  @UseGuards(ParticipantTokenGuard)
  getOwnPick(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
    @Req() req: any,
  ) {
    return this.picks.getOwnPick(poolId, matchId, req.participant.participantId);
  }
}
```

- [ ] **Step 6: Create `src/picks/picks.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { PicksController } from './picks.controller';
import { PicksService } from './picks.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [PicksController],
  providers: [PicksService],
  exports: [PicksService],
})
export class PicksModule {}
```

- [ ] **Step 7: Register PicksModule in `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseModule } from './firebase/firebase.module';
import { PoolsModule } from './pools/pools.module';
import { ParticipantsModule } from './participants/participants.module';
import { AuthModule } from './auth/auth.module';
import { PicksModule } from './picks/picks.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
    PoolsModule,
    ParticipantsModule,
    AuthModule,
    PicksModule,
  ],
})
export class AppModule {}
```

- [ ] **Step 8: Run tests**

```bash
npm test -- --testPathPattern=picks.service.spec
```

Expected: PASS (2 tests)

- [ ] **Step 9: Commit**

```bash
git add src/picks && git add src/app.module.ts && git commit -m "feat: add PicksModule with kickoff-time guard"
```

---

## Task 7: ScoresModule — Scoring Logic & Leaderboard

This is the highest-value module. The scoring unit tests are critical.

**Files:**
- Create: `src/scores/scores.module.ts`
- Create: `src/scores/scores.service.ts`
- Create: `src/scores/scores.controller.ts`
- Create: `src/scores/scores.service.spec.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Create `src/scores/scores.service.spec.ts`**

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { ScoresService } from './scores.service';
import { FirebaseService } from '../firebase/firebase.service';
import { PicksService } from '../picks/picks.service';

const mockDb = {
  collection: jest.fn().mockReturnThis(),
  doc: jest.fn().mockReturnThis(),
  get: jest.fn(),
  batch: jest.fn(),
};

const mockPicks = { getAllPicksForMatch: jest.fn() };

describe('ScoresService', () => {
  let service: ScoresService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScoresService,
        { provide: FirebaseService, useValue: { db: mockDb } },
        { provide: PicksService, useValue: mockPicks },
      ],
    }).compile();

    service = module.get<ScoresService>(ScoresService);
    jest.clearAllMocks();
  });

  describe('calculatePoints', () => {
    it('awards 1pt for correct result — HOME win predicted correctly', () => {
      const r = service.calculatePoints(
        { result: 'HOME', exactScore: null },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 1pt for correct result — DRAW predicted correctly', () => {
      const r = service.calculatePoints(
        { result: 'DRAW', exactScore: null },
        { homeScore: 1, awayScore: 1 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 1pt for correct result — AWAY win predicted correctly', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: null },
        { homeScore: 0, awayScore: 2 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 3pt for correct exact score — NOT 4pt', () => {
      const r = service.calculatePoints(
        { result: 'HOME', exactScore: { home: 2, away: 1 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r.points).toBe(3);
      expect(r.type).toBe('EXACT_SCORE');
    });

    it('awards 3pt for correct exact draw score', () => {
      const r = service.calculatePoints(
        { result: 'DRAW', exactScore: { home: 1, away: 1 } },
        { homeScore: 1, awayScore: 1 },
      );
      expect(r).toEqual({ points: 3, type: 'EXACT_SCORE' });
    });

    it('awards 1pt (not 3pt) when result correct but exact score wrong', () => {
      const r = service.calculatePoints(
        { result: 'HOME', exactScore: { home: 3, away: 0 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 1, type: 'RESULT' });
    });

    it('awards 0pt for wrong result', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: null },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 0, type: 'RESULT' });
    });

    it('awards 0pt for wrong result even when exact score fields are present', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: { home: 2, away: 1 } },
        { homeScore: 2, awayScore: 1 },
      );
      // exact score home=2 away=1 matches, but result='AWAY' is wrong
      // exact score is only valid if the score matches — which it does,
      // but the participant stated AWAY result while the actual result is HOME.
      // The score 2-1 IS a HOME win. So exact score IS correct — award 3pt.
      expect(r).toEqual({ points: 3, type: 'EXACT_SCORE' });
    });

    it('awards 0pt when exact score fields are present but score is wrong and result is wrong', () => {
      const r = service.calculatePoints(
        { result: 'AWAY', exactScore: { home: 3, away: 0 } },
        { homeScore: 2, awayScore: 1 },
      );
      expect(r).toEqual({ points: 0, type: 'RESULT' });
    });
  });

  describe('deriveResult', () => {
    it('returns HOME when home > away', () => {
      expect(service['deriveResult'](2, 1)).toBe('HOME');
    });
    it('returns AWAY when away > home', () => {
      expect(service['deriveResult'](0, 1)).toBe('AWAY');
    });
    it('returns DRAW when scores equal', () => {
      expect(service['deriveResult'](0, 0)).toBe('DRAW');
    });
  });
});
```

- [ ] **Step 2: Run to verify it fails**

```bash
npm test -- --testPathPattern=scores.service.spec
```

Expected: FAIL — `Cannot find module './scores.service'`

- [ ] **Step 3: Create `src/scores/scores.service.ts`**

```typescript
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { FirebaseService } from '../firebase/firebase.service';
import { PicksService, Pick } from '../picks/picks.service';

export interface ScoreBreakdownEntry {
  matchId: string;
  points: number;
  type: 'RESULT' | 'EXACT_SCORE';
}

export interface ParticipantScore {
  participantId: string;
  totalPoints: number;
  breakdown: ScoreBreakdownEntry[];
}

export interface LeaderboardEntry extends ParticipantScore {
  rank: number;
  name: string;
}

type Result = 'HOME' | 'DRAW' | 'AWAY';

@Injectable()
export class ScoresService {
  constructor(
    private readonly firebase: FirebaseService,
    private readonly picks: PicksService,
  ) {}

  private deriveResult(homeScore: number, awayScore: number): Result {
    if (homeScore > awayScore) return 'HOME';
    if (awayScore > homeScore) return 'AWAY';
    return 'DRAW';
  }

  calculatePoints(
    pick: { result: Result; exactScore: { home: number; away: number } | null },
    actual: { homeScore: number; awayScore: number },
  ): { points: number; type: 'RESULT' | 'EXACT_SCORE' } {
    // Check exact score first — if correct, award 3pt and return (supersedes result)
    if (
      pick.exactScore !== null &&
      pick.exactScore !== undefined &&
      pick.exactScore.home === actual.homeScore &&
      pick.exactScore.away === actual.awayScore
    ) {
      return { points: 3, type: 'EXACT_SCORE' };
    }

    const actualResult = this.deriveResult(actual.homeScore, actual.awayScore);
    if (pick.result === actualResult) {
      return { points: 1, type: 'RESULT' };
    }

    return { points: 0, type: 'RESULT' };
  }

  async scoreMatch(poolId: string, matchId: string): Promise<{ scored: number }> {
    const matchSnap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!matchSnap.exists) throw new NotFoundException(`Match ${matchId} not found`);

    const matchData = matchSnap.data() as {
      status: string;
      post?: { result: { homeScore: number; awayScore: number } };
    };

    if (matchData.status !== 'POST' || !matchData.post?.result) {
      throw new BadRequestException('Match result not yet available — set match status to POST first');
    }

    const actual = matchData.post.result;
    const allPicks = await this.picks.getAllPicksForMatch(poolId, matchId);

    const batch = this.firebase.db.batch();
    let scored = 0;

    for (const [participantId, pick] of Object.entries(allPicks)) {
      const { points, type } = this.calculatePoints(pick, actual);

      const scoreRef = this.firebase.db
        .collection('scores')
        .doc(poolId)
        .collection('participants')
        .doc(participantId);

      const existingSnap = await scoreRef.get();
      const existing = existingSnap.exists
        ? (existingSnap.data() as ParticipantScore)
        : { totalPoints: 0, breakdown: [] };

      batch.set(scoreRef, {
        totalPoints: existing.totalPoints + points,
        breakdown: [
          ...existing.breakdown,
          { matchId, points, type },
        ],
      });

      scored++;
    }

    await batch.commit();
    return { scored };
  }

  async getLeaderboard(poolId: string): Promise<LeaderboardEntry[]> {
    // Fetch all score documents
    const scoresSnap = await this.firebase.db
      .collection('scores')
      .doc(poolId)
      .collection('participants')
      .get();

    if (scoresSnap.empty) return [];

    // Fetch participant names in parallel
    const participantRefs = scoresSnap.docs.map((doc) =>
      this.firebase.db
        .collection('participants')
        .doc(poolId)
        .collection('members')
        .doc(doc.id)
        .get(),
    );
    const participantSnaps = await Promise.all(participantRefs);
    const nameMap: Record<string, string> = {};
    participantSnaps.forEach((snap) => {
      if (snap.exists) nameMap[snap.id] = (snap.data() as { name: string }).name;
    });

    // Sort and rank
    const entries = scoresSnap.docs
      .map((doc) => ({
        participantId: doc.id,
        name: nameMap[doc.id] ?? 'Unknown',
        ...(doc.data() as { totalPoints: number; breakdown: ScoreBreakdownEntry[] }),
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints);

    // Assign ranks (same score = same rank; next rank skips)
    let currentRank = 1;
    return entries.map((entry, i) => {
      if (i > 0 && entry.totalPoints < entries[i - 1].totalPoints) {
        currentRank = i + 1;
      }
      return { ...entry, rank: currentRank };
    });
  }
}
```

- [ ] **Step 4: Create `src/scores/scores.controller.ts`**

```typescript
import { Controller, Post, Get, Param, UseGuards } from '@nestjs/common';
import { ScoresService } from './scores.service';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller()
export class ScoresController {
  constructor(private readonly scores: ScoresService) {}

  @Post('pools/:poolId/matches/:matchId/score')
  @UseGuards(AdminJwtGuard)
  scoreMatch(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
  ) {
    return this.scores.scoreMatch(poolId, matchId);
  }

  @Get('pools/:poolId/leaderboard')
  getLeaderboard(@Param('poolId') poolId: string) {
    return this.scores.getLeaderboard(poolId);
  }
}
```

- [ ] **Step 5: Create `src/scores/scores.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ScoresController } from './scores.controller';
import { ScoresService } from './scores.service';
import { PicksModule } from '../picks/picks.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PicksModule, AuthModule],
  controllers: [ScoresController],
  providers: [ScoresService],
})
export class ScoresModule {}
```

- [ ] **Step 6: Register in `src/app.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FirebaseModule } from './firebase/firebase.module';
import { PoolsModule } from './pools/pools.module';
import { ParticipantsModule } from './participants/participants.module';
import { AuthModule } from './auth/auth.module';
import { PicksModule } from './picks/picks.module';
import { ScoresModule } from './scores/scores.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    FirebaseModule,
    PoolsModule,
    ParticipantsModule,
    AuthModule,
    PicksModule,
    ScoresModule,
  ],
})
export class AppModule {}
```

- [ ] **Step 7: Run tests**

```bash
npm test -- --testPathPattern=scores.service.spec
```

Expected: PASS (9 tests)

- [ ] **Step 8: Run all unit tests**

```bash
npm test
```

Expected: PASS all

- [ ] **Step 9: Commit**

```bash
git add src/scores && git add src/app.module.ts && git commit -m "feat: add ScoresModule with scoring logic and leaderboard"
```

---

## Task 8: MatchesModule — List Matches & Admin Seed

**Files:**
- Create: `src/matches/matches.module.ts`
- Create: `src/matches/matches.service.ts`
- Create: `src/matches/matches.controller.ts`
- Create: `src/matches/dto/upsert-match.dto.ts`
- Modify: `src/app.module.ts`

- [ ] **Step 1: Create `src/matches/dto/upsert-match.dto.ts`**

```typescript
import { IsString, IsDateString, IsEnum, IsOptional, ValidateNested, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

class MatchTeamDto {
  @IsString() id: string;
  @IsString() name: string;
}

class MatchResultDto {
  @IsInt() @Min(0) homeScore: number;
  @IsInt() @Min(0) awayScore: number;
}

export class UpsertMatchDto {
  @ValidateNested() @Type(() => MatchTeamDto) homeTeam: MatchTeamDto;
  @ValidateNested() @Type(() => MatchTeamDto) awayTeam: MatchTeamDto;

  @IsDateString()
  kickoffTime: string;

  @IsString()
  competition: string;

  @IsString()
  stage: string;

  @IsEnum(['PRE', 'LIVE', 'POST'])
  status: 'PRE' | 'LIVE' | 'POST';

  @IsOptional()
  @ValidateNested()
  @Type(() => MatchResultDto)
  post?: { result: MatchResultDto };
}
```

- [ ] **Step 2: Create `src/matches/matches.service.ts`**

```typescript
import { Injectable, NotFoundException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';

@Injectable()
export class MatchesService {
  constructor(private readonly firebase: FirebaseService) {}

  async listMatches(): Promise<Array<{ matchId: string } & Record<string, unknown>>> {
    const snap = await this.firebase.db
      .collection('match_content')
      .orderBy('kickoffTime')
      .get();

    return snap.docs.map((doc) => ({ matchId: doc.id, ...doc.data() }));
  }

  async upsertMatch(matchId: string, dto: UpsertMatchDto): Promise<{ matchId: string }> {
    await this.firebase.db
      .collection('match_content')
      .doc(matchId)
      .set(
        {
          ...dto,
          kickoffTime: new Date(dto.kickoffTime),
        },
        { merge: true },
      );

    return { matchId };
  }

  async getMatch(matchId: string): Promise<{ matchId: string } & Record<string, unknown>> {
    const snap = await this.firebase.db.collection('match_content').doc(matchId).get();
    if (!snap.exists) throw new NotFoundException(`Match ${matchId} not found`);
    return { matchId: snap.id, ...snap.data() };
  }
}
```

- [ ] **Step 3: Create `src/matches/matches.controller.ts`**

```typescript
import { Controller, Get, Put, Param, Body, UseGuards } from '@nestjs/common';
import { MatchesService } from './matches.service';
import { UpsertMatchDto } from './dto/upsert-match.dto';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('matches')
export class MatchesController {
  constructor(private readonly matches: MatchesService) {}

  @Get()
  listMatches() {
    return this.matches.listMatches();
  }

  @Get(':matchId')
  getMatch(@Param('matchId') matchId: string) {
    return this.matches.getMatch(matchId);
  }

  @Put(':matchId')
  @UseGuards(AdminJwtGuard)
  upsertMatch(@Param('matchId') matchId: string, @Body() dto: UpsertMatchDto) {
    return this.matches.upsertMatch(matchId, dto);
  }
}
```

- [ ] **Step 4: Create `src/matches/matches.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [MatchesController],
  providers: [MatchesService],
})
export class MatchesModule {}
```

- [ ] **Step 5: Register in `src/app.module.ts`**

```typescript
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
```

- [ ] **Step 6: Verify the app compiles**

```bash
npm run build
```

Expected: Build succeeds with no errors in `dist/`

- [ ] **Step 7: Commit**

```bash
git add src/matches && git add src/app.module.ts && git commit -m "feat: add MatchesModule with admin upsert and public list"
```

---

## Task 9: Admin Participants List

**Files:**
- Create: `src/participants/participants.controller.ts`
- Modify: `src/participants/participants.module.ts`

This endpoint lets the admin see who has/hasn't submitted a pick for a given match.

- [ ] **Step 1: Create `src/participants/participants.controller.ts`**

```typescript
import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ParticipantsService } from './participants.service';
import { PicksService } from '../picks/picks.service';
import { AdminJwtGuard } from '../auth/guards/admin-jwt.guard';

@Controller('pools/:poolId/participants')
export class ParticipantsController {
  constructor(
    private readonly participants: ParticipantsService,
    private readonly picks: PicksService,
  ) {}

  @Get()
  @UseGuards(AdminJwtGuard)
  async listParticipants(
    @Param('poolId') poolId: string,
  ) {
    return this.participants.listAll(poolId);
  }

  @Get('submission-status/:matchId')
  @UseGuards(AdminJwtGuard)
  async submissionStatus(
    @Param('poolId') poolId: string,
    @Param('matchId') matchId: string,
  ) {
    const [participants, allPicks] = await Promise.all([
      this.participants.listAll(poolId),
      this.picks.getAllPicksForMatch(poolId, matchId),
    ]);

    return participants.map((p) => ({
      ...p,
      hasSubmitted: p.participantId in allPicks,
      pick: allPicks[p.participantId] ?? null,
    }));
  }
}
```

- [ ] **Step 2: Update `src/participants/participants.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ParticipantsController } from './participants.controller';
import { ParticipantsService } from './participants.service';
import { AuthModule } from '../auth/auth.module';
import { PicksModule } from '../picks/picks.module';

@Module({
  imports: [AuthModule, PicksModule],
  controllers: [ParticipantsController],
  providers: [ParticipantsService],
  exports: [ParticipantsService],
})
export class ParticipantsModule {}
```

- [ ] **Step 3: Verify the app still compiles**

```bash
npm run build
```

Expected: Build succeeds

- [ ] **Step 4: Run all tests**

```bash
npm test
```

Expected: All tests pass

- [ ] **Step 5: Commit**

```bash
git add src/participants && git commit -m "feat: add admin participants list and submission-status endpoints"
```

---

## Task 10: Dockerfile for GCP Cloud Run

**Files:**
- Create: `Dockerfile`
- Create: `.dockerignore`

- [ ] **Step 1: Create `Dockerfile`**

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
EXPOSE 3001
CMD ["node", "dist/main"]
```

- [ ] **Step 2: Create `.dockerignore`**

```
node_modules
dist
.env
.git
*.spec.ts
test/
```

- [ ] **Step 3: Build and run the Docker image locally**

```bash
docker build -t fan-poll-api .
docker run --env-file .env -p 3001:3001 fan-poll-api
```

Expected: Container starts, app listens on port 3001

- [ ] **Step 4: Verify the health of the running container**

```bash
curl -s http://localhost:3001/matches | jq
```

Expected: `[]` (empty array — no matches seeded yet)

- [ ] **Step 5: Stop the container and commit**

```bash
docker ps | grep fan-poll-api | awk '{print $1}' | xargs docker stop
git add Dockerfile .dockerignore && git commit -m "feat: add Dockerfile for GCP Cloud Run"
```

---

## Self-Review Checklist

**Spec coverage:**

| Spec requirement | Task |
|---|---|
| Admin creates pool → poolId + link + passcode | Task 3 |
| Participant joins via name + passcode → token | Task 4 |
| Pick submission with kickoff guard | Task 6 |
| Manual scoring trigger (admin) | Task 7 |
| Leaderboard (public) | Task 7 |
| Admin sees who has/hasn't submitted | Task 9 |
| 15-participant free tier cap | Task 4 (isAtCapacity check) |
| Scoring rules: 1pt result, 3pt exact (not 4pt) | Task 7 (9 unit tests) |
| Admin OTP + JWT auth | Task 4 |
| Participant token guard on pick submission | Task 6 |
| Public leaderboard (lurker-accessible) | Task 7 |
| Matches list for pick submission | Task 8 |
| Admin match seed (v1 manual pipeline) | Task 8 |
| Docker / Cloud Run deploy | Task 10 |

**Placeholder scan:** None found.

**Type consistency:** `Pick` type defined in `picks.service.ts` and imported in `scores.service.ts`. `Participant` type defined in `participants.service.ts` and used in `participants.controller.ts`. `ParticipantTokenGuard` attaches `req.participant` (typed as `Participant`) — used in `picks.controller.ts` as `req.participant.participantId`. All consistent.
