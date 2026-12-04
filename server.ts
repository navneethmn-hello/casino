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
import type { LobbySnapshot } from './src/shared/types.ts';
import {
  validateAuthFields,
  validateCreateTableFields,
} from './src/shared/validation.ts';

interface AuthedRequest extends Request {
  session?: SessionPayload;
  player?: StoredPlayer;
}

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
    const check = validateAuthFields({
      mode: 'register',
      username: req.body?.username,
      password: req.body?.password,
    });

    if (!check.valid) {
      const first = check.issues[0];
      res.status(400).json({
        error: first.roast,
        field: first.field,
        hint: first.hint,
      });
      return;
    }

    if (store.findPlayerByUsername(check.cleanUsername)) {
      res.status(409).json({
        error: 'That seat name’s already spoken for. Try a fresh username.',
        field: 'username',
        hint: 'Pick another username that isn’t taken.',
      });
      return;
    }

    const passwordHash = hashPassword(check.rawPassword);
    const player = store.createPlayer(check.cleanUsername, passwordHash);
    const token = signSessionToken(player.id, player.username);
    setSessionCookie(req, res, token);

    res.status(201).json({
      token,
      player: store.toPublicProfile(player),
      activeRound: null,
    });
  });

  app.post('/api/auth/login', requireSameOrigin, (req, res) => {
    const check = validateAuthFields({
      mode: 'login',
      username: req.body?.username,
      password: req.body?.password,
    });

    if (!check.valid) {
      const first = check.issues[0];
      res.status(400).json({
        error: first.roast,
        field: first.field,
        hint: first.hint,
      });
      return;
    }

    const player = store.findPlayerByUsername(check.cleanUsername);
    if (!player || !verifyPassword(check.rawPassword, player.passwordHash)) {
      res.status(401).json({
        error:
          'House ledger didn’t recognize that badge or password. Double-check both and try again.',
      });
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

  app.post(
    '/api/tables',
    requireSameOrigin,
    requireAuth,
    async (req: AuthedRequest, res) => {
      const player = req.player!;
      const actionId =
        typeof req.body?.clientActionId === 'string'
          ? req.body.clientActionId
          : undefined;

      const check = validateCreateTableFields({
        name: req.body?.name,
        gameType: req.body?.gameType,
        capacityRaw: req.body?.capacity,
        minStake: req.body?.minStake,
      });

      if (!check.valid) {
        const first = check.issues[0];
        res.status(400).json({
          error: first.roast,
          field: first.field,
          hint: first.hint,
        });
        return;
      }

      const payload = await store.withPlayerLock(player.id, () => {
        const cached = store.getIdempotentResponse<{ table: unknown }>(
          player.id,
          actionId
        );
        if (cached) {
          return { status: 200, body: cached };
        }

        const table = store.createTable({
          name: check.clean.name,
          gameType: check.clean.gameType,
          capacity: check.clean.capacity,
          minStake: check.clean.minStake,
          createdByUsername: player.username,
        });
        const body = { table };
        store.setIdempotentResponse(player.id, actionId, body);
        return { status: 201, body };
      });

      res.status(payload.status).json(payload.body);
    }
  );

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
