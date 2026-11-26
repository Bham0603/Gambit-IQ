export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      linked_profiles: {
        Row: {
          id: string;
          user_id: string;
          provider: 'chesscom' | 'lichess';
          username: string;
          normalized_username: string;
          created_at: string;
          last_imported_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: 'chesscom' | 'lichess';
          username: string;
          normalized_username: string;
          created_at?: string;
          last_imported_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: 'chesscom' | 'lichess';
          username?: string;
          normalized_username?: string;
          created_at?: string;
          last_imported_at?: string | null;
        };
        Relationships: [];
      };
      chess_games: {
        Row: {
          id: string;
          user_id: string;
          provider: 'chesscom' | 'lichess' | 'pgn';
          provider_game_id: string | null;
          content_hash: string;
          external_url: string | null;
          white_player: string;
          black_player: string;
          white_rating: number | null;
          black_rating: number | null;
          white_title: string | null;
          black_title: string | null;
          result: string;
          player_color: 'white' | 'black' | null;
          player_result: 'win' | 'loss' | 'draw' | null;
          played_at: string | null;
          time_control: string | null;
          game_speed: string | null;
          rated: boolean | null;
          opening: string | null;
          eco: string | null;
          termination: string | null;
          pgn: string;
          clock_data_available: boolean;
          source_metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: 'chesscom' | 'lichess' | 'pgn';
          provider_game_id?: string | null;
          content_hash: string;
          external_url?: string | null;
          white_player: string;
          black_player: string;
          white_rating?: number | null;
          black_rating?: number | null;
          white_title?: string | null;
          black_title?: string | null;
          result: string;
          player_color?: 'white' | 'black' | null;
          player_result?: 'win' | 'loss' | 'draw' | null;
          played_at?: string | null;
          time_control?: string | null;
          game_speed?: string | null;
          rated?: boolean | null;
          opening?: string | null;
          eco?: string | null;
          termination?: string | null;
          pgn: string;
          clock_data_available?: boolean;
          source_metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: 'chesscom' | 'lichess' | 'pgn';
          provider_game_id?: string | null;
          content_hash?: string;
          external_url?: string | null;
          white_player?: string;
          black_player?: string;
          white_rating?: number | null;
          black_rating?: number | null;
          white_title?: string | null;
          black_title?: string | null;
          result?: string;
          player_color?: 'white' | 'black' | null;
          player_result?: 'win' | 'loss' | 'draw' | null;
          played_at?: string | null;
          time_control?: string | null;
          game_speed?: string | null;
          rated?: boolean | null;
          opening?: string | null;
          eco?: string | null;
          termination?: string | null;
          pgn?: string;
          clock_data_available?: boolean;
          source_metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      import_jobs: {
        Row: {
          id: string;
          user_id: string;
          provider: 'chesscom' | 'lichess' | 'pgn';
          username: string | null;
          status: 'pending' | 'running' | 'completed' | 'partially_completed' | 'failed';
          requested_limit: number;
          fetched_count: number;
          inserted_count: number;
          duplicate_count: number;
          skipped_count: number;
          error_count: number;
          safe_error_message: string | null;
          resume_cursor: Json | null;
          created_at: string;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          provider: 'chesscom' | 'lichess' | 'pgn';
          username?: string | null;
          status?: 'pending' | 'running' | 'completed' | 'partially_completed' | 'failed';
          requested_limit?: number;
          fetched_count?: number;
          inserted_count?: number;
          duplicate_count?: number;
          skipped_count?: number;
          error_count?: number;
          safe_error_message?: string | null;
          resume_cursor?: Json | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          provider?: 'chesscom' | 'lichess' | 'pgn';
          username?: string | null;
          status?: 'pending' | 'running' | 'completed' | 'partially_completed' | 'failed';
          requested_limit?: number;
          fetched_count?: number;
          inserted_count?: number;
          duplicate_count?: number;
          skipped_count?: number;
          error_count?: number;
          safe_error_message?: string | null;
          resume_cursor?: Json | null;
          created_at?: string;
          completed_at?: string | null;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

export type DbProfile = Database['public']['Tables']['profiles']['Row'];
export type DbLinkedProfile = Database['public']['Tables']['linked_profiles']['Row'];
export type DbChessGame = Database['public']['Tables']['chess_games']['Row'];
export type DbImportJob = Database['public']['Tables']['import_jobs']['Row'];
