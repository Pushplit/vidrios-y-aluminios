export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
  public: {
    Tables: {
      articulos: {
        Row: {
          activo: boolean
          categoria: string | null
          codigo: string
          color: string | null
          costo_proveedor: number | null
          costo_unitario: number | null
          familia: string | null
          foto_path: string | null
          id: number
          m2: number | null
          mano_obra: number | null
          mano_obra_detalle: string | null
          marca: string | null
          medida1: string | null
          medida2: string | null
          medida3: string | null
          modelo: string | null
          nombre: string
          precio_publico: number | null
          referencia: string | null
          stock_minimo: number
          tipo: string
          unidad: string
        }
        Insert: {
          activo?: boolean
          categoria?: string | null
          codigo: string
          color?: string | null
          costo_proveedor?: number | null
          costo_unitario?: number | null
          familia?: string | null
          foto_path?: string | null
          id?: never
          m2?: number | null
          mano_obra?: number | null
          mano_obra_detalle?: string | null
          marca?: string | null
          medida1?: string | null
          medida2?: string | null
          medida3?: string | null
          modelo?: string | null
          nombre: string
          precio_publico?: number | null
          referencia?: string | null
          stock_minimo?: number
          tipo: string
          unidad?: string
        }
        Update: {
          activo?: boolean
          categoria?: string | null
          codigo?: string
          color?: string | null
          costo_proveedor?: number | null
          costo_unitario?: number | null
          familia?: string | null
          foto_path?: string | null
          id?: never
          m2?: number | null
          mano_obra?: number | null
          mano_obra_detalle?: string | null
          marca?: string | null
          medida1?: string | null
          medida2?: string | null
          medida3?: string | null
          modelo?: string | null
          nombre?: string
          precio_publico?: number | null
          referencia?: string | null
          stock_minimo?: number
          tipo?: string
          unidad?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          activo: boolean
          id: number
          nombre: string
          notas: string | null
          telefono: string | null
        }
        Insert: {
          activo?: boolean
          id?: never
          nombre: string
          notas?: string | null
          telefono?: string | null
        }
        Update: {
          activo?: boolean
          id?: never
          nombre?: string
          notas?: string | null
          telefono?: string | null
        }
        Relationships: []
      }
      empleados: {
        Row: {
          activo: boolean
          id: number
          nombre: string
        }
        Insert: {
          activo?: boolean
          id?: never
          nombre: string
        }
        Update: {
          activo?: boolean
          id?: never
          nombre?: string
        }
        Relationships: []
      }
      movimientos: {
        Row: {
          articulo_id: number
          cancelado_en: string | null
          cancelado_por: string | null
          cantidad: number
          creado_por: string
          empleado_id: number | null
          estatus: string
          fecha: string
          id: number
          motivo_cancelacion: string | null
          obra_id: number | null
          registrado_en: string
          tipo: string
        }
        Insert: {
          articulo_id: number
          cancelado_en?: string | null
          cancelado_por?: string | null
          cantidad: number
          creado_por?: string
          empleado_id?: number | null
          estatus?: string
          fecha?: string
          id?: never
          motivo_cancelacion?: string | null
          obra_id?: number | null
          registrado_en?: string
          tipo: string
        }
        Update: {
          articulo_id?: number
          cancelado_en?: string | null
          cancelado_por?: string | null
          cantidad?: number
          creado_por?: string
          empleado_id?: number | null
          estatus?: string
          fecha?: string
          id?: never
          motivo_cancelacion?: string | null
          obra_id?: number | null
          registrado_en?: string
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_articulo_id_fkey"
            columns: ["articulo_id"]
            isOneToOne: false
            referencedRelation: "alertas_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_articulo_id_fkey"
            columns: ["articulo_id"]
            isOneToOne: false
            referencedRelation: "articulos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_articulo_id_fkey"
            columns: ["articulo_id"]
            isOneToOne: false
            referencedRelation: "consumo_obras"
            referencedColumns: ["articulo_id"]
          },
          {
            foreignKeyName: "movimientos_articulo_id_fkey"
            columns: ["articulo_id"]
            isOneToOne: false
            referencedRelation: "existencias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_articulo_id_fkey"
            columns: ["articulo_id"]
            isOneToOne: false
            referencedRelation: "herramientas_prestadas"
            referencedColumns: ["articulo_id"]
          },
          {
            foreignKeyName: "movimientos_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "empleados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_empleado_id_fkey"
            columns: ["empleado_id"]
            isOneToOne: false
            referencedRelation: "herramientas_prestadas"
            referencedColumns: ["empleado_id"]
          },
          {
            foreignKeyName: "movimientos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "consumo_obras"
            referencedColumns: ["obra_id"]
          },
          {
            foreignKeyName: "movimientos_obra_id_fkey"
            columns: ["obra_id"]
            isOneToOne: false
            referencedRelation: "obras"
            referencedColumns: ["id"]
          },
        ]
      }
      obras: {
        Row: {
          cliente_id: number | null
          codigo: string
          creada_en: string
          direccion: string | null
          estatus: string
          id: number
          nombre: string
        }
        Insert: {
          cliente_id?: number | null
          codigo?: string
          creada_en?: string
          direccion?: string | null
          estatus?: string
          id?: never
          nombre: string
        }
        Update: {
          cliente_id?: number | null
          codigo?: string
          creada_en?: string
          direccion?: string | null
          estatus?: string
          id?: never
          nombre?: string
        }
        Relationships: [
          {
            foreignKeyName: "obras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "obras_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "consumo_obras"
            referencedColumns: ["cliente_id"]
          },
        ]
      }
      perfiles: {
        Row: {
          id: string
          rol: string
        }
        Insert: {
          id: string
          rol?: string
        }
        Update: {
          id?: string
          rol?: string
        }
        Relationships: []
      }
    }
    Views: {
      alertas_stock: {
        Row: {
          activo: boolean | null
          categoria: string | null
          codigo: string | null
          id: number | null
          marca: string | null
          medida1: string | null
          medida2: string | null
          medida3: string | null
          nombre: string | null
          stock: number | null
          stock_minimo: number | null
          tipo: string | null
          unidad: string | null
        }
        Relationships: []
      }
      consumo_obras: {
        Row: {
          articulo: string | null
          articulo_id: number | null
          cliente: string | null
          cliente_id: number | null
          codigo: string | null
          marca: string | null
          medida1: string | null
          medida2: string | null
          medida3: string | null
          obra: string | null
          obra_codigo: string | null
          obra_estatus: string | null
          obra_id: number | null
          tipo: string | null
          total: number | null
          unidad: string | null
        }
        Relationships: []
      }
      existencias: {
        Row: {
          activo: boolean | null
          categoria: string | null
          codigo: string | null
          id: number | null
          marca: string | null
          medida1: string | null
          medida2: string | null
          medida3: string | null
          nombre: string | null
          stock: number | null
          stock_minimo: number | null
          tipo: string | null
          unidad: string | null
        }
        Relationships: []
      }
      herramientas_prestadas: {
        Row: {
          articulo: string | null
          articulo_id: number | null
          cantidad: number | null
          codigo: string | null
          empleado: string | null
          empleado_id: number | null
          marca: string | null
          medida1: string | null
          medida2: string | null
          medida3: string | null
          ultima_salida: string | null
          unidad: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      cancelar_movimiento: {
        Args: { p_id: number; p_motivo: string }
        Returns: undefined
      }
      consumo_periodo: {
        Args: { desde: string; hasta: string }
        Returns: {
          articulo: string
          codigo: string
          empleado: string
          tipo: string
          total: number
          unidad: string
        }[]
      }
      es_admin: { Args: never; Returns: boolean }
      importar_articulos: { Args: { p_filas: Json }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const

