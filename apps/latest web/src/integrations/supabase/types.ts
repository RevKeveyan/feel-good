export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      app_area_access: {
        Row: {
          area: string
          requested_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          user_id: string
        }
        Insert: {
          area: string
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          area?: string
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_area_access_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_requests: {
        Row: {
          client_id: string
          created_at: string
          id: string
          practitioner_note: string
          preferred_time: string
          reason: string
          status: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          practitioner_note?: string
          preferred_time: string
          reason?: string
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          practitioner_note?: string
          preferred_time?: string
          reason?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      client_documents: {
        Row: {
          created_at: string
          file_name: string | null
          id: string
          kind: string
          storage_path: string
          updated_at: string
          uploaded_by: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          file_name?: string | null
          id?: string
          kind: string
          storage_path: string
          updated_at?: string
          uploaded_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          file_name?: string | null
          id?: string
          kind?: string
          storage_path?: string
          updated_at?: string
          uploaded_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      clinic_custom_habit_completions: {
        Row: {
          client_id: string
          completed_on: string
          habit_id: string
        }
        Insert: {
          client_id: string
          completed_on: string
          habit_id: string
        }
        Update: {
          client_id?: string
          completed_on?: string
          habit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_custom_habit_completions_habit_id_client_id_fkey"
            columns: ["habit_id", "client_id"]
            isOneToOne: false
            referencedRelation: "clinic_custom_habits"
            referencedColumns: ["id", "client_id"]
          },
        ]
      }
      clinic_custom_habits: {
        Row: {
          client_id: string
          created_at: string
          created_by: string
          id: string
          title: string
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string
          id?: string
          title: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_custom_habits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_intakes: {
        Row: {
          created_at: string
          current_step: number
          form_version: string
          id: string
          responses: Json
          status: string
          submitted_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_step?: number
          form_version?: string
          id?: string
          responses?: Json
          status?: string
          submitted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_step?: number
          form_version?: string
          id?: string
          responses?: Json
          status?: string
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_intakes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_library_documents: {
        Row: {
          created_at: string
          description: string
          file_name: string
          id: string
          storage_path: string
          title: string
          uploaded_by: string
        }
        Insert: {
          created_at?: string
          description?: string
          file_name: string
          id?: string
          storage_path: string
          title: string
          uploaded_by?: string
        }
        Update: {
          created_at?: string
          description?: string
          file_name?: string
          id?: string
          storage_path?: string
          title?: string
          uploaded_by?: string
        }
        Relationships: []
      }
      clinic_messages: {
        Row: {
          body: string
          client_id: string
          created_at: string
          id: string
          sender_id: string
        }
        Insert: {
          body: string
          client_id: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_messages_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinic_monthly_check_ins: {
        Row: {
          created_at: string
          form_version: string
          id: string
          reporting_month: string
          responses: Json
          status: string
          submitted_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          form_version?: string
          id?: string
          reporting_month: string
          responses?: Json
          status?: string
          submitted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          form_version?: string
          id?: string
          reporting_month?: string
          responses?: Json
          status?: string
          submitted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinic_monthly_check_ins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_audit_events: {
        Row: {
          action: string
          actor_id: string
          client_id: string
          created_at: string
          details: Json
          id: string
          record_id: string | null
          record_type: string
        }
        Insert: {
          action: string
          actor_id: string
          client_id: string
          created_at?: string
          details?: Json
          id?: string
          record_id?: string | null
          record_type: string
        }
        Update: {
          action?: string
          actor_id?: string
          client_id?: string
          created_at?: string
          details?: Json
          id?: string
          record_id?: string | null
          record_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_audit_events_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      clinical_reviews: {
        Row: {
          client_id: string
          created_at: string
          id: string
          record_id: string
          record_type: string
          reviewer_id: string
          safety_flags: string[]
          summary: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          record_id: string
          record_type: string
          reviewer_id: string
          safety_flags?: string[]
          summary?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          record_id?: string
          record_type?: string
          reviewer_id?: string
          safety_flags?: string[]
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinical_reviews_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinical_reviews_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_entries: {
        Row: {
          created_at: string
          energy: number | null
          entry_date: string
          fuel: boolean
          id: string
          mindset: boolean
          mindset_type: string | null
          mood: number | null
          motivation: number | null
          move_done: boolean
          move_minutes: number | null
          move_type: string | null
          notes: string | null
          nourish: boolean
          sleep_quality: number | null
          stress: number | null
          updated_at: string
          user_id: string
          water_ml: number
        }
        Insert: {
          created_at?: string
          energy?: number | null
          entry_date: string
          fuel?: boolean
          id?: string
          mindset?: boolean
          mindset_type?: string | null
          mood?: number | null
          motivation?: number | null
          move_done?: boolean
          move_minutes?: number | null
          move_type?: string | null
          notes?: string | null
          nourish?: boolean
          sleep_quality?: number | null
          stress?: number | null
          updated_at?: string
          user_id: string
          water_ml?: number
        }
        Update: {
          created_at?: string
          energy?: number | null
          entry_date?: string
          fuel?: boolean
          id?: string
          mindset?: boolean
          mindset_type?: string | null
          mood?: number | null
          motivation?: number | null
          move_done?: boolean
          move_minutes?: number | null
          move_type?: string | null
          notes?: string | null
          nourish?: boolean
          sleep_quality?: number | null
          stress?: number | null
          updated_at?: string
          user_id?: string
          water_ml?: number
        }
        Relationships: []
      }
      lab_results: {
        Row: {
          client_id: string
          created_at: string
          created_by: string
          flag: string
          id: string
          practitioner_note: string
          reference_range: string
          taken_on: string
          test_name: string
          unit: string
          value: string
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string
          flag?: string
          id?: string
          practitioner_note?: string
          reference_range?: string
          taken_on?: string
          test_name: string
          unit?: string
          value: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string
          flag?: string
          id?: string
          practitioner_note?: string
          reference_range?: string
          taken_on?: string
          test_name?: string
          unit?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "lab_results_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      onboarding_responses: {
        Row: {
          commitment_name: string | null
          commitment_signed_at: string | null
          completed_at: string | null
          created_at: string
          future_letter: string | null
          goals: string[]
          id: string
          success_looks_like: string | null
          updated_at: string
          user_id: string
          want_to_feel: string | null
          why_change: string | null
          why_joined: string | null
          why_statement: string | null
        }
        Insert: {
          commitment_name?: string | null
          commitment_signed_at?: string | null
          completed_at?: string | null
          created_at?: string
          future_letter?: string | null
          goals?: string[]
          id?: string
          success_looks_like?: string | null
          updated_at?: string
          user_id: string
          want_to_feel?: string | null
          why_change?: string | null
          why_joined?: string | null
          why_statement?: string | null
        }
        Update: {
          commitment_name?: string | null
          commitment_signed_at?: string | null
          completed_at?: string | null
          created_at?: string
          future_letter?: string | null
          goals?: string[]
          id?: string
          success_looks_like?: string | null
          updated_at?: string
          user_id?: string
          want_to_feel?: string | null
          why_change?: string | null
          why_joined?: string | null
          why_statement?: string | null
        }
        Relationships: []
      }
      plan_habit_completions: {
        Row: {
          client_id: string
          completed_on: string
          habit_index: number
          id: string
          plan_id: string
        }
        Insert: {
          client_id: string
          completed_on?: string
          habit_index: number
          id?: string
          plan_id: string
        }
        Update: {
          client_id?: string
          completed_on?: string
          habit_index?: number
          id?: string
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_habit_completions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_habit_completions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_supplements: {
        Row: {
          client_id: string
          created_at: string
          dose: string
          id: string
          ingredients: string
          instructions: string
          name: string
          notes: string
          plan_id: string
          sort_order: number
          timing: string
        }
        Insert: {
          client_id: string
          created_at?: string
          dose?: string
          id?: string
          ingredients?: string
          instructions?: string
          name: string
          notes?: string
          plan_id: string
          sort_order?: number
          timing?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          dose?: string
          id?: string
          ingredients?: string
          instructions?: string
          name?: string
          notes?: string
          plan_id?: string
          sort_order?: number
          timing?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_supplements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_supplements_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "treatment_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      practitioner_clients: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          client_id: string
          practitioner_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          client_id: string
          practitioner_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          client_id?: string
          practitioner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "practitioner_clients_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_clients_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "practitioner_clients_practitioner_id_fkey"
            columns: ["practitioner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          challenge_start_date: string
          created_at: string
          display_name: string | null
          id: string
          onboarding_completed_at: string | null
          updated_at: string
          water_target_ml: number
        }
        Insert: {
          challenge_start_date?: string
          created_at?: string
          display_name?: string | null
          id: string
          onboarding_completed_at?: string | null
          updated_at?: string
          water_target_ml?: number
        }
        Update: {
          challenge_start_date?: string
          created_at?: string
          display_name?: string | null
          id?: string
          onboarding_completed_at?: string | null
          updated_at?: string
          water_target_ml?: number
        }
        Relationships: []
      }
      reminder_preferences: {
        Row: {
          daily_enabled: boolean
          reminder_time: string
          time_zone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          daily_enabled?: boolean
          reminder_time?: string
          time_zone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_enabled?: boolean
          reminder_time?: string
          time_zone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      struggle_moments: {
        Row: {
          action_taken: string
          created_at: string
          entry_date: string
          id: string
          user_id: string
        }
        Insert: {
          action_taken: string
          created_at?: string
          entry_date?: string
          id?: string
          user_id: string
        }
        Update: {
          action_taken?: string
          created_at?: string
          entry_date?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      supplement_doses: {
        Row: {
          client_id: string
          created_at: string
          id: string
          supplement_id: string
          taken_on: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          supplement_id: string
          taken_on?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          supplement_id?: string
          taken_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplement_doses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplement_doses_supplement_id_fkey"
            columns: ["supplement_id"]
            isOneToOne: false
            referencedRelation: "plan_supplements"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          created_at: string
          display_name: string | null
          headline: string | null
          id: string
          moderated_at: string | null
          moderated_by: string | null
          permission_to_publish: boolean
          rating: number
          status: string
          story: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          headline?: string | null
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          permission_to_publish?: boolean
          rating: number
          status?: string
          story: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          headline?: string | null
          id?: string
          moderated_at?: string | null
          moderated_by?: string | null
          permission_to_publish?: boolean
          rating?: number
          status?: string
          story?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transformation_wheel: {
        Row: {
          confidence: number
          consistency: number
          created_at: string
          digestion: number
          energy: number
          fitness: number
          id: string
          mood: number
          motivation: number
          overall_health: number
          phase: string
          stress: number
          taken_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          confidence: number
          consistency: number
          created_at?: string
          digestion: number
          energy: number
          fitness: number
          id?: string
          mood: number
          motivation: number
          overall_health: number
          phase: string
          stress: number
          taken_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence?: number
          consistency?: number
          created_at?: string
          digestion?: number
          energy?: number
          fitness?: number
          id?: string
          mood?: number
          motivation?: number
          overall_health?: number
          phase?: string
          stress?: number
          taken_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      treatment_plans: {
        Row: {
          client_id: string
          created_at: string
          created_by: string
          goals: string[]
          id: string
          published_at: string | null
          status: string
          summary: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string
          goals?: string[]
          id?: string
          published_at?: string | null
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string
          goals?: string[]
          id?: string
          published_at?: string | null
          status?: string
          summary?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "treatment_plans_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vision_board_items: {
        Row: {
          caption: string | null
          created_at: string
          id: string
          sort_order: number
          storage_path: string
          updated_at: string
          user_id: string
        }
        Insert: {
          caption?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          storage_path: string
          updated_at?: string
          user_id: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          storage_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      weekly_photos: {
        Row: {
          created_at: string
          id: string
          note: string | null
          storage_path: string
          updated_at: string
          user_id: string
          week_number: number
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          storage_path: string
          updated_at?: string
          user_id: string
          week_number: number
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          storage_path?: string
          updated_at?: string
          user_id?: string
          week_number?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      clinic_next_check_in_date: { Args: { _user_id: string }; Returns: string }
      get_my_clinic_form_status: { Args: never; Returns: Json }
      has_area_access: { Args: { _area: string }; Returns: boolean }
      has_clinical_access: { Args: { _client_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      list_registration_members: {
        Args: never
        Returns: { id: string; display_name: string | null; email: string | null }[]
      }
      request_area_access: { Args: { _area: string }; Returns: undefined }
      valid_client_upload: {
        Args: {
          _file_name: string
          _kind: string
          _path: string
          _uploaded_by: string
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "practitioner"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "moderator", "user", "practitioner"],
    },
  },
} as const
