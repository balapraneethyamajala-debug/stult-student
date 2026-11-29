import React, { useEffect, useState } from 'react';
import { PartyActivityType, RoomSummary } from '../types/arena';
import { BattleOpponent, PlayerStats, SquadMember } from '../types/game';
import { PLAYABLE_FIGHTERS, getFighterById, loadSavedAvatarCustomization } from '../data/arenaRoster';
import { getCharacterPortrait } from '../assets/gameAssets';
import { sounds } from '../utils/audio';
import { multiplayerClient, OnlineRoomInfo } from '../utils/multiplayerClient';
import { BattleView } from './BattleView';
import { TournamentModal } from './TournamentModal';
import { DrawingGameModal } from './DrawingGameModal';
import { ImpostorGameModal } from './ImpostorGameModal';
import { CharacterCreatorModal } from './CharacterCreatorModal';

interface MultiplayerHubModalProps {
  playerStats: PlayerStats;
  playerSquad: SquadMember[];
  is3DMode: boolean;
  onToggle3DMode: () => void;
  onUpdateStats: (updates: Partial<PlayerStats>) => void;
  onClose: () => void;
}

export const MultiplayerHubModal: React.FC<MultiplayerHubModalProps> = ({
  playerStats,
  playerSquad,
  is3DMode,
  onToggle3DMode,
  onUpdateStats,
  onClose,
}) => {
  const [modeTab, setModeTab] = useState<'OFFLINE' | 'ONLINE'>('OFFLINE');
  const [savedStyle, setSavedStyle] = useState(() => loadSavedAvatarCustomization());
  const [nickname, setNickname] = useState(savedStyle.displayName || playerStats.name || 'Ren');
  const [selectedCharacter, setSelectedCharacter] = useState(savedStyle.starterId || 'ren');
  const [genderFilter, setGenderFilter] = useState<'all' | 'boy' | 'girl'>('all');
  const [showStyleModal, setShowStyleModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<'A' | 'B'>('A');
  const [selectedActivity, setSelectedActivity] = useState<PartyActivityType>('BATTLE');

  // Online Room state
  const [wsConnected, setWsConnected] = useState(false);
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [openRooms, setOpenRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<OnlineRoomInfo | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Active Launched Activity
  const [launchedActivity, setLaunchedActivity] = useState<PartyActivityType | null>(null);

  useEffect(() => {
    const unsub = multiplayerClient.subscribe((msg) => {
      if (msg.type === 'room:update' && msg.room && typeof msg.room === 'object') {
        setActiveRoom(msg.room as OnlineRoomInfo);
        setStatusError(null);
      } else if (msg.type === 'room:error') {
        setStatusError(String(msg.message || 'Room error'));
      } else if (msg.type === 'room:left') {
        setActiveRoom(null);
      } else if (msg.type === 'activity:started') {
        const act = String(msg.activity || 'BATTLE') as PartyActivityType;
        setLaunchedActivity(act);
      }
    });
    return unsub;
  }, []);

  const ensureConnected = async () => {
    try {
      await multiplayerClient.connect();
      setWsConnected(true);
      setStatusError(null);
      return true;
    } catch {
      setWsConnected(false);
      setStatusError('Unable to reach WebSocket server on port 3000. Try refreshing or play Offline.');
      return false;
    }
  };

  const handleRefreshRooms = async () => {
    await ensureConnected();
    const list = await multiplayerClient.fetchRooms();
    setOpenRooms(list);
  };

  const handleCreateRoom = async () => {
    sounds.playSelect();
    if (!(await ensureConnected())) return;
    multiplayerClient.send({
      type: 'room:create',
      nickname,
      characterId: selectedCharacter,
      activity: selectedActivity,
      roomName: `${nickname}'s ${selectedActivity} Room`,
    });
  };

  const handleJoinRoom = async (code: string) => {
    sounds.playSelect();
    if (!code.trim()) return;
    if (!(await ensureConnected())) return;
    multiplayerClient.send({
      type: 'room:join',
      code: code.trim().toUpperCase(),
      nickname,
      characterId: selectedCharacter,
    });
  };

  const handleUpdateOnlineSlot = (charId: string, team: 'A' | 'B') => {
    setSelectedCharacter(charId);
    setSelectedTeam(team);
    if (activeRoom) {
      multiplayerClient.send({
        type: 'room:select_character',
        characterId: charId,
        team,
        nickname,
      });
    }
  };

  const handleStartRoomActivity = (activity: PartyActivityType) => {
    sounds.playBattleEncounter();
    if (modeTab === 'ONLINE' && activeRoom) {
      multiplayerClient.send({ type: 'room:start_activity', activity });
    } else {
      setLaunchedActivity(activity);
    }
  };

  // Render launched activity directly
  if (launchedActivity === 'BATTLE') {
    const isOnline = modeTab === 'ONLINE' && Boolean(activeRoom);
    const opponentFighter = PLAYABLE_FIGHTERS.find((f) => f.id !== selectedCharacter) || PLAYABLE_FIGHTERS[6];
    const opp: BattleOpponent = {
      name: opponentFighter.name,
      hp: opponentFighter.maxHp,
      maxHp: opponentFighter.maxHp,
      attackPower: opponentFighter.attackPower,
      defense: opponentFighter.defense,
      specialMove: opponentFighter.signatureMoves[0],
    };

    return (
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-2 overflow-y-auto">
        <BattleView
          playerStats={playerStats}
          opponents={[opp]}
          playerSquad={playerSquad}
          initialHeroId={selectedCharacter}
          is3DMode={is3DMode}
          onToggle3DMode={onToggle3DMode}
          isOnlineMatch={isOnline}
          onlineRoomPlayers={activeRoom?.players}
          matchTitle={
            isOnline && activeRoom
              ? `🌐 ROOM ${activeRoom.code} · TEAM ${selectedTeam} REAL-TIME CLASH`
              : `⚡ OFFLINE SHADOW ARENA · ${getFighterById(selectedCharacter).name.toUpperCase()} vs ${opponentFighter.name.toUpperCase()}`
          }
          onExitArena={() => setLaunchedActivity(null)}
          onVictory={(upd) => {
            onUpdateStats(upd);
            setLaunchedActivity(null);
          }}
          onDefeat={() => setLaunchedActivity(null)}
        />
      </div>
    );
  }

  if (launchedActivity === 'TOURNAMENT') {
    return (
      <TournamentModal
        playerStats={playerStats}
        playerSquad={playerSquad}
        initialFighterId={selectedCharacter}
        isOnline={modeTab === 'ONLINE' && Boolean(activeRoom)}
        onlinePlayers={activeRoom?.players}
        is3DMode={is3DMode}
        onToggle3DMode={onToggle3DMode}
        onRewardPlayer={(upd) => onUpdateStats(upd)}
        onClose={() => setLaunchedActivity(null)}
      />
    );
  }

  if (launchedActivity === 'DRAWING') {
    return (
      <DrawingGameModal
        isOnline={modeTab === 'ONLINE' && Boolean(activeRoom)}
        playerName={nickname}
        onRewardScore={(rep) =>
          onUpdateStats({ reputation: Math.min(100, playerStats.reputation + rep) })
        }
        onClose={() => setLaunchedActivity(null)}
      />
    );
  }

  if (launchedActivity === 'IMPOSTOR') {
    return (
      <ImpostorGameModal
        isOnline={modeTab === 'ONLINE' && Boolean(activeRoom)}
        onlinePlayers={activeRoom?.players}
        playerName={nickname}
        characterId={selectedCharacter}
        onRewardPlayer={(rep) =>
          onUpdateStats({ reputation: Math.min(100, playerStats.reputation + rep) })
        }
        onClose={() => setLaunchedActivity(null)}
      />
    );
  }

  const myClientId = multiplayerClient.getClientId();
  const isHost = activeRoom?.players.find((p) => p.clientId === myClientId)?.isHost ?? true;

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border-4 border-sky-500 rounded-xl shadow-2xl p-4 flex flex-col gap-4 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-3">
          <div>
            <h2 className="font-pixel text-base text-sky-300">🌐 SUNRISE ARENA & MULTIPLAYER PARTY HUB</h2>
            <p className="text-xs font-mono text-slate-300 mt-1">
              Play Offline vs Smart AI or Join Online Rooms with Friends · Tie Up as Different Characters!
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-pixel text-white cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {/* Offline vs Online Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="flex gap-2">
            <button
              onClick={() => {
                sounds.playSelect();
                setModeTab('OFFLINE');
              }}
              className={`px-3 py-1.5 rounded font-pixel text-xs cursor-pointer border ${
                modeTab === 'OFFLINE'
                  ? 'bg-emerald-600 text-white border-emerald-300 font-bold'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              🎮 OFFLINE SOLO / AI
            </button>
            <button
              onClick={async () => {
                sounds.playSelect();
                setModeTab('ONLINE');
                await handleRefreshRooms();
              }}
              className={`px-3 py-1.5 rounded font-pixel text-xs cursor-pointer border ${
                modeTab === 'ONLINE'
                  ? 'bg-sky-600 text-white border-sky-300 font-bold'
                  : 'bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              🌐 ONLINE MULTIPLAYER (WS)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value.slice(0, 18))}
              placeholder="Your Name"
              className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1 text-xs text-white w-36"
            />
            <button
              onClick={() => handleUpdateOnlineSlot(selectedCharacter, selectedTeam === 'A' ? 'B' : 'A')}
              className={`px-2.5 py-1 rounded text-[10px] font-pixel border cursor-pointer ${
                selectedTeam === 'A'
                  ? 'bg-blue-900 border-blue-400 text-blue-100'
                  : 'bg-red-900 border-red-400 text-red-100'
              }`}
            >
              TEAM {selectedTeam}
            </button>
          </div>
        </div>

        {/* Character Roster Picker with Pokemon-style Boy / Girl Filter & Styling */}
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="text-[10px] font-pixel text-amber-300">
              PICK YOUR CHARACTER (BOY / GIRL) & STYLE:
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'boy', 'girl'] as const).map((g) => (
                <button
                  key={g}
                  onClick={() => {
                    sounds.playSelect();
                    setGenderFilter(g);
                  }}
                  className={`px-2 py-0.5 rounded text-[9px] font-pixel border cursor-pointer ${
                    genderFilter === g
                      ? 'bg-sky-600 text-white border-sky-300 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-700'
                  }`}
                >
                  {g === 'all' ? 'All' : g === 'boy' ? '👦 Boys' : '👧 Girls'}
                </button>
              ))}
              <button
                onClick={() => {
                  sounds.playSelect();
                  setShowStyleModal(true);
                }}
                className="px-2.5 py-0.5 rounded text-[9px] font-pixel bg-amber-600 hover:bg-amber-500 text-slate-950 border border-amber-300 font-bold cursor-pointer"
              >
                🎭 Style & Scan Build
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PLAYABLE_FIGHTERS.filter((f) => genderFilter === 'all' || f.gender === genderFilter).map((f) => (
              <button
                key={f.id}
                onClick={() => handleUpdateOnlineSlot(f.id, selectedTeam)}
                className={`p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition-all ${
                  selectedCharacter === f.id
                    ? 'bg-sky-900/70 border-sky-400 ring-2 ring-sky-400/50'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700'
                }`}
              >
                <img
                  src={getCharacterPortrait(f.id, is3DMode)}
                  alt={f.name}
                  className="w-10 h-10 rounded-full object-cover border border-slate-600 shrink-0"
                />
                <div className="min-w-0">
                  <div className="font-pixel text-[10px] text-white truncate">{f.name}</div>
                  <div className="text-[9px] font-mono text-amber-300 truncate">{f.styleTag}</div>
                  <div className="text-[8px] font-mono text-slate-400">
                    {f.maxHp}HP · {f.attackPower}ATK
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Online Room Management Panel */}
        {modeTab === 'ONLINE' && (
          <div className="bg-slate-950 border border-sky-800 rounded-lg p-3 flex flex-col gap-3">
            {statusError && (
              <div className="bg-red-950 border border-red-500 text-red-200 text-xs font-mono px-3 py-1.5 rounded">
                {statusError}
              </div>
            )}

            {!activeRoom ? (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleCreateRoom}
                    className="px-3 py-2 rounded bg-sky-600 hover:bg-sky-500 text-white font-pixel text-[10px] cursor-pointer"
                  >
                    ➕ CREATE ONLINE ROOM
                  </button>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={roomCodeInput}
                      onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                      placeholder="ROOM CODE"
                      maxLength={6}
                      className="bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white w-28 font-mono uppercase"
                    />
                    <button
                      onClick={() => handleJoinRoom(roomCodeInput)}
                      className="px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-pixel text-[10px] cursor-pointer"
                    >
                      JOIN
                    </button>
                  </div>
                  <button
                    onClick={handleRefreshRooms}
                    className="px-2.5 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-[10px] border border-slate-600 cursor-pointer ml-auto"
                  >
                    🔄 REFRESH ({wsConnected ? 'CONNECTED' : 'OFFLINE'})
                  </button>
                </div>

                {openRooms.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {openRooms.map((r) => (
                      <div
                        key={r.code}
                        className="p-2 rounded bg-slate-900 border border-slate-700 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-pixel text-[10px] text-sky-300">
                            {r.name} [{r.code}]
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {r.activity} · {r.playerCount}/{r.maxPlayers} Players
                          </div>
                        </div>
                        <button
                          onClick={() => handleJoinRoom(r.code)}
                          className="px-2.5 py-1 rounded bg-sky-700 hover:bg-sky-600 text-white font-pixel text-[9px] cursor-pointer"
                        >
                          JOIN
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs font-mono text-slate-400">
                    No active public rooms yet — click &ldquo;Create Online Room&rdquo; and share your 5-character Room Code!
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                  <div>
                    <span className="font-pixel text-xs text-emerald-400">
                      ROOM CODE: {activeRoom.code}
                    </span>
                    <span className="text-xs font-mono text-slate-400 ml-3">
                      ({activeRoom.players.length}/8 Joined)
                    </span>
                  </div>
                  <button
                    onClick={() => multiplayerClient.send({ type: 'room:leave' })}
                    className="px-2.5 py-1 rounded bg-red-900 hover:bg-red-800 text-[10px] font-pixel text-white cursor-pointer"
                  >
                    LEAVE ROOM
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {activeRoom.players.map((p) => (
                    <div
                      key={p.clientId}
                      className="p-2 rounded bg-slate-900 border border-slate-700 flex items-center gap-2"
                    >
                      <img
                        src={getCharacterPortrait(p.characterId, is3DMode)}
                        alt={p.nickname}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-pixel text-white truncate">
                          {p.nickname} {p.isHost ? '👑' : ''}
                        </div>
                        <div className="text-[9px] font-mono text-sky-300">
                          {getFighterById(p.characterId).name} · Team {p.team}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4 Activity Launchers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              id: 'BATTLE' as PartyActivityType,
              title: 'Shadow Arena 1v1',
              desc: 'Real-time Joystick combat with Earth Power, Thunder, Close Combat & Kamehameha',
              icon: '⚡',
              border: 'border-red-500 hover:bg-red-950/60',
            },
            {
              id: 'TOURNAMENT' as PartyActivityType,
              title: 'Fighting Tournament',
              desc: '8-fighter knockout bracket with 2D/3D Pokemon & DBZ moves',
              icon: '🏆',
              border: 'border-amber-500 hover:bg-amber-950/60',
            },
            {
              id: 'DRAWING' as PartyActivityType,
              title: 'Art & Sketch Game',
              desc: 'Draw prompts on multi-brush Canvas & guess live with friends',
              icon: '🎨',
              border: 'border-pink-500 hover:bg-pink-950/60',
            },
            {
              id: 'IMPOSTOR' as PartyActivityType,
              title: 'Find the Impostor',
              desc: 'Roam campus zones, finish tasks, hold meetings & vote suspects',
              icon: '🕵️',
              border: 'border-rose-500 hover:bg-rose-950/60',
            },
          ].map((act) => (
            <button
              key={act.id}
              disabled={modeTab === 'ONLINE' && activeRoom !== null && !isHost}
              onClick={() => {
                setSelectedActivity(act.id);
                handleStartRoomActivity(act.id);
              }}
              className={`p-3 rounded-xl bg-slate-950 border-2 ${act.border} text-left flex flex-col justify-between gap-2 cursor-pointer transition-all active:scale-95`}
            >
              <div>
                <div className="text-2xl mb-1">{act.icon}</div>
                <div className="font-pixel text-xs text-white">{act.title}</div>
                <p className="text-[11px] font-mono text-slate-400 mt-1 leading-snug">{act.desc}</p>
              </div>
              <span className="text-[10px] font-pixel text-sky-300">
                {modeTab === 'ONLINE' && activeRoom && !isHost ? 'WAIT FOR HOST' : '▶ LAUNCH'}
              </span>
            </button>
          ))}
        </div>

        {showStyleModal && (
          <CharacterCreatorModal
            is3DMode={is3DMode}
            onSave={(updatedStyle) => {
              setSavedStyle(updatedStyle);
              setNickname(updatedStyle.displayName);
              handleUpdateOnlineSlot(updatedStyle.starterId, selectedTeam);
              onUpdateStats({ name: updatedStyle.displayName });
            }}
            onClose={() => setShowStyleModal(false)}
          />
        )}
      </div>
    </div>
  );
};
