// Generated from the migrated PostgreSQL catalog. See docs/database.md to regenerate.
export type Database = {
  public: {
    Tables: {
      position_history: {
        Row: {
          id: string
          trip_id: string
          location: unknown
          recorded_at: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          trip_id: string
          location: unknown
          recorded_at: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          trip_id?: string
          location?: unknown
          recorded_at?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          display_name: string
          preferred_language: string
          role: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          display_name: string
          preferred_language?: string
          role?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          preferred_language?: string
          role?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      drivers: {
        Row: { id: string; status: string; created_at: string; updated_at: string }
        Insert: { id: string; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: string; status?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      driver_assignments: {
        Row: {
          id: string
          driver_id: string
          vehicle_id: string
          route_id: string
          valid_from: string
          valid_until: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          driver_id: string
          vehicle_id: string
          route_id: string
          valid_from?: string
          valid_until?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          driver_id?: string
          vehicle_id?: string
          route_id?: string
          valid_from?: string
          valid_until?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      trips: {
        Row: {
          id: string
          assignment_id: string
          vehicle_id: string
          driver_id: string
          calendar_id: string | null
          started_at: string
          ended_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          assignment_id: string
          vehicle_id: string
          driver_id: string
          calendar_id?: string | null
          started_at?: string
          ended_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          assignment_id?: string
          vehicle_id?: string
          driver_id?: string
          calendar_id?: string | null
          started_at?: string
          ended_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          id: string
          actor_id: string | null
          operation: string
          resource: string
          resource_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          actor_id?: string | null
          operation: string
          resource: string
          resource_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          actor_id?: string | null
          operation?: string
          resource?: string
          resource_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      transport_operators: {
        Row: { id: string; name: string; created_at: string; updated_at: string }
        Insert: { id?: string; name: string; created_at?: string; updated_at?: string }
        Update: { id?: string; name?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      routes: {
        Row: {
          id: string
          operator_id: string
          city_id: string
          number: string
          name_ar: string
          name_fr: string
          name_en: string
          origin: string
          destination: string
          direction: string
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          operator_id: string
          city_id: string
          number: string
          name_ar: string
          name_fr: string
          name_en: string
          origin: string
          destination: string
          direction: string
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          operator_id?: string
          city_id?: string
          number?: string
          name_ar?: string
          name_fr?: string
          name_en?: string
          origin?: string
          destination?: string
          direction?: string
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      route_stops: {
        Row: {
          id: string
          route_id: string
          stop_id: string
          position: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          route_id: string
          stop_id: string
          position: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          route_id?: string
          stop_id?: string
          position?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      live_positions: {
        Row: {
          vehicle_id: string
          route_id: string
          trip_id: string
          latitude: number
          longitude: number
          heading: number | null
          speed_kmh: number | null
          accuracy_m: number
          recorded_at: string
          source: string
          created_at: string
          updated_at: string
        }
        Insert: {
          vehicle_id: string
          route_id: string
          trip_id: string
          latitude: number
          longitude: number
          heading?: number | null
          speed_kmh?: number | null
          accuracy_m: number
          recorded_at: string
          source: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          vehicle_id?: string
          route_id?: string
          trip_id?: string
          latitude?: number
          longitude?: number
          heading?: number | null
          speed_kmh?: number | null
          accuracy_m?: number
          recorded_at?: string
          source?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      vehicles: {
        Row: {
          id: string
          operator_id: string
          code: string
          kind: string
          active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          operator_id: string
          code: string
          kind?: string
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          operator_id?: string
          code?: string
          kind?: string
          active?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          id: string
          user_id: string
          stop_id: string | null
          route_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          stop_id?: string | null
          route_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          stop_id?: string | null
          route_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      stops: {
        Row: {
          id: string
          city_id: string
          name_ar: string
          name_fr: string
          name_en: string
          location: unknown
          accessible: boolean | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          city_id: string
          name_ar: string
          name_fr: string
          name_en: string
          location: unknown
          accessible?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          city_id?: string
          name_ar?: string
          name_fr?: string
          name_en?: string
          location?: unknown
          accessible?: boolean | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          message: string
          read_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          message: string
          read_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          message?: string
          read_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      service_calendars: {
        Row: {
          id: string
          from_date: string
          to_date: string
          weekdays: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          from_date: string
          to_date: string
          weekdays: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          from_date?: string
          to_date?: string
          weekdays?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          id: string
          user_id: string | null
          body: string
          resolved: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string | null
          body: string
          resolved?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string | null
          body?: string
          resolved?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      route_shapes: {
        Row: { id: string; route_id: string; path: unknown; created_at: string; updated_at: string }
        Insert: {
          id?: string
          route_id: string
          path: unknown
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          route_id?: string
          path?: unknown
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      cities: {
        Row: {
          id: string
          name_ar: string
          name_fr: string
          name_en: string
          center: unknown
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name_ar: string
          name_fr: string
          name_en: string
          center: unknown
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name_ar?: string
          name_fr?: string
          name_en?: string
          center?: unknown
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      route_lines: {
        Row: { route_id: string | null; shape: string | null }
        Insert: { route_id?: string | null; shape?: string | null }
        Update: { route_id?: string | null; shape?: string | null }
        Relationships: []
      }
      station_points: {
        Row: {
          id: string | null
          city_id: string | null
          name_ar: string | null
          name_fr: string | null
          name_en: string | null
          accessible: boolean | null
          longitude: number | null
          latitude: number | null
        }
        Insert: {
          id?: string | null
          city_id?: string | null
          name_ar?: string | null
          name_fr?: string | null
          name_en?: string | null
          accessible?: boolean | null
          longitude?: number | null
          latitude?: number | null
        }
        Update: {
          id?: string | null
          city_id?: string | null
          name_ar?: string | null
          name_fr?: string | null
          name_en?: string | null
          accessible?: boolean | null
          longitude?: number | null
          latitude?: number | null
        }
        Relationships: []
      }
    }
    Functions: { remove_my_account: { Args: Record<never, never>; Returns: undefined } }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}
