export type GameResult = 'win' | 'loss' | 'draw';
export type PieceColor = 'white' | 'black';
export type TimeControl = 'bullet' | 'blitz' | 'rapid' | 'classical';
export type MoveClassification =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export type ChessProvider = 'chesscom' | 'lichess' | 'pgn';

export interface ChessGame {
  id: string;
  opponent: string;
  opponentRating: number;
  userRating: number;
  result: GameResult;
  color: PieceColor;
  timeControl: TimeControl;
  timeControlDisplay: string;
  accuracy?: number | null;
  opponentAccuracy?: number | null;
  date: string;
  opening: string;
  eco: string;
  movesCount: number;
  blunders?: number;
  mistakes?: number;
  inaccuracies?: number;
  platform: 'chess.com' | 'lichess' | 'pgn_upload' | 'chesscom' | 'pgn';
  pgn?: string;
  terminationReason?: string;
  isAnalyzed?: boolean;
}

export interface PlayerStats {
  overallAccuracy: number;
  gamesAnalysed: number;
  winRate: number;
  blunderRate: number;
  wins: number;
  losses: number;
  draws: number;
  currentRating: number;
  peakRating: number;
  accuracyDelta: number;
  winRateDelta: number;
  blunderRateDelta: number;
}

export interface PhaseAccuracy {
  opening: number;
  middlegame: number;
  calculation: number;
  endgame: number;
  openingBenchmark?: number;
  middlegameBenchmark?: number;
  calculationBenchmark?: number;
  endgameBenchmark?: number;
}

export interface GoalItem {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  unit: string;
  progressPercentage: number;
  category: 'accuracy' | 'tactics' | 'time' | 'discipline';
  status: 'on_track' | 'needs_attention' | 'completed';
}

export interface StrengthWeakness {
  id: string;
  type: 'strength' | 'weakness';
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  recommendation: string;
}

export interface AccuracyTrendPoint {
  id: string;
  gameIndex: number;
  date: string;
  accuracy: number;
  movingAverage: number;
  opponent: string;
  result: GameResult;
  color: PieceColor;
}

export interface TrainingDrill {
  id: string;
  title: string;
  category: 'Blunder Prevention' | 'Endgame Precision' | 'King Safety' | 'Tactical Vision';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  derivedFromGameId: string;
  derivedFromOpponent: string;
  movesToSolve: number;
  fen: string;
  sideToMove: PieceColor;
  theme: string;
  accuracyLoss: number;
}

export interface NormalizedGame {
  provider: ChessProvider;
  providerGameId?: string | null;
  contentHash: string;
  externalUrl?: string | null;
  whitePlayer: string;
  blackPlayer: string;
  whiteRating?: number | null;
  blackRating?: number | null;
  whiteTitle?: string | null;
  blackTitle?: string | null;
  result: string; // '1-0' | '0-1' | '1/2-1/2' | '*'
  playerColor?: PieceColor | null;
  playerResult?: GameResult | null;
  playedAt?: Date | null;
  timeControl?: string | null;
  gameSpeed?: TimeControl | null;
  rated?: boolean | null;
  opening?: string | null;
  eco?: string | null;
  termination?: string | null;
  pgn: string;
  clockDataAvailable: boolean;
  sourceMetadata: Record<string, unknown>;
  moveCount: number;
  isValid: boolean;
  validationError?: string;
}

export interface ChesscomResumeCursor {
  provider: 'chesscom';
  username: string;
  archives?: string[];
  nextArchiveIndex: number;
  remainingGamesNeeded: number;
  etags?: Record<string, string>;
  retryAfterIso?: string | null;
  lastError?: string | null;
}

export interface LichessResumeCursor {
  provider: 'lichess';
  username: string;
  nextUntilMs?: number | null;
  remainingGamesNeeded: number;
  retryAfterIso?: string | null;
  lastError?: string | null;
}

export type ImportResumeCursor = ChesscomResumeCursor | LichessResumeCursor;

export interface ImportJobStatus {
  id: string;
  provider: ChessProvider;
  username?: string | null;
  status: 'pending' | 'running' | 'completed' | 'partially_completed' | 'failed';
  requestedLimit: number;
  fetchedCount: number;
  insertedCount: number;
  duplicateCount: number;
  skippedCount: number;
  errorCount: number;
  safeErrorMessage?: string | null;
  resumeCursor?: ImportResumeCursor | null;
  createdAt: string;
  completedAt?: string | null;
}

export * from './database';
