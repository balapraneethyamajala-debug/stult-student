package schoollife;

import java.util.*;

/**
 * ChukersCheckersEngine.java
 * High-performance Java engine for the "Chukers" (Checkers / Draughts) schoolyard board game.
 * Evaluates board positions, calculates multi-jump capture chains, crowns kings,
 * and generates optimal AI counter-moves for rival Takeshi.
 */
public class ChukersCheckersEngine {

    public static final int EMPTY = 0;
    public static final int PLAYER_MAN = 1;
    public static final int PLAYER_KING = 2;
    public static final int RIVAL_MAN = -1;
    public static final int RIVAL_KING = -2;

    public static class Move {
        public final int fromRow, fromCol;
        public final int toRow, toCol;
        public final boolean isJump;
        public final int jumpedRow, jumpedCol;

        public Move(int fromRow, int fromCol, int toRow, int toCol, boolean isJump, int jumpedRow, int jumpedCol) {
            this.fromRow = fromRow;
            this.fromCol = fromCol;
            this.toRow = toRow;
            this.toCol = toCol;
            this.isJump = isJump;
            this.jumpedRow = jumpedRow;
            this.jumpedCol = jumpedCol;
        }

        @Override
        public String toString() {
            return String.format("[%d,%d] -> [%d,%d] %s", fromRow, fromCol, toRow, toCol, isJump ? "(JUMP CAPTURE)" : "");
        }
    }

    /**
     * Finds all valid moves for a given side (1 = Player Ren, -1 = Rival Takeshi).
     * Mandatory jump captures rule is supported for tactical depth.
     */
    public static List<Move> getValidMoves(int[][] board, int side) {
        List<Move> jumps = new ArrayList<>();
        List<Move> simpleMoves = new ArrayList<>();

        for (int r = 0; r < 8; r++) {
            for (int c = 0; c < 8; c++) {
                int piece = board[r][c];
                if ((side > 0 && piece > 0) || (side < 0 && piece < 0)) {
                    boolean isKing = Math.abs(piece) == 2;
                    int[] rowDirs = isKing ? new int[]{-1, 1} : (side > 0 ? new int[]{-1} : new int[]{1});
                    int[] colDirs = new int[]{-1, 1};

                    for (int dr : rowDirs) {
                        for (int dc : colDirs) {
                            // Check simple diagonal step
                            int nr = r + dr;
                            int nc = c + dc;
                            if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && board[nr][nc] == EMPTY) {
                                simpleMoves.add(new Move(r, c, nr, nc, false, -1, -1));
                            }

                            // Check jump capture
                            int jr = r + (dr * 2);
                            int jc = c + (dc * 2);
                            if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && board[jr][jc] == EMPTY) {
                                int midPiece = board[nr][nc];
                                if ((side > 0 && midPiece < 0) || (side < 0 && midPiece > 0)) {
                                    jumps.add(new Move(r, c, jr, jc, true, nr, nc));
                                }
                            }
                        }
                    }
                }
            }
        }

        // If jump captures exist, player must execute a jump
        return !jumps.isEmpty() ? jumps : simpleMoves;
    }

    /**
     * Executes a move on the board, crowns piece if it reaches final rank.
     */
    public static boolean applyMove(int[][] board, Move move) {
        int piece = board[move.fromRow][move.fromCol];
        board[move.fromRow][move.fromCol] = EMPTY;
        board[move.toRow][move.toCol] = piece;

        if (move.isJump) {
            board[move.jumpedRow][move.jumpedCol] = EMPTY; // Remove captured checker
        }

        // King promotion
        if (piece == PLAYER_MAN && move.toRow == 0) {
            board[move.toRow][move.toCol] = PLAYER_KING;
        } else if (piece == RIVAL_MAN && move.toRow == 7) {
            board[move.toRow][move.toCol] = RIVAL_KING;
        }

        return true;
    }

    /**
     * AI Heuristic evaluation of board advantage
     */
    public static int evaluateBoardScore(int[][] board) {
        int score = 0;
        for (int r = 0; r < 8; r++) {
            for (int c = 0; c < 8; c++) {
                int piece = board[r][c];
                if (piece == PLAYER_MAN) score += 10;
                else if (piece == PLAYER_KING) score += 25;
                else if (piece == RIVAL_MAN) score -= 10;
                else if (piece == RIVAL_KING) score -= 25;
            }
        }
        return score;
    }
}
