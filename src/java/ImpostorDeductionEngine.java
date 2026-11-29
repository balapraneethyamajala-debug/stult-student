package com.sunrisehigh.arena;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;

/**
 * Social deduction game engine for Find the Impostor across Sunrise High campus zones.
 */
public class ImpostorDeductionEngine {

    public static final class SuspectState {
        public final String playerId;
        public double x;
        public double y;
        public String zone = "HALLWAY";
        public boolean alive = true;
        public int tasksCompleted = 0;
        public String votedFor = null;

        public SuspectState(String playerId, double x, double y) {
            this.playerId = playerId;
            this.x = x;
            this.y = y;
        }
    }

    private final String impostorId;
    private final Map<String, SuspectState> suspects = new HashMap<>();

    public ImpostorDeductionEngine(List<String> playerIds, Random rng) {
        this.impostorId = playerIds.get(rng.nextInt(playerIds.size()));
        for (int i = 0; i < playerIds.size(); i++) {
            suspects.put(playerIds.get(i), new SuspectState(playerIds.get(i), 140 + i * 90, 180));
        }
    }

    public boolean isImpostor(String playerId) {
        return impostorId.equals(playerId);
    }

    public boolean attemptEliminate(String callerId, String targetId, double maxDistance) {
        if (!isImpostor(callerId) || callerId.equals(targetId)) return false;
        SuspectState imp = suspects.get(callerId);
        SuspectState target = suspects.get(targetId);
        if (imp == null || target == null || !imp.alive || !target.alive) return false;
        double dist = Math.hypot(imp.x - target.x, imp.y - target.y);
        if (dist > maxDistance) return false;
        target.alive = false;
        return true;
    }

    public String tallyMeetingVotes() {
        Map<String, Integer> counts = new HashMap<>();
        for (SuspectState s : suspects.values()) {
            if (s.alive && s.votedFor != null && !"SKIP".equals(s.votedFor)) {
                counts.put(s.votedFor, counts.getOrDefault(s.votedFor, 0) + 1);
            }
        }
        String ejected = null;
        int top = 0;
        boolean tie = false;
        for (Map.Entry<String, Integer> entry : counts.entrySet()) {
            if (entry.getValue() > top) {
                top = entry.getValue();
                ejected = entry.getKey();
                tie = false;
            } else if (entry.getValue() == top) {
                tie = true;
            }
        }
        if (!tie && ejected != null && suspects.containsKey(ejected)) {
            suspects.get(ejected).alive = false;
            return ejected;
        }
        return null;
    }

    public List<SuspectState> getSuspects() {
        return new ArrayList<>(suspects.values());
    }
}
