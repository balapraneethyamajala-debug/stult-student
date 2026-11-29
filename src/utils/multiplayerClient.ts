import { DrawStroke, OnlinePlayerSlot, PartyActivityType, RoomSummary, TournamentMatch } from '../types/arena';

export interface OnlineRoomInfo {
  code: string;
  name: string;
  activity: PartyActivityType;
  status: 'LOBBY' | 'IN_PROGRESS';
  players: OnlinePlayerSlot[];
  tournamentBracket?: TournamentMatch[];
}

type ServerMessageHandler = (msg: Record<string, unknown>) => void;

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private clientId: string | null = null;
  private listeners = new Set<ServerMessageHandler>();
  private connected = false;

  public connect(): Promise<string> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.clientId) {
      return Promise.resolve(this.clientId);
    }

    return new Promise((resolve, reject) => {
      try {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const url = `${protocol}//${window.location.host}/ws`;
        const socket = new WebSocket(url);
        this.ws = socket;

        const timeout = setTimeout(() => {
          reject(new Error('WebSocket connection timed out.'));
        }, 5000);

        socket.onopen = () => {
          this.connected = true;
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data) as Record<string, unknown>;
            if (data.type === 'connected' && typeof data.clientId === 'string') {
              this.clientId = data.clientId;
              clearTimeout(timeout);
              resolve(data.clientId);
            }
            this.listeners.forEach((fn) => fn(data));
          } catch {
            // ignore malformed JSON
          }
        };

        socket.onerror = () => {
          clearTimeout(timeout);
          this.connected = false;
          reject(new Error('WebSocket server unavailable.'));
        };

        socket.onclose = () => {
          this.connected = false;
          this.ws = null;
        };
      } catch (err) {
        reject(err);
      }
    });
  }

  public isConnected(): boolean {
    return this.connected && this.ws?.readyState === WebSocket.OPEN;
  }

  public getClientId(): string | null {
    return this.clientId;
  }

  public subscribe(fn: ServerMessageHandler): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public send(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public async fetchRooms(): Promise<RoomSummary[]> {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return [];
      const data = (await res.json()) as { rooms?: RoomSummary[] };
      return data.rooms || [];
    } catch {
      return [];
    }
  }

  public sendStroke(stroke: DrawStroke) {
    this.send({ type: 'draw:stroke', stroke });
  }
}

export const multiplayerClient = new MultiplayerClient();
