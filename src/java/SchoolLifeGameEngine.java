package schoollife;

import java.util.*;

/**
 * SchoolLifeGameEngine.java
 * Core game mechanics simulator for School Life: The Shadow Tactician.
 * Calculates combat damage, validates checkers (chukers) moves, 
 * computes exam cheating suspicion risks, and determines grade GPA.
 */
public class SchoolLifeGameEngine {

    public static class CombatResult {
        public final int damageDealt;
        public final boolean isCritical;
        public final String combatLog;

        public CombatResult(int damageDealt, boolean isCritical, String combatLog) {
            this.damageDealt = damageDealt;
            this.isCritical = isCritical;
            this.combatLog = combatLog;
        }
    }

    public static class CheckersMove {
        public final int fromX, fromY;
        public final int toX, toY;
        public final boolean isJumpCapture;

        public CheckersMove(int fromX, int fromY, int toX, int toY, boolean isJumpCapture) {
            this.fromX = fromX;
            this.fromY = fromY;
            this.toX = toX;
            this.toY = toY;
            this.isJumpCapture = isJumpCapture;
        }
    }

    // 1. Combat Damage Formula with Defense Mitigation & Critical Strikes
    public static CombatResult calculateDamage(String move, int basePower, int attackerSp, int targetDefense) {
        Random rand = new Random();
        boolean isCrit = rand.nextDouble() < 0.25; // 25% crit chance
        double spMultiplier = 1.0 + (attackerSp / 200.0);
        
        int rawDamage = (int) Math.round(basePower * spMultiplier);
        if (isCrit) {
            rawDamage = (int) Math.round(rawDamage * 1.5);
        }
        
        int netDamage = Math.max(5, rawDamage - (targetDefense / 2));
        String log = String.format("%s executed! Dealt %d damage %s (Target Defense: %d)",
                move, netDamage, isCrit ? "[CRITICAL HIT!]" : "", targetDefense);
        
        return new CombatResult(netDamage, isCrit, log);
    }

    // 2. Checkers (Chukers) Move & Jump Validator
    public static boolean validateCheckersMove(int[][] board, CheckersMove move, int playerPiece) {
        if (move.toX < 0 || move.toX >= 8 || move.toY < 0 || move.toY >= 8) return false;
        if (board[move.toY][move.toX] != 0) return false; // Destination must be empty
        
        int dx = Math.abs(move.toX - move.fromX);
        int dy = move.toY - move.fromY;
        
        // Simple step move (distance 1 diagonally)
        if (dx == 1 && (playerPiece == 1 ? dy == -1 : dy == 1)) {
            return true;
        }
        
        // Jump capture over rival piece (distance 2 diagonally)
        if (dx == 2 && Math.abs(dy) == 2) {
            int midX = (move.fromX + move.toX) / 2;
            int midY = (move.fromY + move.toY) / 2;
            int midPiece = board[midY][midX];
            return midPiece != 0 && midPiece != playerPiece;
        }
        
        return false;
    }

    // 3. Exam Cheating Risk & Suspicion Algorithm
    public static int calculateSuspicionRisk(String cheatType, boolean invigilatorFacingAway, int currentSuspicion) {
        int basePenalty;
        switch (cheatType.toUpperCase()) {
            case "PEEK_SLEEVE":
                basePenalty = invigilatorFacingAway ? 0 : 35;
                break;
            case "THROW_CHIT":
                basePenalty = invigilatorFacingAway ? 5 : 30;
                break;
            case "STICK_ON_BACK":
                basePenalty = -25; // Decreases suspicion if executed!
                break;
            case "SWALLOW_CHIT":
                basePenalty = -40; // Eradicates evidence!
                break;
            default:
                basePenalty = 10;
        }
        return Math.max(0, Math.min(100, currentSuspicion + basePenalty));
    }

    // 4. Grade GPA Calculator (Grades 1 to 10)
    public static double computeAcademicGPA(int knowledge, int academicScore, int discipline) {
        double weighted = (knowledge * 0.40) + (academicScore * 0.45) + (discipline * 0.15);
        return Math.round((weighted / 25.0) * 100.0) / 100.0; // Scaled to 4.0 GPA scale
    }

    // Main Test Harness
    public static void main(String[] args) {
        System.out.println("=== School Life: The Shadow Tactician Core Java Engine ===");
        
        // Test Combat Simulation
        CombatResult punch = calculateDamage("Shadow Punch", 32, 80, 10);
        System.out.println(punch.combatLog);
        
        CombatResult kick = calculateDamage("Dragon Crescent Kick", 45, 100, 14);
        System.out.println(kick.combatLog);

        // Test Checkers (Chukers) Validation
        int[][] board = new int[8][8];
        board[5][2] = 1; // Player Ren piece
        board[4][3] = 2; // Rival Takeshi piece
        CheckersMove jump = new CheckersMove(2, 5, 4, 3, true);
        System.out.println("Checkers Jump Capture Valid: " + validateCheckersMove(board, jump, 1));

        // Test Exam Suspicion
        int newSuspicion = calculateSuspicionRisk("PEEK_SLEEVE", false, 40);
        System.out.println("Suspicion after facing invigilator: " + newSuspicion + "%");

        // Test GPA
        double gpa = computeAcademicGPA(85, 92, 75);
        System.out.println("Student Ren Grade 10 GPA: " + gpa + " / 4.00");
    }
}
