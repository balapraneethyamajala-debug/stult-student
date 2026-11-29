package com.sunrisehigh.arena;

import java.util.ArrayList;
import java.util.List;

/**
 * Manages 8-entrant Knockout Fighting Tournament brackets (Quarterfinals -> Semifinals -> Grand Final)
 * for both offline AI challenges and synchronized online multiplayer rooms.
 */
public class TournamentBracketEngine {

    public static final class MatchNode {
        public final String id;
        public final int round;
        public String fighterA;
        public String fighterB;
        public String winner; // "A" or "B"

        public MatchNode(String id, int round, String fighterA, String fighterB) {
            this.id = id;
            this.round = round;
            this.fighterA = fighterA;
            this.fighterB = fighterB;
        }
    }

    private final List<MatchNode> bracket = new ArrayList<>();

    public TournamentBracketEngine(List<String> seededFighters) {
        if (seededFighters.size() < 8) {
            throw new IllegalArgumentException("Tournament bracket requires 8 fighters.");
        }
        bracket.add(new MatchNode("QF1", 1, seededFighters.get(0), seededFighters.get(1)));
        bracket.add(new MatchNode("QF2", 1, seededFighters.get(2), seededFighters.get(3)));
        bracket.add(new MatchNode("QF3", 1, seededFighters.get(4), seededFighters.get(5)));
        bracket.add(new MatchNode("QF4", 1, seededFighters.get(6), seededFighters.get(7)));
        bracket.add(new MatchNode("SF1", 2, null, null));
        bracket.add(new MatchNode("SF2", 2, null, null));
        bracket.add(new MatchNode("FINAL", 3, null, null));
    }

    public void recordWinner(String matchId, String side) {
        MatchNode completed = null;
        for (MatchNode m : bracket) {
            if (m.id.equals(matchId)) {
                m.winner = side;
                completed = m;
                break;
            }
        }
        if (completed == null) return;

        String winnerName = "A".equals(side) ? completed.fighterA : completed.fighterB;
        switch (matchId) {
            case "QF1": find("SF1").fighterA = winnerName; break;
            case "QF2": find("SF1").fighterB = winnerName; break;
            case "QF3": find("SF2").fighterA = winnerName; break;
            case "QF4": find("SF2").fighterB = winnerName; break;
            case "SF1": find("FINAL").fighterA = winnerName; break;
            case "SF2": find("FINAL").fighterB = winnerName; break;
            default: break;
        }
    }

    private MatchNode find(String id) {
        for (MatchNode m : bracket) {
            if (m.id.equals(id)) return m;
        }
        throw new IllegalStateException("Missing match node: " + id);
    }

    public String getChampion() {
        MatchNode f = find("FINAL");
        if (f.winner == null) return null;
        return "A".equals(f.winner) ? f.fighterA : f.fighterB;
    }

    public List<MatchNode> getBracket() {
        return bracket;
    }
}
