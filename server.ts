import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type ActivityType = 'BATTLE' | 'TOURNAMENT' | 'DRAWING' | 'IMPOSTOR';

interface PlayerSlot {
  clientId: string;
  nickname: string;
  characterId: string;
  team: 'A' | 'B';
  ready: boolean;
  isHost: boolean;
}

interface DrawStrokePayload {
  id: string;
  color: string;
  size: number;
  brush: string;
  points: { x: number; y: number }[];
}

interface ImpostorRoomState {
  phase: 'ROAMING' | 'MEETING' | 'ENDED';
  impostorId: string;
  players: Record<
    string,
    {
      id: string;
      name: string;
      characterId: string;
      x: number;
      y: number;
      zone: string;
      alive: boolean;
      tasksDone: number;
      votedFor: string | null;
    }
  >;
  chat: { sender: string; text: string; time: number }[];
  winner: 'CREW' | 'IMPOSTOR' | null;
  reason: string | null;
}

interface RoomState {
  code: string;
  name: string;
  activity: ActivityType;
  status: 'LOBBY' | 'IN_PROGRESS';
  players: Map<string, PlayerSlot>;
  sockets: Map<string, WebSocket>;
  fighterStates: Record<string, unknown>;
  tournamentBracket: unknown[];
  drawState: {
    drawerId: string;
    prompt: string;
    strokes: DrawStrokePayload[];
    scores: Record<string, number>;
    round: number;
  };
  impostorState: ImpostorRoomState | null;
  createdAt: number;
}

const DRAW_PROMPTS = [
  'Kamehameha',
  'Thunderbolt',
  'Earth Power',
  'Cricket Bat',
  'Chalkboard',
  'Super Saiyan',
  'Shadow Ninja',
  'School Bus',
  'Boxing Glove',
  'Volcano',
  'Trophy',
  'Lightning',
];

const rooms = new Map<string, RoomState>();

