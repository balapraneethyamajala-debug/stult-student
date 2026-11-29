package com.sunrisehigh.arena;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Manages Art Studio strokes, prompt selection, and live Pictionary guessing rounds.
 */
public class DrawingContestEngine {

    public static final class StrokeRecord {
        public final String colorHex;
        public final int strokeWidth;
        public final String brushMode;
        public final List<double[]> points = new ArrayList<>();

        public StrokeRecord(String colorHex, int strokeWidth, String brushMode) {
            this.colorHex = colorHex;
            this.strokeWidth = strokeWidth;
            this.brushMode = brushMode;
        }
    }

    private String currentDrawerId;
    private String currentPrompt;
    private final List<StrokeRecord> strokes = new ArrayList<>();
    private final Map<String, Integer> scores = new HashMap<>();

    public DrawingContestEngine(String initialDrawerId, String initialPrompt) {
        this.currentDrawerId = initialDrawerId;
        this.currentPrompt = initialPrompt;
    }

    public void addStroke(StrokeRecord stroke) {
        strokes.add(stroke);
        if (strokes.size() > 500) {
            strokes.remove(0);
        }
    }

    public boolean submitGuess(String playerId, String guess) {
        if (playerId.equals(currentDrawerId) || guess == null) return false;
        if (guess.trim().equalsIgnoreCase(currentPrompt.trim())) {
            scores.put(playerId, scores.getOrDefault(playerId, 0) + 100);
            scores.put(currentDrawerId, scores.getOrDefault(currentDrawerId, 0) + 50);
            return true;
        }
        return false;
    }

    public void rotateRound(String nextDrawerId, String nextPrompt) {
        this.currentDrawerId = nextDrawerId;
        this.currentPrompt = nextPrompt;
        this.strokes.clear();
    }

    public Map<String, Integer> getScores() {
        return scores;
    }
}
