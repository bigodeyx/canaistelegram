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
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      boost_events: {
        Row: {
          actor_id: string | null
          boost_id: string | null
          channel_id: string | null
          created_at: string
          details: NonNullable<Json>
          event: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          boost_id?: string | null
          channel_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event: string
          id?: string
        }
        Update: {
          actor_id?: string | null
          boost_id?: string | null
          channel_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          event?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "boost_events_boost_id_fkey"
            columns: ["boost_id"]
            isOneToOne: false
            referencedRelation: "boosts"
            referencedColumns: ["id"]
          },
        ]
      }
      boosts: {
        Row: {
          activated_at: string | null
          amount_cents: number
          channel_id: string
          created_at: string
          days: number
          expires_at: string | null
          id: string
          paid_amount_cents: number | null
          paid_at: string | null
          payment_reference: string | null
          pix_code: string | null
          pix_qr_code: string | null
          refund_amount_cents: number | null
          refund_reason: string | null
          refund_reference: string | null
          refund_requested_at: string | null
          refund_requested_by: string | null
          refunded_at: string | null
          refunded_by: string | null
          starts_at: string | null
          status: string
          transaction_hash: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          amount_cents: number
          channel_id: string
          created_at?: string
          days?: number
          expires_at?: string | null
          id?: string
          paid_amount_cents?: number | null
          paid_at?: string | null
          payment_reference?: string | null
          pix_code?: string | null
          pix_qr_code?: string | null
          refund_amount_cents?: number | null
          refund_reason?: string | null
          refund_reference?: string | null
          refund_requested_at?: string | null
          refund_requested_by?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          starts_at?: string | null
          status?: string
          transaction_hash?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activated_at?: string | null
          amount_cents?: number
          channel_id?: string
          created_at?: string
          days?: number
          expires_at?: string | null
          id?: string
          paid_amount_cents?: number | null
          paid_at?: string | null
          payment_reference?: string | null
          pix_code?: string | null
          pix_qr_code?: string | null
          refund_amount_cents?: number | null
          refund_reason?: string | null
          refund_reference?: string | null
          refund_requested_at?: string | null
          refund_requested_by?: string | null
          refunded_at?: string | null
          refunded_by?: string | null
          starts_at?: string | null
          status?: string
          transaction_hash?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "boosts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_adult: boolean
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_adult?: boolean
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_adult?: boolean
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      channel_reviews: {
        Row: {
          channel_id: string
          created_at: string
          outcome: string | null
          reason: string
          reviewed_at: string | null
          reviewed_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          outcome?: string | null
          reason: string
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Update: {
          channel_id?: string
          created_at?: string
          outcome?: string | null
          reason?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "channel_reviews_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: true
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channels: {
        Row: {
          category_id: string
          clicks: number
          content_updated_at: string | null
          created_at: string
          description: string
          featured_until: string | null
          id: string
          image_url: string | null
          is_adult: boolean
          is_editorial: boolean
          is_featured: boolean
          language: string | null
          rejection_reason: string | null
          slug: string
          status: string
          submitter_email: string | null
          telegram_url: string
          title: string
          type: string
          updated_at: string
          user_id: string | null
          views: number
          votes_down: number
          votes_up: number
        }
        ComputedFields: never
        Insert: {
          category_id: string
          clicks?: number
          content_updated_at?: string | null
          created_at?: string
          description: string
          featured_until?: string | null
          id?: string
          image_url?: string | null
          is_adult?: boolean
          is_editorial?: boolean
          is_featured?: boolean
          language?: string | null
          rejection_reason?: string | null
          slug: string
          status?: string
          submitter_email?: string | null
          telegram_url: string
          title: string
          type?: string
          updated_at?: string
          user_id?: string | null
          views?: number
          votes_down?: number
          votes_up?: number
        }
        Update: {
          category_id?: string
          clicks?: number
          content_updated_at?: string | null
          created_at?: string
          description?: string
          featured_until?: string | null
          id?: string
          image_url?: string | null
          is_adult?: boolean
          is_editorial?: boolean
          is_featured?: boolean
          language?: string | null
          rejection_reason?: string | null
          slug?: string
          status?: string
          submitter_email?: string | null
          telegram_url?: string
          title?: string
          type?: string
          updated_at?: string
          user_id?: string | null
          views?: number
          votes_down?: number
          votes_up?: number
        }
        Relationships: [
          {
            foreignKeyName: "channels_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_logs: {
        Row: {
          action: string
          channel_id: string | null
          channel_title: string
          created_at: string
          id: string
          moderator_id: string | null
          moderator_name: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          channel_id?: string | null
          channel_title: string
          created_at?: string
          id?: string
          moderator_id?: string | null
          moderator_name?: string | null
          reason?: string | null
        }
        Update: {
          action?: string
          channel_id?: string | null
          channel_title?: string
          created_at?: string
          id?: string
          moderator_id?: string | null
          moderator_name?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      thank_you_page: {
        Row: {
          button_label: string
          button_url: string
          id: number
          message: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          button_label?: string
          button_url?: string
          id?: number
          message?: string
          title?: string
          updated_at?: string
        }
        Update: {
          button_label?: string
          button_url?: string
          id?: number
          message?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_boost_credits: { Args: { _channel_id: string }; Returns: undefined }
      boost_requires_approval: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      confirm_boost_payment: {
        Args: {
          _paid_cents: number
          _reference?: string
          _transaction_hash: string
        }
        Returns: string
      }
      expire_stale_boost_orders: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_approved_directory_stats: {
        Args: Record<PropertyKey, never>
        Returns: {
          channels: number
          groups: number
          views: number
        }[]
      }
      get_public_homepage_snapshot: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_public_directory_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          channels: number
          groups: number
          views: number
        }[]
      }
      get_thank_you_page: {
        Args: Record<PropertyKey, never>
        Returns: {
          button_label: string
          button_url: string
          message: string
          title: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_channel_views: { Args: { _slug: string }; Returns: undefined }
      register_boost_refund: {
        Args: {
          _amount_cents: number
          _boost_id: string
          _reason?: string
          _reference: string
        }
        Returns: string
      }
      request_boost_refund: {
        Args: { _boost_id: string; _reason?: string }
        Returns: string
      }
      vote_channel: {
        Args: { _slug: string; _up: boolean }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
