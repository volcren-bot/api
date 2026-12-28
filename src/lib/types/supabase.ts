export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  feedback: {
    Tables: {
      report_messages: {
        Row: {
          author_id: string | null
          body: string | null
          created_at: string
          id: number
          report_id: string
          status: Database["feedback"]["Enums"]["report_status"] | null
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body?: string | null
          created_at?: string
          id?: never
          report_id: string
          status?: Database["feedback"]["Enums"]["report_status"] | null
        }
        Update: {
          author_id?: string | null
          body?: string | null
          created_at?: string
          id?: never
          report_id?: string
          status?: Database["feedback"]["Enums"]["report_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "report_messages_report_id_fkey"
            columns: ["report_id"]
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      report_unread: {
        Row: {
          message_id: number
          report_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          message_id: number
          report_id: string
          user_id: string
        }
        Update: {
          message_id?: number
          report_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_unread_report_id_fkey"
            columns: ["report_id"]
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          agent_log: string | null
          assigned_to: string | null
          created_at: string
          description: string
          diagnostics: Json | null
          id: string
          kind: Database["feedback"]["Enums"]["report_kind"]
          log: string | null
          revision: number | null
          script_id: string | null
          session_id: string | null
          settings: Json | null
          snapshot: Json | null
          status: Database["feedback"]["Enums"]["report_status"]
          target: Database["feedback"]["Enums"]["report_target"]
          updated_at: string
          user_id: string
          can_manage_report: boolean | null
          can_view_report: boolean | null
          report_watchers: string[] | null
        }
        ComputedFields:
          | "can_manage_report"
          | "can_view_report"
          | "report_watchers"
        Insert: {
          agent_log?: string | null
          assigned_to?: string | null
          created_at?: string
          description?: string
          diagnostics?: Json | null
          id?: string
          kind: Database["feedback"]["Enums"]["report_kind"]
          log?: string | null
          revision?: number | null
          script_id?: string | null
          session_id?: string | null
          settings?: Json | null
          snapshot?: Json | null
          status?: Database["feedback"]["Enums"]["report_status"]
          target: Database["feedback"]["Enums"]["report_target"]
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_log?: string | null
          assigned_to?: string | null
          created_at?: string
          description?: string
          diagnostics?: Json | null
          id?: string
          kind?: Database["feedback"]["Enums"]["report_kind"]
          log?: string | null
          revision?: number | null
          script_id?: string | null
          session_id?: string | null
          settings?: Json | null
          snapshot?: Json | null
          status?: Database["feedback"]["Enums"]["report_status"]
          target?: Database["feedback"]["Enums"]["report_target"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scores: {
        Row: {
          created_at: string
          revision: number
          score: number
          script_id: string
          session_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          revision: number
          score: number
          script_id: string
          session_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          revision?: number
          score?: number
          script_id?: string
          session_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_manage_report: {
        Args: {
          r: Omit<
            Database["feedback"]["Tables"]["reports"]["Row"],
            Database["feedback"]["Tables"]["reports"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      can_view_report: {
        Args: {
          r: Omit<
            Database["feedback"]["Tables"]["reports"]["Row"],
            Database["feedback"]["Tables"]["reports"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      check_report_limit: { Args: { p_user: string }; Returns: undefined }
      clear_old_attachments: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      file_report: {
        Args: {
          p_agent_log: string
          p_description: string
          p_diagnostics: Json
          p_kind: Database["feedback"]["Enums"]["report_kind"]
          p_log: string
          p_script?: string
          p_snapshot: Json
          p_target: Database["feedback"]["Enums"]["report_target"]
          p_user: string
        }
        Returns: string
      }
      is_answered: { Args: { p_report: string }; Returns: boolean }
      list_messages: {
        Args: { p_report: string }
        Returns: {
          author_id: string
          body: string
          by_script_author: boolean
          created_at: string
          id: number
          status: Database["feedback"]["Enums"]["report_status"]
          username: string
        }[]
      }
      list_reports: {
        Args: {
          p_id?: string
          p_kind?: Database["feedback"]["Enums"]["report_kind"]
          p_script?: string
          p_search?: string
          p_statuses?: Database["feedback"]["Enums"]["report_status"][]
          p_targets?: Database["feedback"]["Enums"]["report_target"][]
          p_unread?: boolean
        }
        Returns: {
          assigned_to: string
          assignee: string
          created_at: string
          description: string
          has_agent_log: boolean
          has_diagnostics: boolean
          has_log: boolean
          has_settings: boolean
          has_snapshot: boolean
          id: string
          kind: Database["feedback"]["Enums"]["report_kind"]
          revision: number
          script_id: string
          script_title: string
          script_url: string
          session_id: string
          status: Database["feedback"]["Enums"]["report_status"]
          status_by: string
          target: Database["feedback"]["Enums"]["report_target"]
          unread_message: number
          updated_at: string
          user_id: string
          username: string
        }[]
      }
      list_testers: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          role: Database["profiles"]["Enums"]["roles"]
          username: string
        }[]
      }
      mark_unread: {
        Args: {
          p_except: string
          p_message: number
          p_report: string
          p_users: string[]
        }
        Returns: undefined
      }
      post_message: {
        Args: { p_body: string; p_report: string }
        Returns: number
      }
      recent_session: {
        Args: { p_session: string; p_user: string }
        Returns: Database["payments"]["Tables"]["sessions"]["Row"]
        SetofOptions: {
          from: "*"
          to: "sessions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      recent_sessions: {
        Args: { p_user: string }
        Returns: {
          bug_answered: boolean
          bug_reported: boolean
          ended_at: string
          feature_answered: boolean
          feature_requested: boolean
          revision: number
          scorable: boolean
          score: number
          script_id: string
          session_id: string
          started_at: string
          title: string
          url: string
        }[]
      }
      report_session: {
        Args: {
          p_agent_log: string
          p_description: string
          p_diagnostics: Json
          p_kind: Database["feedback"]["Enums"]["report_kind"]
          p_log: string
          p_session: string
          p_settings: Json
          p_snapshot: Json
          p_target: Database["feedback"]["Enums"]["report_target"]
          p_user: string
        }
        Returns: string
      }
      report_watchers: {
        Args: {
          r: Omit<
            Database["feedback"]["Tables"]["reports"]["Row"],
            Database["feedback"]["Tables"]["reports"]["ComputedFields"]
          >
        }
        Returns: string[]
      }
      score_session: {
        Args: { p_score: number; p_session: string; p_user: string }
        Returns: undefined
      }
      score_summary: {
        Args: { p_script: string }
        Returns: {
          average: number
          count: number
          histogram: number[]
        }[]
      }
      script_scores: {
        Args: Record<PropertyKey, never>
        Returns: {
          average: number
          count: number
          script_id: string
          title: string
          url: string
        }[]
      }
      submit_report: {
        Args: {
          p_description: string
          p_kind: Database["feedback"]["Enums"]["report_kind"]
          p_script?: string
          p_target: Database["feedback"]["Enums"]["report_target"]
        }
        Returns: string
      }
    }
    Enums: {
      report_kind: "bug" | "feature"
      report_status: "open" | "in_progress" | "resolved" | "rejected"
      report_target: "script" | "sdk" | "client" | "website"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  info: {
    Tables: {
      acceptances: {
        Row: {
          accepted_at: string
          kind: Database["info"]["Enums"]["kind"]
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          kind: Database["info"]["Enums"]["kind"]
          user_id: string
          version: number
        }
        Update: {
          accepted_at?: string
          kind?: Database["info"]["Enums"]["kind"]
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "acceptances_document_fkey"
            columns: ["kind", "version"]
            referencedRelation: "documents"
            referencedColumns: ["kind", "version"]
          },
        ]
      }
      documents: {
        Row: {
          content: string
          created_at: string
          kind: Database["info"]["Enums"]["kind"]
          version: number
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          kind: Database["info"]["Enums"]["kind"]
          version: number
        }
        Update: {
          content?: string
          created_at?: string
          kind?: Database["info"]["Enums"]["kind"]
          version?: number
        }
        Relationships: []
      }
      message_replies: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          from_team: boolean
          id: number
          message_id: number
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          from_team: boolean
          id?: never
          message_id: number
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          from_team?: boolean
          id?: never
          message_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "message_replies_message_id_fkey"
            columns: ["message_id"]
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          activity: number
          body: string
          closed_at: string | null
          conversation: boolean
          created_at: string
          id: number
          microcredits: number
          read_at: string | null
          sender_unread: number | null
          sent_by: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity?: number
          body: string
          closed_at?: string | null
          conversation?: boolean
          created_at?: string
          id?: never
          microcredits?: number
          read_at?: string | null
          sender_unread?: number | null
          sent_by?: string | null
          title: string
          user_id: string
        }
        Update: {
          activity?: number
          body?: string
          closed_at?: string | null
          conversation?: boolean
          created_at?: string
          id?: never
          microcredits?: number
          read_at?: string | null
          sender_unread?: number | null
          sent_by?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_terms: {
        Args: { p_kind: Database["info"]["Enums"]["kind"]; p_version: number }
        Returns: undefined
      }
      answer_message: {
        Args: { p_admin: string; p_body: string; p_message: number }
        Returns: number
      }
      close_conversation: {
        Args: { p_admin: string; p_closed: boolean; p_message: number }
        Returns: undefined
      }
      read_messages: { Args: { p_up_to: number }; Returns: number }
      read_replies: {
        Args: { p_admin: string; p_message: number; p_up_to: number }
        Returns: boolean
      }
      reply_message: {
        Args: { p_body: string; p_message: number }
        Returns: number
      }
      send_message: {
        Args: {
          p_admin: string
          p_body: string
          p_conversation: boolean
          p_microcredits: number
          p_title: string
          p_user: string
        }
        Returns: number
      }
    }
    Enums: {
      kind: "privacy_policy" | "user_tos" | "scripter_tos" | "community_tos"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  payments: {
    Tables: {
      accounts: {
        Row: {
          bonus_microcredits: number
          earnings: number
          microcredits: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_microcredits?: number
          earnings?: number
          microcredits?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          bonus_microcredits?: number
          earnings?: number
          microcredits?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_sessions: {
        Row: {
          active_seconds: number
          end_reason: Database["payments"]["Enums"]["session_end"] | null
          ended_at: string | null
          id: string
          last_seen: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_seconds?: number
          end_reason?: Database["payments"]["Enums"]["session_end"] | null
          ended_at?: string | null
          id?: string
          last_seen?: string
          started_at?: string
          user_id: string
        }
        Update: {
          active_seconds?: number
          end_reason?: Database["payments"]["Enums"]["session_end"] | null
          ended_at?: string | null
          id?: string
          last_seen?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      config: {
        Row: {
          extra_session_fee: number
          id: boolean
          max_agent_sessions: number
          min_balance_minutes: number
          platform_fee_bps: number
          referral_gift: number
          referral_invite_reward: number
          referral_invites: number
          referral_min_discord_days: number
          referral_runtime_days: number
          referral_runtime_minutes: number
          referral_runtime_reward: number
          referral_runtime_scripts: number
          referral_topup_reward: number
          session_timeout_minutes: number
        }
        ComputedFields: never
        Insert: {
          extra_session_fee?: number
          id?: boolean
          max_agent_sessions?: number
          min_balance_minutes?: number
          platform_fee_bps?: number
          referral_gift?: number
          referral_invite_reward?: number
          referral_invites?: number
          referral_min_discord_days?: number
          referral_runtime_days?: number
          referral_runtime_minutes?: number
          referral_runtime_reward?: number
          referral_runtime_scripts?: number
          referral_topup_reward?: number
          session_timeout_minutes?: number
        }
        Update: {
          extra_session_fee?: number
          id?: boolean
          max_agent_sessions?: number
          min_balance_minutes?: number
          platform_fee_bps?: number
          referral_gift?: number
          referral_invite_reward?: number
          referral_invites?: number
          referral_min_discord_days?: number
          referral_runtime_days?: number
          referral_runtime_minutes?: number
          referral_runtime_reward?: number
          referral_runtime_scripts?: number
          referral_topup_reward?: number
          session_timeout_minutes?: number
        }
        Relationships: []
      }
      credits_ledger: {
        Row: {
          amount: number
          balance_after: number
          bonus: number
          created_at: string
          fee: number
          granted_by: string | null
          id: number
          kind: Database["payments"]["Enums"]["credit_kind"]
          minutes: number | null
          note: string | null
          payment_id: string | null
          script_id: string | null
          session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          bonus?: number
          created_at?: string
          fee?: number
          granted_by?: string | null
          id?: never
          kind: Database["payments"]["Enums"]["credit_kind"]
          minutes?: number | null
          note?: string | null
          payment_id?: string | null
          script_id?: string | null
          session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          bonus?: number
          created_at?: string
          fee?: number
          granted_by?: string | null
          id?: never
          kind?: Database["payments"]["Enums"]["credit_kind"]
          minutes?: number | null
          note?: string | null
          payment_id?: string | null
          script_id?: string | null
          session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credits_ledger_payment_id_fkey"
            columns: ["payment_id"]
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      earnings_ledger: {
        Row: {
          amount: number
          balance_after: number
          bonus: number
          created_at: string
          id: number
          kind: Database["payments"]["Enums"]["earning_kind"]
          minutes: number | null
          note: string | null
          script_id: string | null
          session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          bonus?: number
          created_at?: string
          id?: never
          kind: Database["payments"]["Enums"]["earning_kind"]
          minutes?: number | null
          note?: string | null
          script_id?: string | null
          session_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          balance_after?: number
          bonus?: number
          created_at?: string
          id?: never
          kind?: Database["payments"]["Enums"]["earning_kind"]
          minutes?: number | null
          note?: string | null
          script_id?: string | null
          session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          bonus: number
          created_at: string
          currency: string
          id: string
          microcredits: number
          paid_at: string | null
          provider: Database["payments"]["Enums"]["provider"]
          provider_id: string
          status: Database["payments"]["Enums"]["payment_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          bonus?: number
          created_at?: string
          currency?: string
          id?: string
          microcredits: number
          paid_at?: string | null
          provider: Database["payments"]["Enums"]["provider"]
          provider_id: string
          status?: Database["payments"]["Enums"]["payment_status"]
          user_id: string
        }
        Update: {
          amount?: number
          bonus?: number
          created_at?: string
          currency?: string
          id?: string
          microcredits?: number
          paid_at?: string | null
          provider?: Database["payments"]["Enums"]["provider"]
          provider_id?: string
          status?: Database["payments"]["Enums"]["payment_status"]
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          discord_hash: string
          earned: number
          eligible: boolean
          gift_at: string | null
          id: string
          invitee: string
          invites: number
          referrer: string
          runtime_scripts: string[]
          topped_up: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discord_hash: string
          earned?: number
          eligible: boolean
          gift_at?: string | null
          id?: string
          invitee: string
          invites?: number
          referrer: string
          runtime_scripts?: string[]
          topped_up?: boolean
        }
        Update: {
          created_at?: string
          discord_hash?: string
          earned?: number
          eligible?: boolean
          gift_at?: string | null
          id?: string
          invitee?: string
          invites?: number
          referrer?: string
          runtime_scripts?: string[]
          topped_up?: boolean
        }
        Relationships: []
      }
      sessions: {
        Row: {
          author_id: string
          bonus_charged: number
          charged: number
          charged_minutes: number
          charged_until: string
          end_reason: Database["payments"]["Enums"]["session_end"] | null
          ended_at: string | null
          fee_accrued: number
          fee_charged: number
          id: string
          last_seen: string
          price: number
          revision: number
          script_id: string
          share_accrued: number
          started_at: string
          unpaid: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          bonus_charged?: number
          charged?: number
          charged_minutes?: number
          charged_until?: string
          end_reason?: Database["payments"]["Enums"]["session_end"] | null
          ended_at?: string | null
          fee_accrued?: number
          fee_charged?: number
          id?: string
          last_seen?: string
          price: number
          revision: number
          script_id: string
          share_accrued?: number
          started_at?: string
          unpaid?: number
          user_id: string
        }
        Update: {
          author_id?: string
          bonus_charged?: number
          charged?: number
          charged_minutes?: number
          charged_until?: string
          end_reason?: Database["payments"]["Enums"]["session_end"] | null
          ended_at?: string | null
          fee_accrued?: number
          fee_charged?: number
          id?: string
          last_seen?: string
          price?: number
          revision?: number
          script_id?: string
          share_accrued?: number
          started_at?: string
          unpaid?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_credits: {
        Args: {
          p_admin: string
          p_amount: number
          p_note: string
          p_user: string
        }
        Returns: number
      }
      average_price: { Args: Record<PropertyKey, never>; Returns: number }
      charge_session: {
        Args: { p_minutes: number; p_session: string }
        Returns: number
      }
      claim_referral: { Args: { p_code: string }; Returns: string }
      end_agent_session: {
        Args: { p_max_gap: number; p_session: string; p_user: string }
        Returns: boolean
      }
      end_session: {
        Args: {
          p_reason: Database["payments"]["Enums"]["session_end"]
          p_session: string
        }
        Returns: number
      }
      end_stale_sessions: { Args: Record<PropertyKey, never>; Returns: number }
      end_user_sessions: { Args: { p_user: string }; Returns: number }
      grant_referral_gift: { Args: { p_user: string }; Returns: number }
      heartbeat_agent_session: {
        Args: { p_max_gap: number; p_session: string; p_user: string }
        Returns: boolean
      }
      heartbeat_session: { Args: { p_session: string }; Returns: boolean }
      heartbeat_user_session: {
        Args: { p_session: string; p_user: string }
        Returns: {
          alive: boolean
          charged_until: string
          end_reason: Database["payments"]["Enums"]["session_end"]
          fee: number
          fee_charged: number
          microcredits: number
          rank: number
        }[]
      }
      list_referrals: {
        Args: Record<PropertyKey, never>
        Returns: {
          banned: boolean
          created_at: string
          earned: number
          eligible: boolean
          id: string
          invites: number
          runtime_scripts: number
          topped_up: boolean
        }[]
      }
      minutes_per_month: { Args: Record<PropertyKey, never>; Returns: number }
      own_referral: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          eligible: boolean
          gift_at: string
        }[]
      }
      pay_referral: {
        Args: { p_amount: number; p_note: string; p_user: string }
        Returns: number
      }
      payment_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount: number
          bonus: number
          month: string
          payers: number
          payments: number
        }[]
      }
      post_credits: {
        Args: {
          p_actor?: string
          p_amount: number
          p_bonus?: number
          p_fee?: number
          p_kind: Database["payments"]["Enums"]["credit_kind"]
          p_minutes?: number
          p_note?: string
          p_payment?: string
          p_script?: string
          p_session?: string
          p_user: string
        }
        Returns: number
      }
      post_earnings: {
        Args: {
          p_amount: number
          p_bonus?: number
          p_kind: Database["payments"]["Enums"]["earning_kind"]
          p_minutes?: number
          p_note?: string
          p_script?: string
          p_session?: string
          p_user: string
        }
        Returns: number
      }
      referral_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          earned: number
          eligible: number
          gifts: number
          invited: number
          paid: number
          payers: number
          qualified: number
          referrer: string
          referrers: number
        }[]
      }
      required_balance:
        | { Args: { p_price: number }; Returns: number }
        | { Args: { p_fee: number; p_price: number }; Returns: number }
      reward_referral: { Args: { p_invitee: string }; Returns: undefined }
      session_fee: { Args: { p_rank: number; p_user: string }; Returns: number }
      session_quote: {
        Args: { p_script: string; p_user: string }
        Returns: {
          fee: number
          price: number
          rank: number
          required: number
        }[]
      }
      session_rank: { Args: { p_session: string }; Returns: number }
      settle_payment: { Args: { p_payment: string }; Returns: boolean }
      start_agent_session: { Args: { p_user: string }; Returns: string }
      start_session: {
        Args: { p_script: string; p_user: string }
        Returns: {
          entry: string
          fee: number
          files: string[]
          injector: string
          rank: number
          revision: number
          session_id: string
        }[]
      }
      stop_session: { Args: { p_session: string }; Returns: boolean }
      transfer_earnings: { Args: { p_amount: number }; Returns: number }
    }
    Enums: {
      credit_kind:
        | "topup"
        | "usage"
        | "transfer"
        | "refund"
        | "adjustment"
        | "referral"
      earning_kind: "sale" | "transfer" | "withdrawal" | "adjustment"
      payment_status: "pending" | "paid" | "expired" | "invalid"
      provider: "bitcart" | "stripe" | "molly"
      session_end: "stopped" | "timeout" | "insufficient_credits"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  profiles: {
    Tables: {
      bans: {
        Row: {
          admin_id: string
          banned: boolean
          created_at: string
          id: number
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          banned: boolean
          created_at?: string
          id?: never
          reason: string
          user_id: string
        }
        Update: {
          admin_id?: string
          banned?: boolean
          created_at?: string
          id?: never
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      impersonations: {
        Row: {
          admin_id: string
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          admin_id?: string
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar: string
          banned_at: string | null
          created_at: string
          id: string
          referral_code: string
          role: Database["profiles"]["Enums"]["roles"]
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar?: string
          banned_at?: string | null
          created_at?: string
          id: string
          referral_code?: string
          role?: Database["profiles"]["Enums"]["roles"]
          username: string
        }
        Update: {
          avatar?: string
          banned_at?: string | null
          created_at?: string
          id?: string
          referral_code?: string
          role?: Database["profiles"]["Enums"]["roles"]
          username?: string
        }
        Relationships: []
      }
      scripter_applications: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: number
          message: string
          reason: string | null
          status: Database["profiles"]["Enums"]["application_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: never
          message: string
          reason?: string | null
          status?: Database["profiles"]["Enums"]["application_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: never
          message?: string
          reason?: string | null
          status?: Database["profiles"]["Enums"]["application_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scripter_applications_user_id_fkey"
            columns: ["user_id"]
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_for_scripter: { Args: { p_message: string }; Returns: number }
      clean_avatar: { Args: { url: string }; Returns: string }
      clean_username: { Args: { id: string; name: string }; Returns: string }
      decide_scripter_application: {
        Args: {
          p_admin: string
          p_application: number
          p_approve: boolean
          p_reason: string
        }
        Returns: undefined
      }
      get_provider_id: {
        Args: { provider: string; user_id: string }
        Returns: string
      }
      get_roles_enum: { Args: Record<PropertyKey, never>; Returns: string[] }
      get_user_id: {
        Args: { provider: string; provider_id: string }
        Returns: string
      }
      has_accepted_terms: { Args: { user_id: string }; Returns: boolean }
      is_banned: { Args: { user_id: string }; Returns: boolean }
      is_role:
        | {
            Args: { target_role: Database["profiles"]["Enums"]["roles"] }
            Returns: boolean
          }
        | {
            Args: {
              target_role: Database["profiles"]["Enums"]["roles"]
              user_id: string
            }
            Returns: boolean
          }
      is_scripter_eligible: { Args: { p_user: string }; Returns: boolean }
      log_impersonation: {
        Args: { p_admin: string; p_user: string }
        Returns: undefined
      }
      min_role: {
        Args: {
          target_role: Database["profiles"]["Enums"]["roles"]
          user_id: string
        }
        Returns: boolean
      }
      scripter_progress: {
        Args: { p_user: string }
        Returns: {
          script_id: string
          users: number
        }[]
      }
      set_banned: {
        Args: {
          p_admin: string
          p_banned: boolean
          p_reason: string
          p_user: string
        }
        Returns: boolean
      }
      uid: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      application_status: "pending" | "approved" | "rejected"
      roles:
        | "user"
        | "contributor"
        | "tester"
        | "scripter"
        | "moderator"
        | "administrator"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      generate_hmac: {
        Args: { message: string; secret_key: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  scripts: {
    Tables: {
      bundles: {
        Row: {
          author: string
          id: string
          name: string
          scripts: string[]
        }
        ComputedFields: never
        Insert: {
          author?: string
          id?: string
          name: string
          scripts: string[]
        }
        Update: {
          author?: string
          id?: string
          name?: string
          scripts?: string[]
        }
        Relationships: []
      }
      config: {
        Row: {
          id: boolean
          max_community_bytes: number
          max_community_scripts: number
          max_open_share_codes: number
          max_revision_files: number
          max_share_code_days: number
          redeem_max_failures: number
          redeem_window_minutes: number
          scripter_min_minutes: number
          scripter_min_scripts: number
          scripter_min_users: number
          scripter_reapply_days: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          max_community_bytes?: number
          max_community_scripts?: number
          max_open_share_codes?: number
          max_revision_files?: number
          max_share_code_days?: number
          redeem_max_failures?: number
          redeem_window_minutes?: number
          scripter_min_minutes?: number
          scripter_min_scripts?: number
          scripter_min_users?: number
          scripter_reapply_days?: number
        }
        Update: {
          id?: boolean
          max_community_bytes?: number
          max_community_scripts?: number
          max_open_share_codes?: number
          max_revision_files?: number
          max_share_code_days?: number
          redeem_max_failures?: number
          redeem_window_minutes?: number
          scripter_min_minutes?: number
          scripter_min_scripts?: number
          scripter_min_users?: number
          scripter_reapply_days?: number
        }
        Relationships: []
      }
      deploy_tokens: {
        Row: {
          created_at: string
          created_by: string
          id: string
          last_used_at: string | null
          name: string
          script_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          id?: string
          last_used_at?: string | null
          name: string
          script_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          last_used_at?: string | null
          name?: string
          script_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "deploy_tokens_script_id_fkey"
            columns: ["script_id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      grants: {
        Row: {
          code_id: string
          granted_at: string
          script_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_id: string
          granted_at?: string
          script_id: string
          user_id: string
        }
        Update: {
          code_id?: string
          granted_at?: string
          script_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "grants_code_id_fkey"
            columns: ["code_id"]
            referencedRelation: "share_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "grants_script_id_fkey"
            columns: ["script_id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      injectors: {
        Row: {
          build: number
          created_at: string
          retired_at: string | null
          version: string
        }
        ComputedFields: never
        Insert: {
          build: number
          created_at?: string
          retired_at?: string | null
          version: string
        }
        Update: {
          build?: number
          created_at?: string
          retired_at?: string | null
          version?: string
        }
        Relationships: []
      }
      metadata: {
        Row: {
          categories: Database["scripts"]["Enums"]["category"][]
          id: string
          price: number
          stage: Database["scripts"]["Enums"]["stage"]
          type: Database["scripts"]["Enums"]["type"]
        }
        ComputedFields: never
        Insert: {
          categories?: Database["scripts"]["Enums"]["category"][]
          id: string
          price?: number
          stage?: Database["scripts"]["Enums"]["stage"]
          type?: Database["scripts"]["Enums"]["type"]
        }
        Update: {
          categories?: Database["scripts"]["Enums"]["category"][]
          id?: string
          price?: number
          stage?: Database["scripts"]["Enums"]["stage"]
          type?: Database["scripts"]["Enums"]["type"]
        }
        Relationships: [
          {
            foreignKeyName: "metadata_id_fkey"
            columns: ["id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      protected: {
        Row: {
          announced_at: string | null
          author: string
          broken: boolean
          changelog: string | null
          created_at: string
          id: string
          last_revision: number
          queueable: boolean
          revision: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          announced_at?: string | null
          author?: string
          broken?: boolean
          changelog?: string | null
          created_at?: string
          id: string
          last_revision?: number
          queueable?: boolean
          revision?: number
          updated_at?: string
        }
        Update: {
          announced_at?: string | null
          author?: string
          broken?: boolean
          changelog?: string | null
          created_at?: string
          id?: string
          last_revision?: number
          queueable?: boolean
          revision?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "protected_id_fkey"
            columns: ["id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      redeem_attempts: {
        Row: {
          attempted_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          user_id: string
        }
        Update: {
          attempted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scripts: {
        Row: {
          content: string
          description: string
          id: string
          published: boolean
          title: string
          url: string
          author_banned: boolean | null
          is_community: boolean | null
          is_granted: boolean | null
        }
        ComputedFields: "author_banned" | "is_community" | "is_granted"
        Insert: {
          content: string
          description: string
          id?: string
          published?: boolean
          title: string
          url?: string
        }
        Update: {
          content?: string
          description?: string
          id?: string
          published?: boolean
          title?: string
          url?: string
        }
        Relationships: []
      }
      share_codes: {
        Row: {
          code_hash: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          redeemed_at: string | null
          redeemed_by: string | null
          script_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          created_by?: string
          expires_at: string
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          script_id: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          script_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "share_codes_script_id_fkey"
            columns: ["script_id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      slugs: {
        Row: {
          id: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id: string
          slug: string
        }
        Update: {
          id?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "slugs_id_fkey"
            columns: ["id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
        ]
      }
      version_keys: {
        Row: {
          created_at: string
          id: string
          key: string
          revision: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          key: string
          revision: number
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          revision?: number
        }
        Relationships: [
          {
            foreignKeyName: "version_keys_version_fkey"
            columns: ["id", "revision"]
            referencedRelation: "versions"
            referencedColumns: ["id", "revision"]
          },
        ]
      }
      versions: {
        Row: {
          changelog: string | null
          checked_at: string | null
          checked_injector: string | null
          created_at: string
          entry: string
          files: string[]
          id: string
          injector: string | null
          manifest: Json | null
          problems: Json | null
          published_at: string | null
          revision: number
          sizes: number[]
          status: Database["scripts"]["Enums"]["version_status"]
        }
        ComputedFields: never
        Insert: {
          changelog?: string | null
          checked_at?: string | null
          checked_injector?: string | null
          created_at?: string
          entry: string
          files: string[]
          id: string
          injector?: string | null
          manifest?: Json | null
          problems?: Json | null
          published_at?: string | null
          revision: number
          sizes?: number[]
          status?: Database["scripts"]["Enums"]["version_status"]
        }
        Update: {
          changelog?: string | null
          checked_at?: string | null
          checked_injector?: string | null
          created_at?: string
          entry?: string
          files?: string[]
          id?: string
          injector?: string | null
          manifest?: Json | null
          problems?: Json | null
          published_at?: string | null
          revision?: number
          sizes?: number[]
          status?: Database["scripts"]["Enums"]["version_status"]
        }
        Relationships: [
          {
            foreignKeyName: "versions_checked_injector_fkey"
            columns: ["checked_injector"]
            referencedRelation: "injectors"
            referencedColumns: ["version"]
          },
          {
            foreignKeyName: "versions_id_fkey"
            columns: ["id"]
            referencedRelation: "scripts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "versions_injector_fkey"
            columns: ["injector"]
            referencedRelation: "injectors"
            referencedColumns: ["version"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accessible: {
        Args: { accesser_id: string; script_ids: string[] }
        Returns: string[]
      }
      author_banned: {
        Args: {
          s: Omit<
            Database["scripts"]["Tables"]["scripts"]["Row"],
            Database["scripts"]["Tables"]["scripts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      author_is_banned: { Args: { script_id: string }; Returns: boolean }
      author_is_community: { Args: { script_id: string }; Returns: boolean }
      can_access:
        | { Args: { accesser_id: string; script_id: string }; Returns: boolean }
        | { Args: { script_id: string }; Returns: boolean }
      can_create_script: { Args: Record<PropertyKey, never>; Returns: boolean }
      can_read_code: { Args: { script_id: string }; Returns: boolean }
      can_upload: { Args: { object_name: string }; Returns: boolean }
      can_view: {
        Args: { script_id: string; viewer_id: string }
        Returns: boolean
      }
      create_share_code: {
        Args: { p_expires_at: string; p_script: string }
        Returns: {
          code: string
          expires_at: string
          id: string
        }[]
      }
      delete_expired_share_codes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      discard_version: {
        Args: { revision: number; script_id: string }
        Returns: undefined
      }
      get_authors: {
        Args: { script_ids: string[] }
        Returns: {
          script_id: string
          username: string
        }[]
      }
      get_community_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          max_bytes: number
          max_scripts: number
          script_count: number
          used_bytes: number
        }[]
      }
      get_revision: { Args: { script_id: string }; Returns: number }
      has_grant: {
        Args: { script_id: string; user_id: string }
        Returns: boolean
      }
      is_author: {
        Args: { script_id: string; user_id: string }
        Returns: boolean
      }
      is_community: {
        Args: {
          s: Omit<
            Database["scripts"]["Tables"]["scripts"]["Row"],
            Database["scripts"]["Tables"]["scripts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      is_granted: {
        Args: {
          s: Omit<
            Database["scripts"]["Tables"]["scripts"]["Row"],
            Database["scripts"]["Tables"]["scripts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      is_premium: { Args: { script_id: string }; Returns: boolean }
      is_stage: {
        Args: {
          script_id: string
          target_stage: Database["scripts"]["Enums"]["stage"]
        }
        Returns: boolean
      }
      list_grantees: {
        Args: { p_script: string }
        Returns: {
          granted_at: string
          user_id: string
          username: string
        }[]
      }
      live_manifest: {
        Args: { script_id: string }
        Returns: {
          manifest: Json
          revision: number
        }[]
      }
      live_revisions_to_check: {
        Args: { p_injector: string; p_limit: number }
        Returns: {
          id: string
          revision: number
        }[]
      }
      max_stage: {
        Args: {
          script_id: string
          target_stage: Database["scripts"]["Enums"]["stage"]
        }
        Returns: boolean
      }
      min_stage: {
        Args: {
          script_id: string
          target_stage: Database["scripts"]["Enums"]["stage"]
        }
        Returns: boolean
      }
      publish_version: {
        Args: { revision: number; script_id: string }
        Returns: undefined
      }
      record_check: {
        Args: {
          p_injector: string
          p_problems: Json
          p_requested?: boolean
          p_revision: number
          p_script: string
        }
        Returns: undefined
      }
      redeem_share_code: {
        Args: { p_code: string }
        Returns: {
          script_id: string
          status: string
          url: string
        }[]
      }
      register_injector: {
        Args: { p_build: number; p_version: string }
        Returns: undefined
      }
      retire_injector: { Args: { p_version: string }; Returns: number }
      safe_uuid: { Args: { value: string }; Returns: string }
      set_version_key: {
        Args: { key: string; revision: number; script_id: string }
        Returns: undefined
      }
      storage_used: {
        Args: { author_id: string; reserve_pending?: boolean }
        Returns: number
      }
      use_deploy_token: {
        Args: { p_script: string; p_token_hash: string }
        Returns: string
      }
      valid_files: { Args: { files: string[] }; Returns: boolean }
      valid_manifest: { Args: { manifest: Json }; Returns: boolean }
    }
    Enums: {
      category:
        | "combat"
        | "boss"
        | "minigame"
        | "moneymaker"
        | "collecting"
        | "quests"
        | "clues"
        | "tool"
        | "magic"
        | "prayer"
        | "mining"
        | "fishing"
        | "woodcutting"
        | "hunter"
        | "farming"
        | "cooking"
        | "smithing"
        | "fletching"
        | "firemaking"
        | "herblore"
        | "crafting"
        | "construction"
        | "agility"
        | "slayer"
        | "thieving"
        | "runecrafting"
        | "sailing"
      stage: "prototype" | "alpha" | "beta" | "stable" | "archived"
      type: "premium" | "free"
      version_status: "pending" | "live" | "discarded"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  stats: {
    Tables: {
      achievement_levels: {
        Row: {
          min_level: number
          skill: string
        }
        ComputedFields: never
        Insert: {
          min_level?: number
          skill: string
        }
        Update: {
          min_level?: number
          skill?: string
        }
        Relationships: []
      }
      achievements: {
        Row: {
          created_at: string
          id: number
          item_id: number | null
          kind: Database["stats"]["Enums"]["achievement_kind"]
          level: number | null
          quantity: number | null
          revision: number
          script_id: string
          session_id: string
          skill: string | null
          user_id: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          item_id?: number | null
          kind: Database["stats"]["Enums"]["achievement_kind"]
          level?: number | null
          quantity?: number | null
          revision: number
          script_id: string
          session_id: string
          skill?: string | null
          user_id: string
          value?: number | null
        }
        Update: {
          created_at?: string
          id?: never
          item_id?: number | null
          kind?: Database["stats"]["Enums"]["achievement_kind"]
          level?: number | null
          quantity?: number | null
          revision?: number
          script_id?: string
          session_id?: string
          skill?: string | null
          user_id?: string
          value?: number | null
        }
        Relationships: []
      }
      config: {
        Row: {
          achievement_min_drop_value: number
          achievements_per_hour: number
          id: boolean
        }
        ComputedFields: never
        Insert: {
          achievement_min_drop_value?: number
          achievements_per_hour?: number
          id?: boolean
        }
        Update: {
          achievement_min_drop_value?: number
          achievements_per_hour?: number
          id?: boolean
        }
        Relationships: []
      }
      limits: {
        Row: {
          gp_max: number
          gp_min: number
          id: string
          xp_max: number
          xp_min: number
        }
        ComputedFields: never
        Insert: {
          gp_max?: number
          gp_min?: number
          id: string
          xp_max?: number
          xp_min?: number
        }
        Update: {
          gp_max?: number
          gp_min?: number
          id?: string
          xp_max?: number
          xp_min?: number
        }
        Relationships: []
      }
      limits_custom: {
        Row: {
          id: string
          maxima: number[]
          minima: number[]
          trackers: string[]
        }
        ComputedFields: never
        Insert: {
          id: string
          maxima?: number[]
          minima?: number[]
          trackers?: string[]
        }
        Update: {
          id?: string
          maxima?: number[]
          minima?: number[]
          trackers?: string[]
        }
        Relationships: []
      }
      stats: {
        Row: {
          experience: number
          gold: number
          id: string
          levels: number
          runtime: number
        }
        ComputedFields: never
        Insert: {
          experience?: number
          gold?: number
          id: string
          levels?: never
          runtime?: number
        }
        Update: {
          experience?: number
          gold?: number
          id?: string
          levels?: never
          runtime?: number
        }
        Relationships: []
      }
      values: {
        Row: {
          experience: number
          gold: number
          id: string
          levels: number
          runtime: number
        }
        ComputedFields: never
        Insert: {
          experience?: number
          gold?: number
          id: string
          levels?: never
          runtime?: number
        }
        Update: {
          experience?: number
          gold?: number
          id?: string
          levels?: never
          runtime?: number
        }
        Relationships: []
      }
      values_custom: {
        Row: {
          id: string
          values: number[]
        }
        ComputedFields: never
        Insert: {
          id: string
          values?: number[]
        }
        Update: {
          id?: string
          values?: number[]
        }
        Relationships: []
      }
      website: {
        Row: {
          downloads: string[]
          id: string
          total: number | null
        }
        ComputedFields: never
        Insert: {
          downloads?: string[]
          id: string
          total?: never
        }
        Update: {
          downloads?: string[]
          id?: string
          total?: never
        }
        Relationships: []
      }
      website_monthly: {
        Row: {
          date: string
          downloads: string[]
          id: string
          total: number | null
        }
        ComputedFields: never
        Insert: {
          date?: string
          downloads?: string[]
          id: string
          total?: never
        }
        Update: {
          date?: string
          downloads?: string[]
          id?: string
          total?: never
        }
        Relationships: []
      }
    }
    Views: {
      totals: {
        Row: {
          experience: number | null
          gold: number | null
          levels: number | null
          runtime: number | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      can_manage: { Args: { script_id: string }; Returns: boolean }
      claim_achievement: {
        Args: {
          p_item?: number
          p_level?: number
          p_quantity?: number
          p_session: string
          p_skill?: string
          p_user: string
          p_value?: number
        }
        Returns: {
          author_discord: string
          author_name: string
          title: string
          url: string
          user_discord: string
        }[]
      }
      get_level: { Args: { experience: number }; Returns: number }
      increment_script_stats: {
        Args: {
          add_experience: number
          add_gold: number
          add_runtime: number
          script_id: string
        }
        Returns: undefined
      }
      increment_user_stats: {
        Args: {
          add_experience: number
          add_gold: number
          add_runtime: number
          user_id: string
        }
        Returns: undefined
      }
      online_count: { Args: Record<PropertyKey, never>; Returns: number }
      online_per_script: {
        Args: Record<PropertyKey, never>
        Returns: {
          script_id: string
          users: number
        }[]
      }
      report_session: {
        Args: {
          p_custom?: number[]
          p_experience: number
          p_gold: number
          p_minutes: number
          p_session: string
        }
        Returns: undefined
      }
    }
    Enums: {
      achievement_kind: "level" | "drop"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  storage: {
    Tables: {
      buckets: {
        Row: {
          allowed_mime_types: string[] | null
          avif_autodetection: boolean | null
          created_at: string | null
          file_size_limit: number | null
          id: string
          lifecycle_configuration: Json | null
          lifecycle_configuration_generation: string | null
          name: string
          owner: string | null
          owner_id: string | null
          public: boolean | null
          type: Database["storage"]["Enums"]["buckettype"]
          updated_at: string | null
          versioning_status: string
        }
        ComputedFields: never
        Insert: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id: string
          lifecycle_configuration?: Json | null
          lifecycle_configuration_generation?: string | null
          name: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string | null
          versioning_status?: string
        }
        Update: {
          allowed_mime_types?: string[] | null
          avif_autodetection?: boolean | null
          created_at?: string | null
          file_size_limit?: number | null
          id?: string
          lifecycle_configuration?: Json | null
          lifecycle_configuration_generation?: string | null
          name?: string
          owner?: string | null
          owner_id?: string | null
          public?: boolean | null
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string | null
          versioning_status?: string
        }
        Relationships: []
      }
      buckets_analytics: {
        Row: {
          created_at: string
          deleted_at: string | null
          format: string
          id: string
          name: string
          type: Database["storage"]["Enums"]["buckettype"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          format?: string
          id?: string
          name: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          format?: string
          id?: string
          name?: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Relationships: []
      }
      buckets_vectors: {
        Row: {
          created_at: string
          id: string
          type: Database["storage"]["Enums"]["buckettype"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          type?: Database["storage"]["Enums"]["buckettype"]
          updated_at?: string
        }
        Relationships: []
      }
      iceberg_namespaces: {
        Row: {
          bucket_name: string
          catalog_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bucket_name: string
          catalog_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          name: string
          updated_at?: string
        }
        Update: {
          bucket_name?: string
          catalog_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "iceberg_namespaces_catalog_id_fkey"
            columns: ["catalog_id"]
            referencedRelation: "buckets_analytics"
            referencedColumns: ["id"]
          },
        ]
      }
      iceberg_tables: {
        Row: {
          bucket_name: string
          catalog_id: string
          created_at: string
          id: string
          location: string
          name: string
          namespace_id: string
          remote_table_id: string | null
          shard_id: string | null
          shard_key: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bucket_name: string
          catalog_id: string
          created_at?: string
          id?: string
          location: string
          name: string
          namespace_id: string
          remote_table_id?: string | null
          shard_id?: string | null
          shard_key?: string | null
          updated_at?: string
        }
        Update: {
          bucket_name?: string
          catalog_id?: string
          created_at?: string
          id?: string
          location?: string
          name?: string
          namespace_id?: string
          remote_table_id?: string | null
          shard_id?: string | null
          shard_key?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "iceberg_tables_catalog_id_fkey"
            columns: ["catalog_id"]
            referencedRelation: "buckets_analytics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "iceberg_tables_namespace_id_fkey"
            columns: ["namespace_id"]
            referencedRelation: "iceberg_namespaces"
            referencedColumns: ["id"]
          },
        ]
      }
      migrations: {
        Row: {
          executed_at: string | null
          hash: string
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          executed_at?: string | null
          hash: string
          id: number
          name: string
        }
        Update: {
          executed_at?: string | null
          hash?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      objects: {
        Row: {
          archived_at: string | null
          bucket_id: string | null
          created_at: string | null
          id: string
          is_delete_marker: boolean
          is_versioned: boolean
          last_accessed_at: string | null
          metadata: Json | null
          name: string | null
          owner: string | null
          owner_id: string | null
          path_tokens: string[] | null
          updated_at: string | null
          user_metadata: Json | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          is_delete_marker?: boolean
          is_versioned?: boolean
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: never
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Update: {
          archived_at?: string | null
          bucket_id?: string | null
          created_at?: string | null
          id?: string
          is_delete_marker?: boolean
          is_versioned?: boolean
          last_accessed_at?: string | null
          metadata?: Json | null
          name?: string | null
          owner?: string | null
          owner_id?: string | null
          path_tokens?: never
          updated_at?: string | null
          user_metadata?: Json | null
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "objects_bucketId_fkey"
            columns: ["bucket_id"]
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
        ]
      }
      s3_multipart_uploads: {
        Row: {
          bucket_id: string
          created_at: string
          id: string
          in_progress_size: number
          key: string
          metadata: Json | null
          owner_id: string | null
          upload_signature: string
          user_metadata: Json | null
          version: string
        }
        ComputedFields: never
        Insert: {
          bucket_id: string
          created_at?: string
          id: string
          in_progress_size?: number
          key: string
          metadata?: Json | null
          owner_id?: string | null
          upload_signature: string
          user_metadata?: Json | null
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          id?: string
          in_progress_size?: number
          key?: string
          metadata?: Json | null
          owner_id?: string | null
          upload_signature?: string
          user_metadata?: Json | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_bucket_id_fkey"
            columns: ["bucket_id"]
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
        ]
      }
      s3_multipart_uploads_parts: {
        Row: {
          bucket_id: string
          created_at: string
          etag: string
          id: string
          key: string
          owner_id: string | null
          part_number: number
          size: number
          upload_id: string
          version: string
        }
        ComputedFields: never
        Insert: {
          bucket_id: string
          created_at?: string
          etag: string
          id?: string
          key: string
          owner_id?: string | null
          part_number: number
          size?: number
          upload_id: string
          version: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          etag?: string
          id?: string
          key?: string
          owner_id?: string | null
          part_number?: number
          size?: number
          upload_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "s3_multipart_uploads_parts_bucket_id_fkey"
            columns: ["bucket_id"]
            referencedRelation: "buckets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "s3_multipart_uploads_parts_upload_id_fkey"
            columns: ["upload_id"]
            referencedRelation: "s3_multipart_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      vector_indexes: {
        Row: {
          bucket_id: string
          created_at: string
          data_type: string
          dimension: number
          distance_metric: string
          id: string
          metadata_configuration: Json | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bucket_id: string
          created_at?: string
          data_type: string
          dimension: number
          distance_metric: string
          id?: string
          metadata_configuration?: Json | null
          name: string
          updated_at?: string
        }
        Update: {
          bucket_id?: string
          created_at?: string
          data_type?: string
          dimension?: number
          distance_metric?: string
          id?: string
          metadata_configuration?: Json | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vector_indexes_bucket_id_fkey"
            columns: ["bucket_id"]
            referencedRelation: "buckets_vectors"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      allow_any_operation: {
        Args: { expected_operations: string[] }
        Returns: boolean
      }
      allow_only_operation: {
        Args: { expected_operation: string }
        Returns: boolean
      }
      can_insert_object: {
        Args: { bucketid: string; metadata: Json; name: string; owner: string }
        Returns: undefined
      }
      extension: { Args: { name: string }; Returns: string }
      filename: { Args: { name: string }; Returns: string }
      foldername: { Args: { name: string }; Returns: string[] }
      get_common_prefix: {
        Args: { p_delimiter: string; p_key: string; p_prefix: string }
        Returns: string
      }
      get_size_by_bucket: {
        Args: { delete_markers?: string; noncurrent_versions?: string }
        Returns: {
          bucket_id: string
          size: number
        }[]
      }
      list_multipart_uploads_with_delimiter: {
        Args: {
          bucket_id: string
          delimiter_param: string
          max_keys?: number
          next_key_token?: string
          next_upload_token?: string
          prefix_param: string
          raw_prefix_param?: string
        }
        Returns: {
          created_at: string
          id: string
          key: string
        }[]
      }
      list_objects_with_delimiter: {
        Args: {
          _bucket_id: string
          delete_markers?: string
          delimiter_param: string
          max_keys?: number
          next_token?: string
          next_token_archived_at?: string
          next_token_version?: string
          noncurrent_versions?: string
          prefix_param: string
          sort_order?: string
          start_after?: string
        }
        Returns: {
          archived_at: string
          created_at: string
          id: string
          is_delete_marker: boolean
          is_versioned: boolean
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
          version: string
        }[]
      }
      operation: { Args: Record<PropertyKey, never>; Returns: string }
      search: {
        Args: {
          bucketname: string
          delete_markers?: string
          levels?: number
          limits?: number
          noncurrent_versions?: string
          offsets?: number
          prefix: string
          search?: string
          sortcolumn?: string
          sortorder?: string
        }
        Returns: {
          archived_at: string
          created_at: string
          id: string
          is_delete_marker: boolean
          is_versioned: boolean
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
          version: string
        }[]
      }
      search_by_timestamp: {
        Args: {
          delete_markers?: string
          noncurrent_versions?: string
          p_bucket_id: string
          p_level: number
          p_limit: number
          p_prefix: string
          p_sort_column: string
          p_sort_column_after: string
          p_sort_order: string
          p_start_after: string
          p_start_after_version?: string
        }
        Returns: {
          archived_at: string
          created_at: string
          id: string
          is_delete_marker: boolean
          is_versioned: boolean
          key: string
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
          version: string
        }[]
      }
      search_v2: {
        Args: {
          bucket_name: string
          delete_markers?: string
          levels?: number
          limits?: number
          noncurrent_versions?: string
          prefix: string
          sort_column?: string
          sort_column_after?: string
          sort_order?: string
          start_after?: string
          start_after_archived_at?: string
          start_after_is_continuation?: boolean
          start_after_version?: string
        }
        Returns: {
          archived_at: string
          created_at: string
          id: string
          is_delete_marker: boolean
          is_versioned: boolean
          key: string
          last_accessed_at: string
          metadata: Json
          name: string
          updated_at: string
          version: string
        }[]
      }
    }
    Enums: {
      buckettype: "STANDARD" | "ANALYTICS" | "VECTOR"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  webhooks: {
    Tables: {
      deliveries: {
        Row: {
          attempts: number
          created_at: string
          endpoint_id: string
          error: string | null
          event: Database["webhooks"]["Enums"]["event"]
          finished_at: string | null
          id: string
          next_attempt_at: string
          payload: NonNullable<Json>
          response_status: number | null
          status: Database["webhooks"]["Enums"]["delivery_status"]
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          endpoint_id: string
          error?: string | null
          event: Database["webhooks"]["Enums"]["event"]
          finished_at?: string | null
          id?: string
          next_attempt_at?: string
          payload: NonNullable<Json>
          response_status?: number | null
          status?: Database["webhooks"]["Enums"]["delivery_status"]
        }
        Update: {
          attempts?: number
          created_at?: string
          endpoint_id?: string
          error?: string | null
          event?: Database["webhooks"]["Enums"]["event"]
          finished_at?: string | null
          id?: string
          next_attempt_at?: string
          payload?: NonNullable<Json>
          response_status?: number | null
          status?: Database["webhooks"]["Enums"]["delivery_status"]
        }
        Relationships: [
          {
            foreignKeyName: "deliveries_endpoint_id_fkey"
            columns: ["endpoint_id"]
            referencedRelation: "endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      endpoints: {
        Row: {
          bearer_token: string | null
          created_at: string
          disabled_reason: string | null
          enabled: boolean
          events: Database["webhooks"]["Enums"]["event"][]
          failures: number
          format: Database["webhooks"]["Enums"]["format"]
          has_bearer: boolean | null
          header_names: string[]
          header_values: string[]
          id: string
          name: string
          signing_secret: string
          updated_at: string
          url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bearer_token?: string | null
          created_at?: string
          disabled_reason?: string | null
          enabled?: boolean
          events: Database["webhooks"]["Enums"]["event"][]
          failures?: number
          format?: Database["webhooks"]["Enums"]["format"]
          has_bearer?: never
          header_names?: string[]
          header_values?: string[]
          id?: string
          name: string
          signing_secret?: string
          updated_at?: string
          url: string
          user_id: string
        }
        Update: {
          bearer_token?: string | null
          created_at?: string
          disabled_reason?: string | null
          enabled?: boolean
          events?: Database["webhooks"]["Enums"]["event"][]
          failures?: number
          format?: Database["webhooks"]["Enums"]["format"]
          has_bearer?: never
          header_names?: string[]
          header_values?: string[]
          id?: string
          name?: string
          signing_secret?: string
          updated_at?: string
          url?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_use: { Args: { p_user: string }; Returns: boolean }
      claim_deliveries: {
        Args: { p_limit: number }
        Returns: {
          attempts: number
          bearer_token: string
          created_at: string
          event: Database["webhooks"]["Enums"]["event"]
          format: Database["webhooks"]["Enums"]["format"]
          header_names: string[]
          header_values: string[]
          id: string
          payload: Json
          signing_secret: string
          url: string
        }[]
      }
      delete_old_deliveries: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      enqueue: {
        Args: {
          p_event: Database["webhooks"]["Enums"]["event"]
          p_payload: Json
          p_user?: string
        }
        Returns: number
      }
      finish_delivery: {
        Args: {
          p_error: string
          p_id: string
          p_retry: boolean
          p_status: number
        }
        Returns: undefined
      }
      rotate_signing_secret: { Args: { p_id: string }; Returns: string }
      save_endpoint: {
        Args: {
          p_bearer_token: string
          p_enabled: boolean
          p_events: Database["webhooks"]["Enums"]["event"][]
          p_format: Database["webhooks"]["Enums"]["format"]
          p_headers: Json
          p_id: string
          p_name: string
          p_url: string
        }
        Returns: string
      }
      send_test: { Args: { p_id: string }; Returns: string }
      valid_header: { Args: { name: string; value: string }; Returns: boolean }
      valid_headers: {
        Args: { names: string[]; vals: string[] }
        Returns: boolean
      }
      valid_url: { Args: { url: string }; Returns: boolean }
    }
    Enums: {
      delivery_status: "pending" | "delivered" | "failed"
      event: "client_release" | "script_check" | "ping"
      format: "volcren" | "github_dispatch" | "text" | "discord"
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
  feedback: {
    Enums: {
      report_kind: ["bug", "feature"],
      report_status: ["open", "in_progress", "resolved", "rejected"],
      report_target: ["script", "sdk", "client", "website"],
    },
  },
  graphql_public: {
    Enums: {},
  },
  info: {
    Enums: {
      kind: ["privacy_policy", "user_tos", "scripter_tos", "community_tos"],
    },
  },
  payments: {
    Enums: {
      credit_kind: [
        "topup",
        "usage",
        "transfer",
        "refund",
        "adjustment",
        "referral",
      ],
      earning_kind: ["sale", "transfer", "withdrawal", "adjustment"],
      payment_status: ["pending", "paid", "expired", "invalid"],
      provider: ["bitcart", "stripe", "molly"],
      session_end: ["stopped", "timeout", "insufficient_credits"],
    },
  },
  profiles: {
    Enums: {
      application_status: ["pending", "approved", "rejected"],
      roles: [
        "user",
        "contributor",
        "tester",
        "scripter",
        "moderator",
        "administrator",
      ],
    },
  },
  public: {
    Enums: {},
  },
  scripts: {
    Enums: {
      category: [
        "combat",
        "boss",
        "minigame",
        "moneymaker",
        "collecting",
        "quests",
        "clues",
        "tool",
        "magic",
        "prayer",
        "mining",
        "fishing",
        "woodcutting",
        "hunter",
        "farming",
        "cooking",
        "smithing",
        "fletching",
        "firemaking",
        "herblore",
        "crafting",
        "construction",
        "agility",
        "slayer",
        "thieving",
        "runecrafting",
        "sailing",
      ],
      stage: ["prototype", "alpha", "beta", "stable", "archived"],
      type: ["premium", "free"],
      version_status: ["pending", "live", "discarded"],
    },
  },
  stats: {
    Enums: {
      achievement_kind: ["level", "drop"],
    },
  },
  storage: {
    Enums: {
      buckettype: ["STANDARD", "ANALYTICS", "VECTOR"],
    },
  },
  webhooks: {
    Enums: {
      delivery_status: ["pending", "delivered", "failed"],
      event: ["client_release", "script_check", "ping"],
      format: ["volcren", "github_dispatch", "text", "discord"],
    },
  },
} as const
