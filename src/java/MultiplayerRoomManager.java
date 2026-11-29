package com.sunrisehigh.arena;

import java.util.Collection;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Coordinates online multiplayer rooms, character tie-ups (Team A / Team B),
 * and synchronized activity launches across Battle, Tournament, Drawing, and Impostor modes.
 */
public class MultiplayerRoomManager {

    public enum ActivityType {
        BATTLE, TOURNAMENT, DRAWING, IMPOSTOR
    }

    public static final class PlayerSlot {
        public final String clientId;
        public String nickname;
        public String characterId;
        public String team; // "A" or "B"
        public boolean host;

        public PlayerSlot(String clientId, String nickname, String characterId, String team, boolean host) {
            this.clientId = clientId;
            this.nickname = nickname;
            this.characterId = characterId;
            this.team = team;
            this.host = host;
        }
    }

    public static final class Room {
        public final String code;
        public ActivityType activity;
        public final Map<String, PlayerSlot> players = new ConcurrentHashMap<>();

        public Room(String code, ActivityType activity) {
            this.code = code;
            this.activity = activity;
        }
    }

    private final Map<String, Room> rooms = new ConcurrentHashMap<>();

    public Room createRoom(String code, String hostId, String nickname, String characterId, ActivityType activity) {
        Room room = new Room(code, activity);
        room.players.put(hostId, new PlayerSlot(hostId, nickname, characterId, "A", true));
        rooms.put(code, room);
        return room;
    }

    public boolean joinRoom(String code, String clientId, String nickname, String characterId) {
        Room room = rooms.get(code);
        if (room == null || room.players.size() >= 8) return false;
        long countA = room.players.values().stream().filter(p -> "A".equals(p.team)).count();
        long countB = room.players.values().stream().filter(p -> "B".equals(p.team)).count();
        String team = countB < countA ? "B" : "A";
        room.players.put(clientId, new PlayerSlot(clientId, nickname, characterId, team, false));
        return true;
    }

    public void tieUpCharacter(String code, String clientId, String characterId, String team) {
        Room room = rooms.get(code);
        if (room == null) return;
        PlayerSlot slot = room.players.get(clientId);
        if (slot != null) {
            slot.characterId = characterId;
            slot.team = "B".equals(team) ? "B" : "A";
        }
    }

    public Collection<Room> listRooms() {
        return rooms.values();
    }
}
