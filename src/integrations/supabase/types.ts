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
      access_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      banned_users: {
        Row: {
          banned_at: string
          banned_by: string | null
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_at?: string
          banned_by?: string | null
          reason?: string | null
          user_id: string
        }
        Update: {
          banned_at?: string
          banned_by?: string | null
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bills: {
        Row: {
          campaign_id: string
          created_at: string
          effects: NonNullable<Json>
          house_nay: number
          house_yea: number
          id: string
          override_attempted: boolean
          override_house_yea: number | null
          override_senate_yea: number | null
          potus_action: string | null
          senate_nay: number
          senate_yea: number
          sponsor: string
          sponsor_party: string | null
          status: string
          summary: string
          title: string
          topic: string
          week_proposed: number
          week_resolved: number | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          effects?: NonNullable<Json>
          house_nay?: number
          house_yea?: number
          id?: string
          override_attempted?: boolean
          override_house_yea?: number | null
          override_senate_yea?: number | null
          potus_action?: string | null
          senate_nay?: number
          senate_yea?: number
          sponsor: string
          sponsor_party?: string | null
          status?: string
          summary: string
          title: string
          topic: string
          week_proposed: number
          week_resolved?: number | null
        }
        Update: {
          campaign_id?: string
          created_at?: string
          effects?: NonNullable<Json>
          house_nay?: number
          house_yea?: number
          id?: string
          override_attempted?: boolean
          override_house_yea?: number | null
          override_senate_yea?: number | null
          potus_action?: string | null
          senate_nay?: number
          senate_yea?: number
          sponsor?: string
          sponsor_party?: string | null
          status?: string
          summary?: string
          title?: string
          topic?: string
          week_proposed?: number
          week_resolved?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "bills_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      cabinet_members: {
        Row: {
          appointable: boolean
          appointed: boolean
          approval: number
          backstory: string
          campaign_id: string
          category: string
          competence: number
          created_at: string
          department: string | null
          id: string
          last_actions: NonNullable<Json>
          member_tweets: NonNullable<Json>
          name: string
          persona: string
          reports_to: string | null
          role: string
          vacant: boolean
        }
        ComputedFields: never
        Insert: {
          appointable?: boolean
          appointed?: boolean
          approval?: number
          backstory?: string
          campaign_id: string
          category?: string
          competence?: number
          created_at?: string
          department?: string | null
          id?: string
          last_actions?: NonNullable<Json>
          member_tweets?: NonNullable<Json>
          name: string
          persona: string
          reports_to?: string | null
          role: string
          vacant?: boolean
        }
        Update: {
          appointable?: boolean
          appointed?: boolean
          approval?: number
          backstory?: string
          campaign_id?: string
          category?: string
          competence?: number
          created_at?: string
          department?: string | null
          id?: string
          last_actions?: NonNullable<Json>
          member_tweets?: NonNullable<Json>
          name?: string
          persona?: string
          reports_to?: string | null
          role?: string
          vacant?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cabinet_members_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_actions: {
        Row: {
          action_type: string
          approval_delta: number
          campaign_id: string
          cost: number
          created_at: string
          id: string
          message: string | null
          outcome: string | null
          state: string | null
          week: number
        }
        ComputedFields: never
        Insert: {
          action_type: string
          approval_delta?: number
          campaign_id: string
          cost?: number
          created_at?: string
          id?: string
          message?: string | null
          outcome?: string | null
          state?: string | null
          week: number
        }
        Update: {
          action_type?: string
          approval_delta?: number
          campaign_id?: string
          cost?: number
          created_at?: string
          id?: string
          message?: string | null
          outcome?: string | null
          state?: string | null
          week?: number
        }
        Relationships: []
      }
      campaign_memory: {
        Row: {
          campaign_id: string
          facts: NonNullable<Json>
          summary: string
          updated_at: string
          updated_week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          facts?: NonNullable<Json>
          summary?: string
          updated_at?: string
          updated_week?: number
        }
        Update: {
          campaign_id?: string
          facts?: NonNullable<Json>
          summary?: string
          updated_at?: string
          updated_week?: number
        }
        Relationships: [
          {
            foreignKeyName: "campaign_memory_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: true
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_staff: {
        Row: {
          appointed: boolean
          backstory: string
          campaign_id: string
          cost: number
          created_at: string
          effectiveness: number
          id: string
          name: string
          persona: string
          role: string
        }
        ComputedFields: never
        Insert: {
          appointed?: boolean
          backstory: string
          campaign_id: string
          cost?: number
          created_at?: string
          effectiveness?: number
          id?: string
          name: string
          persona: string
          role: string
        }
        Update: {
          appointed?: boolean
          backstory?: string
          campaign_id?: string
          cost?: number
          created_at?: string
          effectiveness?: number
          id?: string
          name?: string
          persona?: string
          role?: string
        }
        Relationships: []
      }
      campaigns: {
        Row: {
          active_events: NonNullable<Json>
          approval: number
          cabinet_archetype: string
          campaign_funds: number
          campaign_mode: boolean
          congress: NonNullable<Json>
          congress_detail: NonNullable<Json>
          country: string
          created_at: string
          current_week: number
          dept_budget: NonNullable<Json>
          dept_stats: NonNullable<Json>
          election_minigame_played: boolean
          foreign_relations: NonNullable<Json>
          game_status: string
          global_rankings: NonNullable<Json>
          home_state: string
          id: string
          last_sotu_week: number | null
          military_stats: NonNullable<Json>
          mode: string
          mods: NonNullable<Json>
          party: string
          party_stability: number
          player_name: string | null
          player_persona: string | null
          player_polling: NonNullable<Json>
          polling: NonNullable<Json>
          potus_persona: NonNullable<Json>
          preset_key: string | null
          president_name: string
          presidential_approval: number
          secretary_role: string | null
          start_year: number
          state_approval: NonNullable<Json>
          stats: NonNullable<Json>
          term_number: number
          un_ambassador: NonNullable<Json>
          updated_at: string
          user_id: string
          values_positions: NonNullable<Json>
          weekly_agenda: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active_events?: NonNullable<Json>
          approval?: number
          cabinet_archetype?: string
          campaign_funds?: number
          campaign_mode?: boolean
          congress?: NonNullable<Json>
          congress_detail?: NonNullable<Json>
          country?: string
          created_at?: string
          current_week?: number
          dept_budget?: NonNullable<Json>
          dept_stats?: NonNullable<Json>
          election_minigame_played?: boolean
          foreign_relations?: NonNullable<Json>
          game_status?: string
          global_rankings?: NonNullable<Json>
          home_state: string
          id?: string
          last_sotu_week?: number | null
          military_stats?: NonNullable<Json>
          mode?: string
          mods?: NonNullable<Json>
          party: string
          party_stability?: number
          player_name?: string | null
          player_persona?: string | null
          player_polling?: NonNullable<Json>
          polling?: NonNullable<Json>
          potus_persona?: NonNullable<Json>
          preset_key?: string | null
          president_name: string
          presidential_approval?: number
          secretary_role?: string | null
          start_year?: number
          state_approval?: NonNullable<Json>
          stats?: NonNullable<Json>
          term_number?: number
          un_ambassador?: NonNullable<Json>
          updated_at?: string
          user_id: string
          values_positions?: NonNullable<Json>
          weekly_agenda?: NonNullable<Json>
        }
        Update: {
          active_events?: NonNullable<Json>
          approval?: number
          cabinet_archetype?: string
          campaign_funds?: number
          campaign_mode?: boolean
          congress?: NonNullable<Json>
          congress_detail?: NonNullable<Json>
          country?: string
          created_at?: string
          current_week?: number
          dept_budget?: NonNullable<Json>
          dept_stats?: NonNullable<Json>
          election_minigame_played?: boolean
          foreign_relations?: NonNullable<Json>
          game_status?: string
          global_rankings?: NonNullable<Json>
          home_state?: string
          id?: string
          last_sotu_week?: number | null
          military_stats?: NonNullable<Json>
          mode?: string
          mods?: NonNullable<Json>
          party?: string
          party_stability?: number
          player_name?: string | null
          player_persona?: string | null
          player_polling?: NonNullable<Json>
          polling?: NonNullable<Json>
          potus_persona?: NonNullable<Json>
          preset_key?: string | null
          president_name?: string
          presidential_approval?: number
          secretary_role?: string | null
          start_year?: number
          state_approval?: NonNullable<Json>
          stats?: NonNullable<Json>
          term_number?: number
          un_ambassador?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          values_positions?: NonNullable<Json>
          weekly_agenda?: NonNullable<Json>
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          cabinet_member_id: string | null
          campaign_id: string
          content: string
          created_at: string
          id: string
          role: string
          scope: string | null
          sender_name: string | null
          sender_role: string | null
          world_actor_id: string | null
        }
        ComputedFields: never
        Insert: {
          cabinet_member_id?: string | null
          campaign_id: string
          content: string
          created_at?: string
          id?: string
          role: string
          scope?: string | null
          sender_name?: string | null
          sender_role?: string | null
          world_actor_id?: string | null
        }
        Update: {
          cabinet_member_id?: string | null
          campaign_id?: string
          content?: string
          created_at?: string
          id?: string
          role?: string
          scope?: string | null
          sender_name?: string | null
          sender_role?: string | null
          world_actor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_cabinet_member_id_fkey"
            columns: ["cabinet_member_id"]
            isOneToOne: false
            referencedRelation: "cabinet_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      conflict_events: {
        Row: {
          campaign_id: string
          conflict_id: string
          created_at: string
          deployed_delta: NonNullable<Json>
          description: string
          enemy_casualties: number
          enemy_delta: NonNullable<Json>
          id: string
          kind: string
          status: string
          title: string
          us_casualties: number
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          conflict_id: string
          created_at?: string
          deployed_delta?: NonNullable<Json>
          description?: string
          enemy_casualties?: number
          enemy_delta?: NonNullable<Json>
          id?: string
          kind: string
          status?: string
          title: string
          us_casualties?: number
          week: number
        }
        Update: {
          campaign_id?: string
          conflict_id?: string
          created_at?: string
          deployed_delta?: NonNullable<Json>
          description?: string
          enemy_casualties?: number
          enemy_delta?: NonNullable<Json>
          id?: string
          kind?: string
          status?: string
          title?: string
          us_casualties?: number
          week?: number
        }
        Relationships: []
      }
      conflicts: {
        Row: {
          allies: NonNullable<Json>
          campaign_id: string
          civilian_casualties: number
          created_at: string
          ended_week: number | null
          enemy: string
          enemy_allies: NonNullable<Json>
          enemy_casualties: number
          enemy_forces: NonNullable<Json>
          enemy_kind: string
          escalation: number
          id: string
          objective: string | null
          public_support: number
          started_week: number
          status: string
          summary: string | null
          theater: string | null
          updated_at: string
          us_casualties: number
          us_deployed: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          allies?: NonNullable<Json>
          campaign_id: string
          civilian_casualties?: number
          created_at?: string
          ended_week?: number | null
          enemy: string
          enemy_allies?: NonNullable<Json>
          enemy_casualties?: number
          enemy_forces?: NonNullable<Json>
          enemy_kind?: string
          escalation?: number
          id?: string
          objective?: string | null
          public_support?: number
          started_week: number
          status?: string
          summary?: string | null
          theater?: string | null
          updated_at?: string
          us_casualties?: number
          us_deployed?: NonNullable<Json>
        }
        Update: {
          allies?: NonNullable<Json>
          campaign_id?: string
          civilian_casualties?: number
          created_at?: string
          ended_week?: number | null
          enemy?: string
          enemy_allies?: NonNullable<Json>
          enemy_casualties?: number
          enemy_forces?: NonNullable<Json>
          enemy_kind?: string
          escalation?: number
          id?: string
          objective?: string | null
          public_support?: number
          started_week?: number
          status?: string
          summary?: string | null
          theater?: string | null
          updated_at?: string
          us_casualties?: number
          us_deployed?: NonNullable<Json>
        }
        Relationships: []
      }
      country_military: {
        Row: {
          casualties_total: number
          country: string
          last_war_week: number | null
          stockpile: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          casualties_total?: number
          country: string
          last_war_week?: number | null
          stockpile?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          casualties_total?: number
          country?: string
          last_war_week?: number | null
          stockpile?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      decisions: {
        Row: {
          campaign_id: string
          created_at: string
          details: string | null
          id: string
          kind: string
          payload: NonNullable<Json>
          title: string
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          details?: string | null
          id?: string
          kind: string
          payload?: NonNullable<Json>
          title: string
          week: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          details?: string | null
          id?: string
          kind?: string
          payload?: NonNullable<Json>
          title?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "decisions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      dept_actions: {
        Row: {
          action_type: string
          approval_delta: number
          campaign_id: string
          created_at: string
          department: string
          details: string | null
          id: string
          outcome: string | null
          payload: NonNullable<Json>
          presidential_delta: number
          stat_impact: NonNullable<Json>
          title: string
          week: number
        }
        ComputedFields: never
        Insert: {
          action_type: string
          approval_delta?: number
          campaign_id: string
          created_at?: string
          department: string
          details?: string | null
          id?: string
          outcome?: string | null
          payload?: NonNullable<Json>
          presidential_delta?: number
          stat_impact?: NonNullable<Json>
          title: string
          week: number
        }
        Update: {
          action_type?: string
          approval_delta?: number
          campaign_id?: string
          created_at?: string
          department?: string
          details?: string | null
          id?: string
          outcome?: string | null
          payload?: NonNullable<Json>
          presidential_delta?: number
          stat_impact?: NonNullable<Json>
          title?: string
          week?: number
        }
        Relationships: []
      }
      elections: {
        Row: {
          campaign_id: string
          created_at: string
          electoral_votes: number | null
          headlines: NonNullable<Json>
          house_seats: NonNullable<Json>
          id: string
          kind: string
          opponent_name: string | null
          opponent_party: string | null
          popular_vote_pct: number | null
          potus_won: boolean | null
          senate_seats: NonNullable<Json>
          state_results: NonNullable<Json>
          summary: string | null
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          electoral_votes?: number | null
          headlines?: NonNullable<Json>
          house_seats?: NonNullable<Json>
          id?: string
          kind: string
          opponent_name?: string | null
          opponent_party?: string | null
          popular_vote_pct?: number | null
          potus_won?: boolean | null
          senate_seats?: NonNullable<Json>
          state_results?: NonNullable<Json>
          summary?: string | null
          week: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          electoral_votes?: number | null
          headlines?: NonNullable<Json>
          house_seats?: NonNullable<Json>
          id?: string
          kind?: string
          opponent_name?: string | null
          opponent_party?: string | null
          popular_vote_pct?: number | null
          potus_won?: boolean | null
          senate_seats?: NonNullable<Json>
          state_results?: NonNullable<Json>
          summary?: string | null
          week?: number
        }
        Relationships: []
      }
      event_responses: {
        Row: {
          campaign_id: string
          created_at: string
          event_title: string
          id: string
          outcome: string | null
          outcome_detail: string | null
          response_text: string
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          event_title: string
          id?: string
          outcome?: string | null
          outcome_detail?: string | null
          response_text: string
          week: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          event_title?: string
          id?: string
          outcome?: string | null
          outcome_detail?: string | null
          response_text?: string
          week?: number
        }
        Relationships: []
      }
      group_chat_members: {
        Row: {
          created_at: string
          group_chat_id: string
          id: string
          member_id: string
          member_kind: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_chat_id: string
          id?: string
          member_id: string
          member_kind: string
        }
        Update: {
          created_at?: string
          group_chat_id?: string
          id?: string
          member_id?: string
          member_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_members_group_chat_id_fkey"
            columns: ["group_chat_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chats: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          name: string
          scope: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          name: string
          scope?: string
          user_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          name?: string
          scope?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chats_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      inbox_messages: {
        Row: {
          body: string
          campaign_id: string
          created_at: string
          id: string
          read: boolean
          related_event_title: string | null
          sender_id: string
          sender_kind: string
          sender_name: string
          sender_role: string
          subject: string
          urgency: string
          week: number
        }
        ComputedFields: never
        Insert: {
          body: string
          campaign_id: string
          created_at?: string
          id?: string
          read?: boolean
          related_event_title?: string | null
          sender_id: string
          sender_kind: string
          sender_name: string
          sender_role: string
          subject: string
          urgency?: string
          week: number
        }
        Update: {
          body?: string
          campaign_id?: string
          created_at?: string
          id?: string
          read?: boolean
          related_event_title?: string | null
          sender_id?: string
          sender_kind?: string
          sender_name?: string
          sender_role?: string
          subject?: string
          urgency?: string
          week?: number
        }
        Relationships: []
      }
      lobbies: {
        Row: {
          campaign_id: string
          created_at: string
          history: NonNullable<Json>
          id: string
          ideology: NonNullable<Json>
          key: string
          last_effect: NonNullable<Json>
          name: string
          short_desc: string | null
          stance: string
          standing: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          history?: NonNullable<Json>
          id?: string
          ideology?: NonNullable<Json>
          key: string
          last_effect?: NonNullable<Json>
          name: string
          short_desc?: string | null
          stance?: string
          standing?: number
          updated_at?: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          history?: NonNullable<Json>
          id?: string
          ideology?: NonNullable<Json>
          key?: string
          last_effect?: NonNullable<Json>
          name?: string
          short_desc?: string | null
          stance?: string
          standing?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lobbies_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      military_actions: {
        Row: {
          action_type: string
          campaign_id: string
          created_at: string
          id: string
          objective: string
          outcome: string | null
          status: string
          target: string
          week: number
        }
        ComputedFields: never
        Insert: {
          action_type: string
          campaign_id: string
          created_at?: string
          id?: string
          objective: string
          outcome?: string | null
          status?: string
          target: string
          week: number
        }
        Update: {
          action_type?: string
          campaign_id?: string
          created_at?: string
          id?: string
          objective?: string
          outcome?: string | null
          status?: string
          target?: string
          week?: number
        }
        Relationships: []
      }
      potus_agendas: {
        Row: {
          campaign_id: string
          compliance_score: number | null
          created_at: string
          directive: string
          id: string
          potus_reaction: string | null
          presidential_delta: number
          priorities: NonNullable<Json>
          tone: string | null
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          compliance_score?: number | null
          created_at?: string
          directive: string
          id?: string
          potus_reaction?: string | null
          presidential_delta?: number
          priorities?: NonNullable<Json>
          tone?: string | null
          week: number
        }
        Update: {
          campaign_id?: string
          compliance_score?: number | null
          created_at?: string
          directive?: string
          id?: string
          potus_reaction?: string | null
          presidential_delta?: number
          priorities?: NonNullable<Json>
          tone?: string | null
          week?: number
        }
        Relationships: []
      }
      premium_users: {
        Row: {
          expires_at: string | null
          granted_at: string
          granted_by: string | null
          source: string
          tier: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          source?: string
          tier?: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          source?: string
          tier?: string
          user_id?: string
        }
        Relationships: []
      }
      replacement_pool: {
        Row: {
          backstory: string
          campaign_id: string
          created_at: string
          expected_approval: number
          id: string
          ideology: string | null
          name: string
          persona: string
          role: string
          term_number: number
          used: boolean
        }
        ComputedFields: never
        Insert: {
          backstory: string
          campaign_id: string
          created_at?: string
          expected_approval?: number
          id?: string
          ideology?: string | null
          name: string
          persona: string
          role: string
          term_number?: number
          used?: boolean
        }
        Update: {
          backstory?: string
          campaign_id?: string
          created_at?: string
          expected_approval?: number
          id?: string
          ideology?: string | null
          name?: string
          persona?: string
          role?: string
          term_number?: number
          used?: boolean
        }
        Relationships: []
      }
      situation_reports: {
        Row: {
          campaign_id: string
          created_at: string
          hotspots: NonNullable<Json>
          id: string
          intel_briefs: NonNullable<Json>
          recommended_actions: NonNullable<Json>
          summary: string
          threat_level: string
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          hotspots?: NonNullable<Json>
          id?: string
          intel_briefs?: NonNullable<Json>
          recommended_actions?: NonNullable<Json>
          summary: string
          threat_level?: string
          week: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          hotspots?: NonNullable<Json>
          id?: string
          intel_briefs?: NonNullable<Json>
          recommended_actions?: NonNullable<Json>
          summary?: string
          threat_level?: string
          week?: number
        }
        Relationships: []
      }
      tweets: {
        Row: {
          author_handle: string
          author_name: string
          author_type: string
          campaign_id: string
          content: string
          created_at: string
          id: string
          likes: number
          reply_to: string | null
          retweets: number
          verified_kind: string | null
          week: number
          x_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          author_handle: string
          author_name: string
          author_type: string
          campaign_id: string
          content: string
          created_at?: string
          id?: string
          likes?: number
          reply_to?: string | null
          retweets?: number
          verified_kind?: string | null
          week: number
          x_user_id?: string | null
        }
        Update: {
          author_handle?: string
          author_name?: string
          author_type?: string
          campaign_id?: string
          content?: string
          created_at?: string
          id?: string
          likes?: number
          reply_to?: string | null
          retweets?: number
          verified_kind?: string | null
          week?: number
          x_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tweets_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tweets_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "tweets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tweets_x_user_id_fkey"
            columns: ["x_user_id"]
            isOneToOne: false
            referencedRelation: "x_users"
            referencedColumns: ["id"]
          },
        ]
      }
      un_resolutions: {
        Row: {
          body: string
          campaign_id: string
          created_at: string
          description: string
          id: string
          player_vote: string | null
          result_summary: string | null
          sponsor: string
          sponsor_is_player: boolean
          status: string
          title: string
          week: number
        }
        ComputedFields: never
        Insert: {
          body?: string
          campaign_id: string
          created_at?: string
          description: string
          id?: string
          player_vote?: string | null
          result_summary?: string | null
          sponsor: string
          sponsor_is_player?: boolean
          status?: string
          title: string
          week: number
        }
        Update: {
          body?: string
          campaign_id?: string
          created_at?: string
          description?: string
          id?: string
          player_vote?: string | null
          result_summary?: string | null
          sponsor?: string
          sponsor_is_player?: boolean
          status?: string
          title?: string
          week?: number
        }
        Relationships: []
      }
      un_votes: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          is_p5: boolean
          resolution_id: string
          vote: string
          voter_country: string | null
          voter_name: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          is_p5?: boolean
          resolution_id: string
          vote: string
          voter_country?: string | null
          voter_name: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          is_p5?: boolean
          resolution_id?: string
          vote?: string
          voter_country?: string | null
          voter_name?: string
        }
        Relationships: []
      }
      user_credits: {
        Row: {
          extra_week_credits: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          extra_week_credits?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          extra_week_credits?: number
          updated_at?: string
          user_id?: string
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
      week_advance_log: {
        Row: {
          advanced_at: string
          campaign_id: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          advanced_at?: string
          campaign_id: string
          id?: string
          user_id: string
        }
        Update: {
          advanced_at?: string
          campaign_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      week_results: {
        Row: {
          campaign_id: string
          created_at: string
          events: NonNullable<Json>
          global_reactions: NonNullable<Json>
          headlines: NonNullable<Json>
          id: string
          military_outcomes: NonNullable<Json>
          narrative_recap: string | null
          papers_brief: NonNullable<Json>
          score: number
          stat_deltas: NonNullable<Json>
          state_approval: NonNullable<Json>
          summary: string
          voter_comments: NonNullable<Json>
          week: number
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          events?: NonNullable<Json>
          global_reactions?: NonNullable<Json>
          headlines?: NonNullable<Json>
          id?: string
          military_outcomes?: NonNullable<Json>
          narrative_recap?: string | null
          papers_brief?: NonNullable<Json>
          score: number
          stat_deltas?: NonNullable<Json>
          state_approval?: NonNullable<Json>
          summary: string
          voter_comments?: NonNullable<Json>
          week: number
        }
        Update: {
          campaign_id?: string
          created_at?: string
          events?: NonNullable<Json>
          global_reactions?: NonNullable<Json>
          headlines?: NonNullable<Json>
          id?: string
          military_outcomes?: NonNullable<Json>
          narrative_recap?: string | null
          papers_brief?: NonNullable<Json>
          score?: number
          stat_deltas?: NonNullable<Json>
          state_approval?: NonNullable<Json>
          summary?: string
          voter_comments?: NonNullable<Json>
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "week_results_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      world_actors: {
        Row: {
          campaign_id: string
          country: string | null
          created_at: string
          id: string
          is_key: boolean
          kind: string
          name: string
          persona: string
          relation: number
          stance: string
          title: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          country?: string | null
          created_at?: string
          id?: string
          is_key?: boolean
          kind: string
          name: string
          persona?: string
          relation?: number
          stance?: string
          title: string
        }
        Update: {
          campaign_id?: string
          country?: string | null
          created_at?: string
          id?: string
          is_key?: boolean
          kind?: string
          name?: string
          persona?: string
          relation?: number
          stance?: string
          title?: string
        }
        Relationships: []
      }
      x_users: {
        Row: {
          bio: string
          cabinet_member_id: string | null
          campaign_id: string
          created_at: string
          display_name: string
          follower_count: number
          following_count: number
          handle: string
          id: string
          is_followed_by_potus: boolean
          joined_year: number
          persona: string
          ref_kind: string
          verified_kind: string
        }
        ComputedFields: never
        Insert: {
          bio?: string
          cabinet_member_id?: string | null
          campaign_id: string
          created_at?: string
          display_name: string
          follower_count?: number
          following_count?: number
          handle: string
          id?: string
          is_followed_by_potus?: boolean
          joined_year?: number
          persona?: string
          ref_kind?: string
          verified_kind?: string
        }
        Update: {
          bio?: string
          cabinet_member_id?: string | null
          campaign_id?: string
          created_at?: string
          display_name?: string
          follower_count?: number
          following_count?: number
          handle?: string
          id?: string
          is_followed_by_potus?: boolean
          joined_year?: number
          persona?: string
          ref_kind?: string
          verified_kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "x_users_cabinet_member_id_fkey"
            columns: ["cabinet_member_id"]
            isOneToOne: false
            referencedRelation: "cabinet_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "x_users_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_access_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      admin_grant_premium: { Args: { _user_id: string }; Returns: undefined }
      admin_grant_ultimate: { Args: { _user_id: string }; Returns: undefined }
      admin_grant_weeks: {
        Args: { _amount: number; _user_id: string }
        Returns: undefined
      }
      admin_list_access_codes: {
        Args: Record<PropertyKey, never>
        Returns: {
          code: string
          created_at: string
          used_at: string
          used_by_email: string
        }[]
      }
      admin_list_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          campaign_count: number
          created_at: string
          email: string
          is_admin: boolean
          is_banned: boolean
          is_owner: boolean
          is_ultimate: boolean
          last_sign_in_at: string
          user_id: string
        }[]
      }
      admin_revoke_premium: { Args: { _user_id: string }; Returns: undefined }
      admin_revoke_ultimate: { Args: { _user_id: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_banned: { Args: { _user_id: string }; Returns: boolean }
      is_owner: { Args: { _user_id: string }; Returns: boolean }
      is_premium: { Args: { _user_id: string }; Returns: boolean }
      is_ultimate: { Args: { _user_id: string }; Returns: boolean }
      owner_grant_admin: { Args: { _user_id: string }; Returns: undefined }
      owner_revoke_admin: { Args: { _user_id: string }; Returns: undefined }
      redeem_access_code: { Args: { _code: string }; Returns: boolean }
      submit_cabinet_work: {
        Args: {
          _allocation: Json
          _campaign_id: string
          _memo: string
          _target_id?: string
          _week: number
          _work_id: string
        }
        Returns: Json
      }
      try_consume_week_advance: {
        Args: { _campaign_id: string }
        Returns: Json
      }
      validate_access_code: { Args: { _code: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
