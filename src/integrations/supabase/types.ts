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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          is_read: boolean
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_read?: boolean
          message: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: string
          max_uses: number | null
          min_order: number | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          discount_type?: string
          discount_value: number
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          min_order?: number | null
          used_count?: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: string
          max_uses?: number | null
          min_order?: number | null
          used_count?: number
        }
        Relationships: []
      }
      design_likes: {
        Row: {
          created_at: string
          design_id: string | null
          id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          design_id?: string | null
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          design_id?: string | null
          id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "design_likes_design_id_fkey"
            columns: ["design_id"]
            isOneToOne: false
            referencedRelation: "shared_designs"
            referencedColumns: ["id"]
          },
        ]
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          subscribed_at: string
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          subscribed_at?: string
        }
        Update: {
          email?: string
          id?: string
          subscribed_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          commission_amount: number | null
          commission_percent: number | null
          created_at: string
          id: string
          order_id: string
          product_id: string
          product_image: string | null
          product_name: string
          quantity: number
          selected_color: string | null
          selected_finish: string | null
          total_price: number
          unit_price: number
          vendor: string | null
        }
        ComputedFields: never
        Insert: {
          commission_amount?: number | null
          commission_percent?: number | null
          created_at?: string
          id?: string
          order_id: string
          product_id: string
          product_image?: string | null
          product_name: string
          quantity?: number
          selected_color?: string | null
          selected_finish?: string | null
          total_price: number
          unit_price: number
          vendor?: string | null
        }
        Update: {
          commission_amount?: number | null
          commission_percent?: number | null
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string
          product_image?: string | null
          product_name?: string
          quantity?: number
          selected_color?: string | null
          selected_finish?: string | null
          total_price?: number
          unit_price?: number
          vendor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          admin_notes: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          discount_amount: number
          discount_code: string | null
          estimated_delivery: string | null
          id: string
          payment_status: string
          shipping: number
          shipping_address: Json | null
          status: string
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          subtotal: number
          tax: number
          total: number
          tracking_number: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          discount_amount?: number
          discount_code?: string | null
          estimated_delivery?: string | null
          id?: string
          payment_status?: string
          shipping?: number
          shipping_address?: Json | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          subtotal: number
          tax?: number
          total: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          discount_amount?: number
          discount_code?: string | null
          estimated_delivery?: string | null
          id?: string
          payment_status?: string
          shipping?: number
          shipping_address?: Json | null
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          subtotal?: number
          tax?: number
          total?: number
          tracking_number?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          colors: string[] | null
          commission_percent: number
          created_at: string
          depth: number | null
          description: string | null
          dimensions: Json | null
          height: number | null
          id: string
          images: string[]
          in_stock: boolean
          materials: string[] | null
          model_url: string | null
          name: string
          original_price: number | null
          price: number
          purchase_link: string | null
          rating: number | null
          review_count: number | null
          stock_quantity: number
          store_source: string | null
          subcategory: string | null
          tags: string[] | null
          thumbnail_url: string | null
          updated_at: string
          vendor: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          colors?: string[] | null
          commission_percent?: number
          created_at?: string
          depth?: number | null
          description?: string | null
          dimensions?: Json | null
          height?: number | null
          id?: string
          images?: string[]
          in_stock?: boolean
          materials?: string[] | null
          model_url?: string | null
          name: string
          original_price?: number | null
          price: number
          purchase_link?: string | null
          rating?: number | null
          review_count?: number | null
          stock_quantity?: number
          store_source?: string | null
          subcategory?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string
          vendor: string
          width?: number | null
        }
        Update: {
          category?: string
          colors?: string[] | null
          commission_percent?: number
          created_at?: string
          depth?: number | null
          description?: string | null
          dimensions?: Json | null
          height?: number | null
          id?: string
          images?: string[]
          in_stock?: boolean
          materials?: string[] | null
          model_url?: string | null
          name?: string
          original_price?: number | null
          price?: number
          purchase_link?: string | null
          rating?: number | null
          review_count?: number | null
          stock_quantity?: number
          store_source?: string | null
          subcategory?: string | null
          tags?: string[] | null
          thumbnail_url?: string | null
          updated_at?: string
          vendor?: string
          width?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          design_count: number
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          design_count?: number
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          design_count?: number
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          body: string | null
          created_at: string
          id: string
          product_id: string
          rating: number
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          product_id: string
          rating: number
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      room_analyses: {
        Row: {
          created_at: string
          detected_furniture: NonNullable<Json>
          estimated_depth: number | null
          estimated_height: number | null
          estimated_width: number | null
          floor_type: string | null
          id: string
          image_url: string
          lighting_conditions: string | null
          room_type: string | null
          style_suggestions: NonNullable<Json>
          user_id: string | null
          wall_color: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detected_furniture?: NonNullable<Json>
          estimated_depth?: number | null
          estimated_height?: number | null
          estimated_width?: number | null
          floor_type?: string | null
          id?: string
          image_url: string
          lighting_conditions?: string | null
          room_type?: string | null
          style_suggestions?: NonNullable<Json>
          user_id?: string | null
          wall_color?: string | null
        }
        Update: {
          created_at?: string
          detected_furniture?: NonNullable<Json>
          estimated_depth?: number | null
          estimated_height?: number | null
          estimated_width?: number | null
          floor_type?: string | null
          id?: string
          image_url?: string
          lighting_conditions?: string | null
          room_type?: string | null
          style_suggestions?: NonNullable<Json>
          user_id?: string | null
          wall_color?: string | null
        }
        Relationships: []
      }
      saved_designs: {
        Row: {
          ai_note: string | null
          budget: string | null
          created_at: string
          id: string
          image_url: string | null
          name: string
          product_ids: string[]
          style: string | null
          style_notes: string | null
          total_price: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_note?: string | null
          budget?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          product_ids?: string[]
          style?: string | null
          style_notes?: string | null
          total_price?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_note?: string | null
          budget?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          product_ids?: string[]
          style?: string | null
          style_notes?: string | null
          total_price?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_scenes: {
        Row: {
          created_at: string
          id: string
          name: string
          scene_data: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string
          scene_data?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          scene_data?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_designs: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_public: boolean
          remix_count: number
          room_type: string | null
          scene_data: NonNullable<Json>
          share_token: string
          title: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          remix_count?: number
          room_type?: string | null
          scene_data: NonNullable<Json>
          share_token: string
          title?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_public?: boolean
          remix_count?: number
          room_type?: string | null
          scene_data?: NonNullable<Json>
          share_token?: string
          title?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      showrooms: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_featured: boolean
          name: string
          room_type: string
          scene_data: NonNullable<Json>
          sort_order: number
          thumbnail_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          name: string
          room_type: string
          scene_data: NonNullable<Json>
          sort_order?: number
          thumbnail_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          name?: string
          room_type?: string
          scene_data?: NonNullable<Json>
          sort_order?: number
          thumbnail_url?: string | null
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          created_at: string
          id: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          billing_period: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_period?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_period?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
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
          role?: Database["public"]["Enums"]["app_role"]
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
      wishlists: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlists_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_design_like_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          design_id: string
          like_count: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_design_count: { Args: { p_user_id: string }; Returns: number }
      increment_remix_count: {
        Args: { p_design_id: string }
        Returns: undefined
      }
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
