import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  clearSessionCookie,
  extractSessionFromRequest,
  hashPassword,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  verifySameOriginMutation,
  type SessionPayload,
} from './server/auth.ts';
import {
  hitBlackjackRound,
  playDiceDuelRound,
  playRouletteRound,
  resolveHiLoRound,
  standBlackjackRound,
  startBlackjackRound,
  startHiLoRound,
} from './server/games.ts';
import { store, toPublicRoundView, type StoredPlayer } from './server/store.ts';
import type { GameType, LobbySnapshot } from './src/shared/types.ts';

interface AuthedRequest extends Request {
  session?: SessionPayload;
  player?: StoredPlayer;
}

const VALID_GAMES = new Set<GameType>(['blackjack', 'roulette', 'dice_duel', 'hi_lo']);
const VALID_MIN_STAKES = new Set([10, 25, 50]);

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const session = extractSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const player = store.getPlayerById(session.pid);
  if (!player) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.session = session;
  req.player = player;
  next();
}

function requireSameOrigin(req: Request, res: Response, next: NextFunction): void {
  if (!verifySameOriginMutation(req)) {
    res.status(403).json({ error: 'Origin check failed.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Periodically sweep seats whose 90-second heartbeat expired
  setInterval(() => {
    store.sweepExpiredSeats();
  }, 15_000).unref();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, serverTime: Date.now() });
  });

  app.get('/api/lobby', (req: AuthedRequest, res) => {
    const session = extractSessionFromRequest(req);
    const player = session ? store.getPlayerById(session.pid) : null;
    const tableId = typeof req.query.tableId === 'string' ? req.query.tableId : undefined;
    if (player && tableId) {
      store.heartbeat(player.id, tableId);
    }

    const activeRaw = player ? store.getActiveRoundForPlayer(player.id) : null;
    const snapshot: LobbySnapshot = {
      tables: store.getTables(),
      standings: store.getStandings(),
      player: player ? store.toPublicProfile(player) : null,
      activeRound: activeRaw ? toPublicRoundView(activeRaw) : null,
      serverTime: Date.now(),
    };
    res.json(snapshot);
  });

  app.get('/api/auth/me', (req: AuthedRequest, res) => {
    const session = extractSessionFromRequest(req);
    const player = session ? store.getPlayerById(session.pid) : null;
    if (!player) {
      res.json({ player: null, activeRound: null });
      return;
    }
    const activeRaw = store.getActiveRoundForPlayer(player.id);
    res.json({
      player: store.toPublicProfile(player),
      activeRound: activeRaw ? toPublicRoundView(activeRaw) : null,
    });
  });

  app.post('/api/auth/register', requireSameOrigin, (req, res) => {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!/^[a-zA-Z0-9_-]{2,24}$/.test(rawUsername)) {
      res.status(400).json({
        error: 'Username must be 2–24 characters using letters, numbers, _ or -.',
      });
      return;
    }
    if (rawPassword.length < 6 || rawPassword.length > 128) {
      res.status(400).json({ error: 'Password must be 6–128 characters.' });
      return;
    }

    if (store.findPlayerByUsername(rawUsername)) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }

    const passwordHash = hashPassword(rawPassword);
    const player = store.createPlayer(rawUsername, passwordHash);
    const token = signSessionToken(player.id, player.username);
    setSessionCookie(req, res, token);

    res.status(201).json({
      token,
      player: store.toPublicProfile(player),
      activeRound: null,
    });
  });

  app.post('/api/auth/login', requireSameOrigin, (req, res) => {
    const rawUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawUsername || !rawPassword) {
      res.status(400).json({ error: 'Enter both username and password.' });
      return;
    }

    const player = store.findPlayerByUsername(rawUsername);
    if (!player || !verifyPassword(rawPassword, player.passwordHash)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }

    const token = signSessionToken(player.id, player.username);
    setSessionCookie(req, res, token);
    const activeRaw = store.getActiveRoundForPlayer(player.id);

    res.json({
      token,
      player: store.toPublicProfile(player),
      activeRound: activeRaw ? toPublicRoundView(activeRaw) : null,
    });
  });

  app.post('/api/auth/logout', requireSameOrigin, (req: AuthedRequest, res) => {
    const session = extractSessionFromRequest(req);
    if (session) {
      store.leaveAllTables(session.pid);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/tables', requireSameOrigin, requireAuth, (req: AuthedRequest, res) => {
    const player = req.player!;
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const gameType = req.body?.gameType as GameType;
    const capacity = Number(req.body?.capacity);
    const minStake = Number(req.body?.minStake);

    if (rawName.length < 2 || rawName.length > 48) {
      res.status(400).json({ error: 'Table name must be 2–48 characters.' });
      return;
    }
    if (!VALID_GAMES.has(gameType)) {
      res.status(400).json({ error: 'Choose a valid game.' });
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 2 || capacity > 8) {
      res.status(400).json({ error: 'Capacity must be between 2 and 8 seats.' });
      return;
    }
    if (!VALID_MIN_STAKES.has(minStake)) {
      res.status(400).json({ error: 'Minimum stake must be 10, 25, or 50 chips.' });
      return;
    }

    const table = store.createTable({
      name: rawName,
      gameType,
      capacity,
      minStake: minStake as 10 | 25 | 50,
      createdByUsername: player.username,
    });

    res.status(201).json({ table });
  });

  app.post(
    '/api/tables/:tableId/join',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const tableId = String(req.params.tableId || '');
      const result = await store.withPlayerLock(player.id, () =>
        store.joinTable(tableId, player)
      );
      if (!result.ok) {
        res.status(result.status).json({ error: result.error });
        return;
      }
      res.json({ table: result.table });
    }
  );

  app.post(
    '/api/tables/:tableId/leave',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const tableId = String(req.params.tableId || '');
      await store.withPlayerLock(player.id, () => {
        store.leaveTable(tableId, player.id);
      });
      res.json({ ok: true });
    }
  );

  app.post('/api/heartbeat', requireSameOrigin, requireAuth, (req: AuthedRequest, res) => {
    const player = req.player!;
    const tableId = typeof req.body?.tableId === 'string' ? req.body.tableId : undefined;
    store.heartbeat(player.id, tableId);
    res.json({ ok: true, serverTime: Date.now() });
  });

  // Authoritative idempotent game endpoints
  app.post(
    '/api/games/blackjack/deal',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = startBlackjackRound(
          player,
          String(req.body?.tableId || ''),
          Number(req.body?.stake)
        );
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  app.post(
    '/api/games/blackjack/hit',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = hitBlackjackRound(player, String(req.body?.roundId || ''));
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  app.post(
    '/api/games/blackjack/stand',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = standBlackjackRound(player, String(req.body?.roundId || ''));
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  app.post(
    '/api/games/roulette/spin',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = playRouletteRound(
          player,
          String(req.body?.tableId || ''),
          Number(req.body?.stake),
          req.body?.choice
        );
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  app.post(
    '/api/games/dice-duel/roll',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = playDiceDuelRound(
          player,
          String(req.body?.tableId || ''),
          Number(req.body?.stake),
          req.body?.choice
        );
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  app.post(
    '/api/games/hi-lo/start',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = startHiLoRound(
          player,
          String(req.body?.tableId || ''),
          Number(req.body?.stake)
        );
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  app.post(
    '/api/games/hi-lo/guess',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string' ? req.body.clientActionId : undefined;

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse(player.id, actionId);
        if (cached) return { status: 200, body: cached };

        const result = resolveHiLoRound(
          player,
          String(req.body?.roundId || ''),
          req.body?.choice
        );
        if (!result.ok) {
          return { status: result.status, body: { error: result.error } };
        }
        const body = {
          round: result.round,
          player: store.toPublicProfile(player),
        };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 200, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Afterhours server listening on port ${port}`);
  });
}

startServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
