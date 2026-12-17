export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      audit_logs: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          operation: string
          resource: string
          resource_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          operation: string
          resource: string
          resource_id?: string | null
          updated_at?: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          operation?: string
          resource?: string
          resource_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_id_fkey'
            columns: ['actor_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      cities: {
        Row: {
          center: unknown
          created_at: string
          id: string
          name_ar: string
          name_en: string
          name_fr: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          center: unknown
          created_at?: string
          id?: string
          name_ar: string
          name_en: string
          name_fr: string
          updated_at?: string
        }
        Update: {
          center?: unknown
          created_at?: string
          id?: string
          name_ar?: string
          name_en?: string
          name_fr?: string
          updated_at?: string
        }
        Relationships: []
      }
      driver_assignments: {
        Row: {
          created_at: string
          driver_id: string
          id: string
          route_id: string
          updated_at: string
          valid_from: string
          valid_until: string | null
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          driver_id: string
          id?: string
          route_id: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
          vehicle_id: string
        }
        Update: {
          created_at?: string
          driver_id?: string
          id?: string
          route_id?: string
          updated_at?: string
          valid_from?: string
          valid_until?: string | null
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'driver_assignments_driver_id_fkey'
            columns: ['driver_id']
            isOneToOne: false
            referencedRelation: 'drivers'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'driver_assignments_route_id_fkey'
            columns: ['route_id']
            isOneToOne: false
            referencedRelation: 'routes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'driver_assignments_vehicle_id_fkey'
            columns: ['vehicle_id']
            isOneToOne: false
            referencedRelation: 'vehicles'
            referencedColumns: ['id']
          },
        ]
      }
      drivers: {
        Row: {
          created_at: string
          id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'drivers_id_fkey'
            columns: ['id']
            isOneToOne: true
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          route_id: string | null
          stop_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          route_id?: string | null
          stop_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          route_id?: string | null
          stop_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'favorites_route_id_fkey'
            columns: ['route_id']
            isOneToOne: false
            referencedRelation: 'routes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'favorites_stop_id_fkey'
            columns: ['stop_id']
            isOneToOne: false
            referencedRelation: 'station_points'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'favorites_stop_id_fkey'
            columns: ['stop_id']
            isOneToOne: false
            referencedRelation: 'stops'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'favorites_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      live_positions: {
        Row: {
          accuracy_m: number
          created_at: string
          heading: number | null
          latitude: number
          longitude: number
          recorded_at: string
          route_id: string
          source: string
          recent_speed: number | null
          along_m: number | null
          speed_kmh: number | null
          trip_id: string
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m: number
          created_at?: string
          heading?: number | null
          latitude: number
          longitude: number
          recorded_at: string
          route_id: string
          source: string
          recent_speed?: number | null
          along_m?: number | null
          speed_kmh?: number | null
          trip_id: string
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          accuracy_m?: number
          created_at?: string
          heading?: number | null
          latitude?: number
          longitude?: number
          recorded_at?: string
          route_id?: string
          source?: string
          recent_speed?: number | null
          along_m?: number | null
          speed_kmh?: number | null
          trip_id?: string
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'live_positions_route_id_fkey'
            columns: ['route_id']
            isOneToOne: false
            referencedRelation: 'routes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'live_positions_trip_id_vehicle_id_fkey'
            columns: ['trip_id', 'vehicle_id']
            isOneToOne: false
            referencedRelation: 'trips'
            referencedColumns: ['id', 'vehicle_id']
          },
          {
            foreignKeyName: 'live_positions_vehicle_id_fkey'
            columns: ['vehicle_id']
            isOneToOne: true
            referencedRelation: 'vehicles'
            referencedColumns: ['id']
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          message: string
          read_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          read_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          read_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      position_history: {
        Row: {
          created_at: string
          id: string
          location: unknown
          recorded_at: string
          trip_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location: unknown
          recorded_at: string
          trip_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          location?: unknown
          recorded_at?: string
          trip_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'position_history_trip_id_fkey'
            columns: ['trip_id']
            isOneToOne: false
            referencedRelation: 'trips'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          preferred_language: string
          role: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id: string
          preferred_language?: string
          role?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          preferred_language?: string
          role?: string
          updated_at?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          body: string
          created_at: string
          id: string
          resolved: boolean
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          resolved?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          resolved?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'reports_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      route_shapes: {
        Row: {
          created_at: string
          id: string
          path: unknown
          route_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          path: unknown
          route_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          path?: unknown
          route_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'route_shapes_route_id_fkey'
            columns: ['route_id']
            isOneToOne: true
            referencedRelation: 'routes'
            referencedColumns: ['id']
          },
        ]
      }
      route_stops: {
        Row: {
          created_at: string
          id: string
          position: number
          route_id: string
          stop_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          position: number
          route_id: string
          stop_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          route_id?: string
          stop_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'route_stops_route_id_fkey'
            columns: ['route_id']
            isOneToOne: false
            referencedRelation: 'routes'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'route_stops_stop_id_fkey'
            columns: ['stop_id']
            isOneToOne: false
            referencedRelation: 'station_points'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'route_stops_stop_id_fkey'
            columns: ['stop_id']
            isOneToOne: false
            referencedRelation: 'stops'
            referencedColumns: ['id']
          },
        ]
      }
      routes: {
        Row: {
          active: boolean
          city_id: string
          created_at: string
          destination: string
          direction: string
          id: string
          name_ar: string
          name_en: string
          name_fr: string
          number: string
          operator_id: string
          origin: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          city_id: string
          created_at?: string
          destination: string
          direction: string
          id?: string
          name_ar: string
          name_en: string
          name_fr: string
          number: string
          operator_id: string
          origin: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          city_id?: string
          created_at?: string
          destination?: string
          direction?: string
          id?: string
          name_ar?: string
          name_en?: string
          name_fr?: string
          number?: string
          operator_id?: string
          origin?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'routes_city_id_fkey'
            columns: ['city_id']
            isOneToOne: false
            referencedRelation: 'cities'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'routes_operator_id_fkey'
            columns: ['operator_id']
            isOneToOne: false
            referencedRelation: 'transport_operators'
            referencedColumns: ['id']
          },
        ]
      }
      service_calendars: {
        Row: {
          created_at: string
          from_date: string
          id: string
          to_date: string
          updated_at: string
          weekdays: unknown
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_date: string
          id?: string
          to_date: string
          updated_at?: string
          weekdays: unknown
        }
        Update: {
          created_at?: string
          from_date?: string
          id?: string
          to_date?: string
          updated_at?: string
          weekdays?: unknown
        }
        Relationships: []
      }
      stops: {
        Row: {
          accessible: boolean | null
          city_id: string
          created_at: string
          id: string
          location: unknown
          name_ar: string
          name_en: string
          name_fr: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessible?: boolean | null
          city_id: string
          created_at?: string
          id?: string
          location: unknown
          name_ar: string
          name_en: string
          name_fr: string
          updated_at?: string
        }
        Update: {
          accessible?: boolean | null
          city_id?: string
          created_at?: string
          id?: string
          location?: unknown
          name_ar?: string
          name_en?: string
          name_fr?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'stops_city_id_fkey'
            columns: ['city_id']
            isOneToOne: false
            referencedRelation: 'cities'
            referencedColumns: ['id']
          },
        ]
      }
      transport_operators: {
        Row: {
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      trips: {
        Row: {
          assignment_id: string
          calendar_id: string | null
          created_at: string
          driver_id: string
          ended_at: string | null
          id: string
          started_at: string
          updated_at: string
          vehicle_id: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          calendar_id?: string | null
          created_at?: string
          driver_id: string
          ended_at?: string | null
          id?: string
          started_at?: string
          updated_at?: string
          vehicle_id: string
        }
        Update: {
          assignment_id?: string
          calendar_id?: string | null
          created_at?: string
          driver_id?: string
          ended_at?: string | null
          id?: string
          started_at?: string
          updated_at?: string
          vehicle_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'trips_assignment_id_vehicle_id_driver_id_fkey'
            columns: ['assignment_id', 'vehicle_id', 'driver_id']
            isOneToOne: false
            referencedRelation: 'driver_assignments'
            referencedColumns: ['id', 'vehicle_id', 'driver_id']
          },
          {
            foreignKeyName: 'trips_calendar_id_fkey'
            columns: ['calendar_id']
            isOneToOne: false
            referencedRelation: 'service_calendars'
            referencedColumns: ['id']
          },
        ]
      }
      vehicles: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          kind: string
          operator_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          kind?: string
          operator_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          kind?: string
          operator_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'vehicles_operator_id_fkey'
            columns: ['operator_id']
            isOneToOne: false
            referencedRelation: 'transport_operators'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      city_points: { Row: {id:string; name_ar:string; name_fr:string; name_en:string; longitude:number; latitude:number}; Relationships: [] }
      route_lines: {
        Row: {
          route_id: string
          shape: Json | null
        }
        ComputedFields: never
        Insert: {
          route_id?: string | null
          shape?: never
        }
        Update: {
          route_id?: string | null
          shape?: never
        }
        Relationships: [
          {
            foreignKeyName: 'route_shapes_route_id_fkey'
            columns: ['route_id']
            isOneToOne: true
            referencedRelation: 'routes'
            referencedColumns: ['id']
          },
        ]
      }
      station_points: {
        Row: {
          accessible: boolean | null
          city_id: string
          id: string
          latitude: number | null
          longitude: number | null
          name_ar: string
          name_en: string
          name_fr: string
        }
        ComputedFields: never
        Insert: {
          accessible?: boolean | null
          city_id?: string | null
          id?: string | null
          latitude?: never
          longitude?: never
          name_ar?: string | null
          name_en?: string | null
          name_fr?: string | null
        }
        Update: {
          accessible?: boolean | null
          city_id?: string | null
          id?: string | null
          latitude?: never
          longitude?: never
          name_ar?: string | null
          name_en?: string | null
          name_fr?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'stops_city_id_fkey'
            columns: ['city_id']
            isOneToOne: false
            referencedRelation: 'cities'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Functions: {
      manage_transit: { Args: {kind:string; fields:Json}; Returns:string }
      bus_directory: { Args: {city:string}; Returns: {id:string; name:string; route:string; returned:string|null; elapsed:number|null}[] }
      staff_verified: {Args: Record<PropertyKey, never>; Returns:boolean}
      confirm_staff: {Args: Record<PropertyKey, never>; Returns:boolean}
      driver_duties: { Args: Record<PropertyKey, never>; Returns: Json }
      start_trip: { Args: { assignment: string }; Returns: string | null }
      end_trip: { Args: { trip: string }; Returns: boolean }
      ingest_position: { Args: { fix: Json }; Returns: string }
      remove_my_account: { Args: Record<PropertyKey, never>; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