function sanitizeString(input: unknown, fallback: string, maxLen = 28): string {
  if (typeof input !== 'string') return fallback;
  const cleaned = input.replace(/[<>]/g, '').trim().slice(0, maxLen);
  return cleaned || fallback;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function serializePlayers(room: RoomState): PlayerSlot[] {
  return Array.from(room.players.values());
}

function sendJson(ws: WebSocket, payload: Record<string, unknown>) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoom(room: RoomState, payload: Record<string, unknown>, excludeClientId?: string) {
  const msg = JSON.stringify(payload);
  for (const [cid, sock] of room.sockets.entries()) {
    if (excludeClientId && cid === excludeClientId) continue;
    if (sock.readyState === WebSocket.OPEN) {
      sock.send(msg);
    }
  }
}

function broadcastRoomSnapshot(room: RoomState) {
  broadcastRoom(room, {
    type: 'room:update',
    room: {
      code: room.code,
      name: room.name,
      activity: room.activity,
      status: room.status,
      players: serializePlayers(room),
      tournamentBracket: room.tournamentBracket,
    },
  });
}

function removeClientFromRoom(clientId: string, currentRoomCode: string | null) {
  if (!currentRoomCode) return;
  const room = rooms.get(currentRoomCode);
  if (!room) return;

  const leaving = room.players.get(clientId);
  room.players.delete(clientId);
  room.sockets.delete(clientId);
  delete room.fighterStates[clientId];

  if (room.players.size === 0) {
    rooms.delete(currentRoomCode);
    return;
  }

  if (leaving?.isHost) {
    const firstNext = room.players.values().next().value as PlayerSlot | undefined;
    if (firstNext) {
      firstNext.isHost = true;
    }
  }

  broadcastRoomSnapshot(room);
}

function createInitialImpostorState(room: RoomState): ImpostorRoomState {
  const slots = serializePlayers(room);
  const impostorIndex = Math.floor(Math.random() * Math.max(1, slots.length));
  const impostorId = slots[impostorIndex]?.clientId || slots[0]?.clientId || '';

  const players: ImpostorRoomState['players'] = {};
  slots.forEach((s, i) => {
    players[s.clientId] = {
      id: s.clientId,
      name: s.nickname,
      characterId: s.characterId,
      x: 180 + (i % 4) * 110,
      y: 160 + Math.floor(i / 4) * 90,
      zone: 'CLASSROOM',
      alive: true,
      tasksDone: 0,
      votedFor: null,
    };
  });

  return {
    phase: 'ROAMING',
    impostorId,
    players,
    chat: [{ sender: 'SYSTEM', text: 'Campus Impostor Match Started! Complete tasks or find the Impostor.', time: Date.now() }],
    winner: null,
    reason: null,
  };
}

function checkImpostorWin(state: ImpostorRoomState): ImpostorRoomState {
  const all = Object.values(state.players);
  const alive = all.filter((p) => p.alive);
  const impostor = state.players[state.impostorId];
  if (!impostor || !impostor.alive) {
    state.phase = 'ENDED';
    state.winner = 'CREW';
    state.reason = `${impostor?.name || 'The Impostor'} was ejected! Campus Crew wins!`;
    return state;
  }
  const aliveCrew = alive.filter((p) => p.id !== state.impostorId);
  if (aliveCrew.length <= 1) {
    state.phase = 'ENDED';
    state.winner = 'IMPOSTOR';
    state.reason = `${impostor.name} outnumbered the campus crew! Impostor wins!`;
    return state;
  }
  const totalCrew = all.filter((p) => p.id !== state.impostorId);
  const requiredTasks = totalCrew.length * 3;
  const doneTasks = totalCrew.reduce((acc, p) => acc + p.tasksDone, 0);
  if (requiredTasks > 0 && doneTasks >= requiredTasks) {
    state.phase = 'ENDED';
    state.winner = 'CREW';
    state.reason = 'All campus security tasks completed! Crew wins!';
  }
  return state;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, uptime: process.uptime() });
  });

  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map((r) => ({
      code: r.code,
      name: r.name,
      activity: r.activity,
      playerCount: r.players.size,
      maxPlayers: 8,
      status: r.status,
    }));
    res.json({ rooms: list });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const clientId = `plr_${Math.random().toString(36).slice(2, 10)}`;
    let currentRoomCode: string | null = null;

    sendJson(ws, { type: 'connected', clientId });

    ws.on('message', (raw) => {
      if (raw.toString().length > 65536) return;
      let msg: Record<string, unknown>;
      try {
        const parsed = JSON.parse(raw.toString());
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
        msg = parsed as Record<string, unknown>;
      } catch {
        return;
      }

      const msgType = typeof msg.type === 'string' ? msg.type : '';

      if (msgType === 'room:list') {
        const list = Array.from(rooms.values()).map((r) => ({
          code: r.code,
          name: r.name,
          activity: r.activity,
          playerCount: r.players.size,
          maxPlayers: 8,
          status: r.status,
        }));
        sendJson(ws, { type: 'room:list_result', rooms: list });
        return;
      }

      if (msgType === 'room:create') {
        removeClientFromRoom(clientId, currentRoomCode);
        const code = generateRoomCode();
        const nickname = sanitizeString(msg.nickname, 'Student', 20);
        const characterId = sanitizeString(msg.characterId, 'ren', 20);
        const roomName = sanitizeString(msg.roomName, `${nickname}'s Room`, 28);
        const activityRaw = typeof msg.activity === 'string' ? msg.activity : 'BATTLE';
        const activity: ActivityType = (['BATTLE', 'TOURNAMENT', 'DRAWING', 'IMPOSTOR'].includes(activityRaw)
          ? activityRaw
          : 'BATTLE') as ActivityType;

        const room: RoomState = {
          code,
          name: roomName,
          activity,
          status: 'LOBBY',
          players: new Map(),
          sockets: new Map(),
          fighterStates: {},
          tournamentBracket: [],
          drawState: {
            drawerId: clientId,
            prompt: DRAW_PROMPTS[Math.floor(Math.random() * DRAW_PROMPTS.length)],
            strokes: [],
            scores: { [clientId]: 0 },
            round: 1,
          },
          impostorState: null,
          createdAt: Date.now(),
        };

        room.players.set(clientId, {
          clientId,
          nickname,
          characterId,
          team: 'A',
          ready: true,
          isHost: true,
        });
        room.sockets.set(clientId, ws);
        rooms.set(code, room);
        currentRoomCode = code;
        broadcastRoomSnapshot(room);
        return;
      }

      if (msgType === 'room:join') {
        const code = sanitizeString(msg.code, '', 8).toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: `Room "${code}" not found.` });
          return;
        }
        if (room.players.size >= 8) {
          sendJson(ws, { type: 'room:error', message: 'Room is full (max 8 players).' });
          return;
        }
        removeClientFromRoom(clientId, currentRoomCode);

        const nickname = sanitizeString(msg.nickname, 'Challenger', 20);
        const characterId = sanitizeString(msg.characterId, 'kenji', 20);
        const teamA = Array.from(room.players.values()).filter((p) => p.team === 'A').length;
        const teamB = Array.from(room.players.values()).filter((p) => p.team === 'B').length;

        room.players.set(clientId, {
          clientId,
          nickname,
          characterId,
          team: teamB < teamA ? 'B' : 'A',
          ready: true,
          isHost: false,
        });
        room.sockets.set(clientId, ws);
        if (!(clientId in room.drawState.scores)) {
          room.drawState.scores[clientId] = 0;
        }
        currentRoomCode = code;
        broadcastRoomSnapshot(room);
        return;
      }

      if (msgType === 'room:leave') {
        removeClientFromRoom(clientId, currentRoomCode);
        currentRoomCode = null;
        sendJson(ws, { type: 'room:left' });
        return;
      }

      if (!currentRoomCode) return;
      const room = rooms.get(currentRoomCode);
      if (!room) return;

      if (msgType === 'room:select_character') {
        const slot = room.players.get(clientId);
        if (!slot) return;
        slot.characterId = sanitizeString(msg.characterId, slot.characterId, 20);
        if (msg.team === 'A' || msg.team === 'B') {
          slot.team = msg.team;
        }
        if (typeof msg.nickname === 'string') {
          slot.nickname = sanitizeString(msg.nickname, slot.nickname, 20);
        }
        broadcastRoomSnapshot(room);
        return;
      }

      if (msgType === 'room:set_activity') {
        const slot = room.players.get(clientId);
        if (!slot?.isHost) return;
        const activityRaw = typeof msg.activity === 'string' ? msg.activity : 'BATTLE';
        if (['BATTLE', 'TOURNAMENT', 'DRAWING', 'IMPOSTOR'].includes(activityRaw)) {
          room.activity = activityRaw as ActivityType;
          broadcastRoomSnapshot(room);
        }
        return;
      }

      if (msgType === 'room:start_activity') {
        const slot = room.players.get(clientId);
        if (!slot?.isHost) return;
        const activityRaw = typeof msg.activity === 'string' ? msg.activity : room.activity;
        if (['BATTLE', 'TOURNAMENT', 'DRAWING', 'IMPOSTOR'].includes(activityRaw)) {
          room.activity = activityRaw as ActivityType;
        }
        room.status = 'IN_PROGRESS';

        if (room.activity === 'IMPOSTOR') {
          const impState = createInitialImpostorState(room);
          room.impostorState = impState;
          broadcastRoom(room, { type: 'activity:started', activity: 'IMPOSTOR' });
          // Send private role per socket + public state
          for (const [cid, sock] of room.sockets.entries()) {
            sendJson(sock, {
              type: 'impostor:role',
              role: cid === impState.impostorId ? 'IMPOSTOR' : 'CREW',
            });
          }
          broadcastRoom(room, {
            type: 'impostor:state',
            state: {
              phase: impState.phase,
              players: impState.players,
              chat: impState.chat,
              winner: impState.winner,
              reason: impState.reason,
            },
          });
        } else if (room.activity === 'DRAWING') {
          const ids = Array.from(room.players.keys());
          const drawerId = ids[0] || clientId;
          room.drawState = {
            drawerId,
            prompt: DRAW_PROMPTS[Math.floor(Math.random() * DRAW_PROMPTS.length)],
            strokes: [],
            scores: Object.fromEntries(ids.map((id) => [id, room.drawState.scores[id] || 0])),
            round: 1,
          };
          broadcastRoom(room, { type: 'activity:started', activity: 'DRAWING' });
          for (const [cid, sock] of room.sockets.entries()) {
            sendJson(sock, {
              type: 'draw:state',
              drawerId: room.drawState.drawerId,
              prompt: cid === room.drawState.drawerId ? room.drawState.prompt : null,
              promptLength: room.drawState.prompt.length,
              strokes: room.drawState.strokes,
              scores: room.drawState.scores,
              round: room.drawState.round,
            });
          }
        } else {
          broadcastRoom(room, {
            type: 'activity:started',
            activity: room.activity,
            players: serializePlayers(room),
          });
        }
        broadcastRoomSnapshot(room);
        return;
      }

      // Real-Time Battle State Sync
      if (msgType === 'battle:sync') {
        if (!msg.fighter || typeof msg.fighter !== 'object') return;
        room.fighterStates[clientId] = msg.fighter;
        broadcastRoom(
          room,
          {
            type: 'battle:remote_state',
            clientId,
            fighter: msg.fighter,
            vfx: msg.vfx || null,
          },
          clientId
        );
        return;
      }

      if (msgType === 'battle:hit') {
        broadcastRoom(
          room,
          {
            type: 'battle:hit_event',
            attackerId: clientId,
            targetId: msg.targetId,
            damage: Number(msg.damage) || 0,
            moveId: typeof msg.moveId === 'string' ? msg.moveId : 'punch',
            knockback: Number(msg.knockback) || 20,
          },
          clientId
        );
        return;
      }

      // Tournament Sync
      if (msgType === 'tournament:sync_bracket' && Array.isArray(msg.bracket)) {
        room.tournamentBracket = msg.bracket;
        broadcastRoom(room, { type: 'tournament:bracket_update', bracket: room.tournamentBracket }, clientId);
        return;
      }

      // Drawing Contest Sync
      if (msgType === 'draw:stroke' && msg.stroke && typeof msg.stroke === 'object') {
        const stroke = msg.stroke as DrawStrokePayload;
        room.drawState.strokes.push(stroke);
        if (room.drawState.strokes.length > 500) {
          room.drawState.strokes = room.drawState.strokes.slice(-500);
        }
        broadcastRoom(room, { type: 'draw:stroke_added', stroke }, clientId);
        return;
      }

      if (msgType === 'draw:clear') {
        room.drawState.strokes = [];
        broadcastRoom(room, { type: 'draw:cleared' });
        return;
      }

      if (msgType === 'draw:guess') {
        const guess = sanitizeString(msg.guess, '', 40);
        if (!guess) return;
        const player = room.players.get(clientId);
        const playerName = player?.nickname || 'Player';
        const isCorrect = guess.toLowerCase() === room.drawState.prompt.toLowerCase();

        if (isCorrect && clientId !== room.drawState.drawerId) {
          room.drawState.scores[clientId] = (room.drawState.scores[clientId] || 0) + 100;
          room.drawState.scores[room.drawState.drawerId] =
            (room.drawState.scores[room.drawState.drawerId] || 0) + 50;

          broadcastRoom(room, {
            type: 'draw:guess_result',
            clientId,
            playerName,
            guess: `✅ GUESSED IT! (${room.drawState.prompt})`,
            correct: true,
            scores: room.drawState.scores,
          });

          // Advance drawer & round
          const ids = Array.from(room.players.keys());
          const curIdx = ids.indexOf(room.drawState.drawerId);
          const nextDrawer = ids[(curIdx + 1) % Math.max(1, ids.length)] || clientId;
          room.drawState.drawerId = nextDrawer;
          room.drawState.prompt = DRAW_PROMPTS[Math.floor(Math.random() * DRAW_PROMPTS.length)];
          room.drawState.strokes = [];
          room.drawState.round += 1;

          for (const [cid, sock] of room.sockets.entries()) {
            sendJson(sock, {
              type: 'draw:state',
              drawerId: room.drawState.drawerId,
              prompt: cid === room.drawState.drawerId ? room.drawState.prompt : null,
              promptLength: room.drawState.prompt.length,
              strokes: [],
              scores: room.drawState.scores,
              round: room.drawState.round,
            });
          }
        } else {
          broadcastRoom(room, {
            type: 'draw:guess_result',
            clientId,
            playerName,
            guess,
            correct: false,
            scores: room.drawState.scores,
          });
        }
        return;
      }

      // Find the Impostor Sync
      if (msgType === 'impostor:move' && room.impostorState) {
        const p = room.impostorState.players[clientId];
        if (!p || !p.alive || room.impostorState.phase !== 'ROAMING') return;
        p.x = Math.max(40, Math.min(760, Number(msg.x) || p.x));
        p.y = Math.max(40, Math.min(360, Number(msg.y) || p.y));
        p.zone = sanitizeString(msg.zone, p.zone, 20);
        broadcastRoom(
          room,
          {
            type: 'impostor:player_moved',
            clientId,
            x: p.x,
            y: p.y,
            zone: p.zone,
          },
          clientId
        );
        return;
      }

      if (msgType === 'impostor:task' && room.impostorState) {
        const p = room.impostorState.players[clientId];
        if (!p || !p.alive || clientId === room.impostorState.impostorId) return;
        p.tasksDone = Math.min(3, p.tasksDone + 1);
        checkImpostorWin(room.impostorState);
        broadcastRoom(room, {
          type: 'impostor:state',
          state: {
            phase: room.impostorState.phase,
            players: room.impostorState.players,
            chat: room.impostorState.chat,
            winner: room.impostorState.winner,
            reason: room.impostorState.reason,
          },
        });
        return;
      }

      if (msgType === 'impostor:eliminate' && room.impostorState) {
        if (clientId !== room.impostorState.impostorId || room.impostorState.phase !== 'ROAMING') return;
        const targetId = sanitizeString(msg.targetId, '', 32);
        const target = room.impostorState.players[targetId];
        if (!target || !target.alive || targetId === clientId) return;
        target.alive = false;
        room.impostorState.chat.push({
          sender: 'ALERT',
          text: `${target.name} was ambushed in the ${target.zone}!`,
          time: Date.now(),
        });
        checkImpostorWin(room.impostorState);
        broadcastRoom(room, {
          type: 'impostor:state',
          state: {
            phase: room.impostorState.phase,
            players: room.impostorState.players,
            chat: room.impostorState.chat,
            winner: room.impostorState.winner,
            reason: room.impostorState.reason,
          },
        });
        return;
      }

      if (msgType === 'impostor:meeting' && room.impostorState) {
        if (room.impostorState.phase !== 'ROAMING') return;
        room.impostorState.phase = 'MEETING';
        Object.values(room.impostorState.players).forEach((p) => {
          p.votedFor = null;
        });
        const caller = room.impostorState.players[clientId]?.name || 'Someone';
        room.impostorState.chat.push({
          sender: 'BELL',
          text: `🚨 ${caller} called an Emergency Meeting! Discuss and vote.`,
          time: Date.now(),
        });
        broadcastRoom(room, {
          type: 'impostor:state',
          state: {
            phase: room.impostorState.phase,
            players: room.impostorState.players,
            chat: room.impostorState.chat,
            winner: room.impostorState.winner,
            reason: room.impostorState.reason,
          },
        });
        return;
      }

      if (msgType === 'impostor:chat' && room.impostorState) {
        const text = sanitizeString(msg.text, '', 120);
        if (!text) return;
        const sender = room.impostorState.players[clientId]?.name || 'Player';
        room.impostorState.chat.push({ sender, text, time: Date.now() });
        broadcastRoom(room, {
          type: 'impostor:state',
          state: {
            phase: room.impostorState.phase,
            players: room.impostorState.players,
            chat: room.impostorState.chat,
            winner: room.impostorState.winner,
            reason: room.impostorState.reason,
          },
        });
        return;
      }

      if (msgType === 'impostor:vote' && room.impostorState) {
        if (room.impostorState.phase !== 'MEETING') return;
        const voter = room.impostorState.players[clientId];
        if (!voter || !voter.alive) return;
        voter.votedFor = sanitizeString(msg.targetId, 'SKIP', 32);

        const alivePlayers = Object.values(room.impostorState.players).filter((p) => p.alive);
        const allVoted = alivePlayers.every((p) => p.votedFor !== null);
        if (allVoted) {
          const tally: Record<string, number> = {};
          alivePlayers.forEach((p) => {
            if (p.votedFor && p.votedFor !== 'SKIP') {
              tally[p.votedFor] = (tally[p.votedFor] || 0) + 1;
            }
          });
          let topId: string | null = null;
          let topVotes = 0;
          let tie = false;
          for (const [id, count] of Object.entries(tally)) {
            if (count > topVotes) {
              topVotes = count;
              topId = id;
              tie = false;
            } else if (count === topVotes) {
              tie = true;
            }
          }
          if (topId && !tie && room.impostorState.players[topId]) {
            room.impostorState.players[topId].alive = false;
            room.impostorState.chat.push({
              sender: 'VOTE',
              text: `⚖️ ${room.impostorState.players[topId].name} was voted out!`,
              time: Date.now(),
            });
          } else {
            room.impostorState.chat.push({
              sender: 'VOTE',
              text: '⚖️ Vote tied / skipped. Nobody was ejected.',
              time: Date.now(),
            });
          }
          room.impostorState.phase = 'ROAMING';
          checkImpostorWin(room.impostorState);
        }

        broadcastRoom(room, {
          type: 'impostor:state',
          state: {
            phase: room.impostorState.phase,
            players: room.impostorState.players,
            chat: room.impostorState.chat,
            winner: room.impostorState.winner,
            reason: room.impostorState.reason,
          },
        });
      }
    });

    ws.on('close', () => {
      removeClientFromRoom(clientId, currentRoomCode);
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Sunrise High Multiplayer & Vite Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
