
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_messages": {
                  Row: {
                    "admin_replied_at": string | null,"admin_reply": string | null,"answer": string | null,"client_id": string,"cost_usd": number | null,"created_at": string,"id": number,"input_tokens": number | null,"kind": string,"model": string | null,"output_tokens": number | null,"question": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_replied_at"?: string | null,"admin_reply"?: string | null,"answer"?: string | null,"client_id": string,"cost_usd"?: number | null,"created_at"?: string,"id"?: number,"input_tokens"?: number | null,"kind"?: string,"model"?: string | null,"output_tokens"?: number | null,"question": string,"status"?: string
                  }
                  Update: {
                    "admin_replied_at"?: string | null,"admin_reply"?: string | null,"answer"?: string | null,"client_id"?: string,"cost_usd"?: number | null,"created_at"?: string,"id"?: number,"input_tokens"?: number | null,"kind"?: string,"model"?: string | null,"output_tokens"?: number | null,"question"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_messages_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"app_config": {
                  Row: {
                    "key": string,"updated_at": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"updated_at"?: string,"value": string
                  }
                  Update: {
                    "key"?: string,"updated_at"?: string,"value"?: string
                  }
                  Relationships: [
                    
                  ]
                },"badges": {
                  Row: {
                    "awarded_at": string,"client_id": string,"kind": string
                  }
                  ComputedFields: never
                  Insert: {
                    "awarded_at"?: string,"client_id": string,"kind": string
                  }
                  Update: {
                    "awarded_at"?: string,"client_id"?: string,"kind"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "badges_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"cities": {
                  Row: {
                    "id": number,"name": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: number,"name": string,"sort"?: number
                  }
                  Update: {
                    "id"?: number,"name"?: string,"sort"?: number
                  }
                  Relationships: [
                    
                  ]
                },"client_profiles": {
                  Row: {
                    "birth_year": number,"city_id": number,"created_at": string,"deload_offered_on": string | null,"deload_until": string | null,"goal_weight": number,"gym_id": number | null,"health_bp": boolean,"health_diabetes": boolean,"health_heart": boolean,"health_joint": boolean,"health_kidney": boolean | null,"health_notes": string | null,"health_pregnant": boolean | null,"health_surgery": boolean | null,"height_cm": number,"home_equipment": (Database["public"]['Enums']["equipment"])[],"leaderboard_public": boolean,"level": Database["public"]['Enums']["fitness_level"],"level_offer": Database["public"]['Enums']["fitness_level"] | null,"mode": Database["public"]['Enums']["goal_mode"],"notify_prefs": NonNullable<Json>,"pain_areas": (Database["public"]['Enums']["pain_area"])[],"remind_breakfast": string,"remind_dinner": string,"remind_lunch": string,"sex": Database["public"]['Enums']["sex"],"stage": number,"stage_started_on": string,"start_weight": number,"train_location": Database["public"]['Enums']["train_location"],"training_days": (number)[],"training_time": string,"updated_at": string,"user_id": string,"weekly_goal_pct": number | null,"weigh_day": number,"weight_test_started_on": string | null,"needs_doctor": boolean | null
                  }
                  ComputedFields: "needs_doctor"
                  Insert: {
                    "birth_year": number,"city_id": number,"created_at"?: string,"deload_offered_on"?: string | null,"deload_until"?: string | null,"goal_weight": number,"gym_id"?: number | null,"health_bp"?: boolean,"health_diabetes"?: boolean,"health_heart"?: boolean,"health_joint"?: boolean,"health_kidney"?: boolean | null,"health_notes"?: string | null,"health_pregnant"?: boolean | null,"health_surgery"?: boolean | null,"height_cm": number,"home_equipment"?: (Database["public"]['Enums']["equipment"])[],"leaderboard_public"?: boolean,"level": Database["public"]['Enums']["fitness_level"],"level_offer"?: Database["public"]['Enums']["fitness_level"] | null,"mode"?: Database["public"]['Enums']["goal_mode"],"notify_prefs"?: NonNullable<Json>,"pain_areas"?: (Database["public"]['Enums']["pain_area"])[],"remind_breakfast"?: string,"remind_dinner"?: string,"remind_lunch"?: string,"sex"?: Database["public"]['Enums']["sex"],"stage"?: number,"stage_started_on"?: string,"start_weight": number,"train_location": Database["public"]['Enums']["train_location"],"training_days": (number)[],"training_time": string,"updated_at"?: string,"user_id": string,"weekly_goal_pct"?: number | null,"weigh_day"?: number,"weight_test_started_on"?: string | null
                  }
                  Update: {
                    "birth_year"?: number,"city_id"?: number,"created_at"?: string,"deload_offered_on"?: string | null,"deload_until"?: string | null,"goal_weight"?: number,"gym_id"?: number | null,"health_bp"?: boolean,"health_diabetes"?: boolean,"health_heart"?: boolean,"health_joint"?: boolean,"health_kidney"?: boolean | null,"health_notes"?: string | null,"health_pregnant"?: boolean | null,"health_surgery"?: boolean | null,"height_cm"?: number,"home_equipment"?: (Database["public"]['Enums']["equipment"])[],"leaderboard_public"?: boolean,"level"?: Database["public"]['Enums']["fitness_level"],"level_offer"?: Database["public"]['Enums']["fitness_level"] | null,"mode"?: Database["public"]['Enums']["goal_mode"],"notify_prefs"?: NonNullable<Json>,"pain_areas"?: (Database["public"]['Enums']["pain_area"])[],"remind_breakfast"?: string,"remind_dinner"?: string,"remind_lunch"?: string,"sex"?: Database["public"]['Enums']["sex"],"stage"?: number,"stage_started_on"?: string,"start_weight"?: number,"train_location"?: Database["public"]['Enums']["train_location"],"training_days"?: (number)[],"training_time"?: string,"updated_at"?: string,"user_id"?: string,"weekly_goal_pct"?: number | null,"weigh_day"?: number,"weight_test_started_on"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_profiles_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_profiles_gym_id_fkey"
      columns: ["gym_id"]
isOneToOne: false
      referencedRelation: "gyms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "client_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"daily_metrics": {
                  Row: {
                    "client_id": string,"day": string,"sleep_hours": number | null,"steps": number | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"day": string,"sleep_hours"?: number | null,"steps"?: number | null,"updated_at"?: string
                  }
                  Update: {
                    "client_id"?: string,"day"?: string,"sleep_hours"?: number | null,"steps"?: number | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "daily_metrics_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"exercise_logs": {
                  Row: {
                    "client_id": string,"created_at": string,"exercise_id": number,"failed_test": boolean,"id": number,"log_date": string,"rating": Database["public"]['Enums']["exercise_rating"] | null,"reps": string | null,"sets": number | null,"weight_kg": number | null,"workout_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"exercise_id": number,"failed_test"?: boolean,"id"?: number,"log_date": string,"rating"?: Database["public"]['Enums']["exercise_rating"] | null,"reps"?: string | null,"sets"?: number | null,"weight_kg"?: number | null,"workout_id": number
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"exercise_id"?: number,"failed_test"?: boolean,"id"?: number,"log_date"?: string,"rating"?: Database["public"]['Enums']["exercise_rating"] | null,"reps"?: string | null,"sets"?: number | null,"weight_kg"?: number | null,"workout_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_logs_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_logs_workout_id_fkey"
      columns: ["workout_id"]
isOneToOne: false
      referencedRelation: "workouts"
      referencedColumns: ["id"]
    }
                  ]
                },"exercise_substitutes": {
                  Row: {
                    "exercise_id": number,"id": number,"pain": Database["public"]['Enums']["pain_area"] | null,"substitute_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "exercise_id": number,"id"?: number,"pain"?: Database["public"]['Enums']["pain_area"] | null,"substitute_id": number
                  }
                  Update: {
                    "exercise_id"?: number,"id"?: number,"pain"?: Database["public"]['Enums']["pain_area"] | null,"substitute_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_substitutes_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_substitutes_substitute_id_fkey"
      columns: ["substitute_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"exercise_weights": {
                  Row: {
                    "client_id": string,"exercise_id": number,"reps_bonus": number,"set_by": Database["public"]['Enums']["weight_source"],"updated_at": string,"weight_kg": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"exercise_id": number,"reps_bonus"?: number,"set_by"?: Database["public"]['Enums']["weight_source"],"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Update: {
                    "client_id"?: string,"exercise_id"?: number,"reps_bonus"?: number,"set_by"?: Database["public"]['Enums']["weight_source"],"updated_at"?: string,"weight_kg"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "exercise_weights_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "exercise_weights_exercise_id_fkey"
      columns: ["exercise_id"]
isOneToOne: false
      referencedRelation: "exercises"
      referencedColumns: ["id"]
    }
                  ]
                },"exercises": {
                  Row: {
                    "active": boolean,"category": Database["public"]['Enums']["exercise_category"],"created_at": string,"dose_reps": string | null,"dose_sets": number | null,"each_side": boolean,"easy_variant": string | null,"equipment": Database["public"]['Enums']["equipment"],"high_impact": boolean,"home_variant": string | null,"id": number,"image_url": string | null,"is_core_lift": boolean,"level": Database["public"]['Enums']["fitness_level"],"met": number | null,"met_code": string | null,"met_name": string | null,"mistake": string | null,"muscle_group": Database["public"]['Enums']["muscle_group"],"muscles": string | null,"name_alt": string | null,"name_tj": string,"pattern": Database["public"]['Enums']["movement_pattern"],"plan_use": string,"size": Database["public"]['Enums']["exercise_size"],"slug": string,"source_name": string | null,"source_url": string | null,"stresses": (Database["public"]['Enums']["pain_area"])[],"technique": string,"updated_at": string,"uses_weight": boolean,"verified": boolean,"video_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category"?: Database["public"]['Enums']["exercise_category"],"created_at"?: string,"dose_reps"?: string | null,"dose_sets"?: number | null,"each_side"?: boolean,"easy_variant"?: string | null,"equipment": Database["public"]['Enums']["equipment"],"high_impact"?: boolean,"home_variant"?: string | null,"id"?: number,"image_url"?: string | null,"is_core_lift"?: boolean,"level": Database["public"]['Enums']["fitness_level"],"met"?: number | null,"met_code"?: string | null,"met_name"?: string | null,"mistake"?: string | null,"muscle_group": Database["public"]['Enums']["muscle_group"],"muscles"?: string | null,"name_alt"?: string | null,"name_tj": string,"pattern"?: Database["public"]['Enums']["movement_pattern"],"plan_use"?: string,"size": Database["public"]['Enums']["exercise_size"],"slug": string,"source_name"?: string | null,"source_url"?: string | null,"stresses"?: (Database["public"]['Enums']["pain_area"])[],"technique": string,"updated_at"?: string,"uses_weight"?: boolean,"verified"?: boolean,"video_url"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"category"?: Database["public"]['Enums']["exercise_category"],"created_at"?: string,"dose_reps"?: string | null,"dose_sets"?: number | null,"each_side"?: boolean,"easy_variant"?: string | null,"equipment"?: Database["public"]['Enums']["equipment"],"high_impact"?: boolean,"home_variant"?: string | null,"id"?: number,"image_url"?: string | null,"is_core_lift"?: boolean,"level"?: Database["public"]['Enums']["fitness_level"],"met"?: number | null,"met_code"?: string | null,"met_name"?: string | null,"mistake"?: string | null,"muscle_group"?: Database["public"]['Enums']["muscle_group"],"muscles"?: string | null,"name_alt"?: string | null,"name_tj"?: string,"pattern"?: Database["public"]['Enums']["movement_pattern"],"plan_use"?: string,"size"?: Database["public"]['Enums']["exercise_size"],"slug"?: string,"source_name"?: string | null,"source_url"?: string | null,"stresses"?: (Database["public"]['Enums']["pain_area"])[],"technique"?: string,"updated_at"?: string,"uses_weight"?: boolean,"verified"?: boolean,"video_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"food_logs": {
                  Row: {
                    "ai_confirmed": boolean | null,"ai_estimate": Json | null,"carb": number | null,"client_id": string,"created_at": string,"custom_name": string | null,"eaten_on": string,"fat": number | null,"food_id": number | null,"from_menu": boolean,"grams": number | null,"id": number,"kcal": number,"meal": Database["public"]['Enums']["meal_type"],"photo_path": string | null,"portion_size": string | null,"protein": number | null,"source": string,"trainer_comment": string | null,"trainer_comment_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_confirmed"?: boolean | null,"ai_estimate"?: Json | null,"carb"?: number | null,"client_id": string,"created_at"?: string,"custom_name"?: string | null,"eaten_on": string,"fat"?: number | null,"food_id"?: number | null,"from_menu"?: boolean,"grams"?: number | null,"id"?: number,"kcal": number,"meal": Database["public"]['Enums']["meal_type"],"photo_path"?: string | null,"portion_size"?: string | null,"protein"?: number | null,"source"?: string,"trainer_comment"?: string | null,"trainer_comment_at"?: string | null
                  }
                  Update: {
                    "ai_confirmed"?: boolean | null,"ai_estimate"?: Json | null,"carb"?: number | null,"client_id"?: string,"created_at"?: string,"custom_name"?: string | null,"eaten_on"?: string,"fat"?: number | null,"food_id"?: number | null,"from_menu"?: boolean,"grams"?: number | null,"id"?: number,"kcal"?: number,"meal"?: Database["public"]['Enums']["meal_type"],"photo_path"?: string | null,"portion_size"?: string | null,"protein"?: number | null,"source"?: string,"trainer_comment"?: string | null,"trainer_comment_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "food_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "food_logs_food_id_fkey"
      columns: ["food_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id"]
    }
                  ]
                },"food_recipe_items": {
                  Row: {
                    "grams": number,"ingredient_id": number,"note": string | null,"recipe_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "grams": number,"ingredient_id": number,"note"?: string | null,"recipe_id": number
                  }
                  Update: {
                    "grams"?: number,"ingredient_id"?: number,"note"?: string | null,"recipe_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "food_recipe_items_ingredient_id_fkey"
      columns: ["ingredient_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "food_recipe_items_recipe_id_fkey"
      columns: ["recipe_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id"]
    }
                  ]
                },"foods": {
                  Row: {
                    "active": boolean,"carb_100": number | null,"carb_portion": number | null,"category": Database["public"]['Enums']["food_category"],"cook_minutes": number | null,"created_at": string,"fat_100": number | null,"fat_portion": number | null,"fiber_100": number | null,"fried": boolean,"id": number,"image_url": string | null,"is_recipe": boolean,"kcal_100": number | null,"kcal_portion": number | null,"meal_tags": (Database["public"]['Enums']["meal_type"])[],"menu_from": string | null,"name_alt": string | null,"name_tj": string,"needs_verification": boolean,"on_menu": boolean,"portion_g": number,"portion_label": string | null,"protein_100": number | null,"protein_portion": number | null,"raw_factor": number | null,"raw_label": string | null,"recipe_yield_g": number | null,"slug": string,"sodium_mg_100": number | null,"source": string | null,"source_url": string | null,"steps": (string)[],"sugar_100": number | null,"updated_at": string,"usda_ndb": string | null,"variant": string | null,"variant_group": string | null,"verified": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"carb_100"?: number | null,"carb_portion"?: never,"category": Database["public"]['Enums']["food_category"],"cook_minutes"?: number | null,"created_at"?: string,"fat_100"?: number | null,"fat_portion"?: never,"fiber_100"?: number | null,"fried"?: boolean,"id"?: number,"image_url"?: string | null,"is_recipe"?: boolean,"kcal_100"?: number | null,"kcal_portion"?: never,"meal_tags"?: (Database["public"]['Enums']["meal_type"])[],"menu_from"?: string | null,"name_alt"?: string | null,"name_tj": string,"needs_verification"?: boolean,"on_menu"?: boolean,"portion_g"?: number,"portion_label"?: string | null,"protein_100"?: number | null,"protein_portion"?: never,"raw_factor"?: number | null,"raw_label"?: string | null,"recipe_yield_g"?: number | null,"slug": string,"sodium_mg_100"?: number | null,"source"?: string | null,"source_url"?: string | null,"steps"?: (string)[],"sugar_100"?: number | null,"updated_at"?: string,"usda_ndb"?: string | null,"variant"?: string | null,"variant_group"?: string | null,"verified"?: boolean
                  }
                  Update: {
                    "active"?: boolean,"carb_100"?: number | null,"carb_portion"?: never,"category"?: Database["public"]['Enums']["food_category"],"cook_minutes"?: number | null,"created_at"?: string,"fat_100"?: number | null,"fat_portion"?: never,"fiber_100"?: number | null,"fried"?: boolean,"id"?: number,"image_url"?: string | null,"is_recipe"?: boolean,"kcal_100"?: number | null,"kcal_portion"?: never,"meal_tags"?: (Database["public"]['Enums']["meal_type"])[],"menu_from"?: string | null,"name_alt"?: string | null,"name_tj"?: string,"needs_verification"?: boolean,"on_menu"?: boolean,"portion_g"?: number,"portion_label"?: string | null,"protein_100"?: number | null,"protein_portion"?: never,"raw_factor"?: number | null,"raw_label"?: string | null,"recipe_yield_g"?: number | null,"slug"?: string,"sodium_mg_100"?: number | null,"source"?: string | null,"source_url"?: string | null,"steps"?: (string)[],"sugar_100"?: number | null,"updated_at"?: string,"usda_ndb"?: string | null,"variant"?: string | null,"variant_group"?: string | null,"verified"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"group_members": {
                  Row: {
                    "client_id": string,"group_id": number,"joined_at": string,"show_in_rating": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"group_id": number,"joined_at"?: string,"show_in_rating"?: boolean
                  }
                  Update: {
                    "client_id"?: string,"group_id"?: number,"joined_at"?: string,"show_in_rating"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "group_members_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "group_members_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "trainer_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"gyms": {
                  Row: {
                    "approved": boolean,"city_id": number,"created_at": string,"created_by": string | null,"id": number,"merged_into_id": number | null,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"city_id": number,"created_at"?: string,"created_by"?: string | null,"id"?: number,"merged_into_id"?: number | null,"name": string
                  }
                  Update: {
                    "approved"?: boolean,"city_id"?: number,"created_at"?: string,"created_by"?: string | null,"id"?: number,"merged_into_id"?: number | null,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "gyms_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gyms_created_by_fk"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "gyms_merged_into_id_fkey"
      columns: ["merged_into_id"]
isOneToOne: false
      referencedRelation: "gyms"
      referencedColumns: ["id"]
    }
                  ]
                },"measurements": {
                  Row: {
                    "arm": number | null,"chest": number | null,"client_id": string,"created_at": string,"entered_by": string | null,"id": number,"measured_on": string,"neck": number | null,"thigh": number | null,"waist": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arm"?: number | null,"chest"?: number | null,"client_id": string,"created_at"?: string,"entered_by"?: string | null,"id"?: number,"measured_on": string,"neck"?: number | null,"thigh"?: number | null,"waist"?: number | null
                  }
                  Update: {
                    "arm"?: number | null,"chest"?: number | null,"client_id"?: string,"created_at"?: string,"entered_by"?: string | null,"id"?: number,"measured_on"?: string,"neck"?: number | null,"thigh"?: number | null,"waist"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "measurements_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "measurements_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"menu_picks": {
                  Row: {
                    "client_id": string,"created_at": string,"custom_kcal": number | null,"custom_name": string | null,"food_id": number | null,"grams": number | null,"meal": Database["public"]['Enums']["meal_type"],"menu_date": string,"note": string | null,"set_by": string,"trainer_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"custom_kcal"?: number | null,"custom_name"?: string | null,"food_id"?: number | null,"grams"?: number | null,"meal": Database["public"]['Enums']["meal_type"],"menu_date": string,"note"?: string | null,"set_by"?: string,"trainer_id"?: string | null
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"custom_kcal"?: number | null,"custom_name"?: string | null,"food_id"?: number | null,"grams"?: number | null,"meal"?: Database["public"]['Enums']["meal_type"],"menu_date"?: string,"note"?: string | null,"set_by"?: string,"trainer_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "menu_picks_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "menu_picks_food_id_fkey"
      columns: ["food_id"]
isOneToOne: false
      referencedRelation: "foods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "menu_picks_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"data": NonNullable<Json>,"id": number,"kind": string,"push_sent_at": string | null,"read_at": string | null,"telegram_sent_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: number,"kind": string,"push_sent_at"?: string | null,"read_at"?: string | null,"telegram_sent_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"data"?: NonNullable<Json>,"id"?: number,"kind"?: string,"push_sent_at"?: string | null,"read_at"?: string | null,"telegram_sent_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"password_reset_codes": {
                  Row: {
                    "attempts": number,"code_hash": string,"created_at": string,"expires_at": string,"id": number,"used_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"code_hash": string,"created_at"?: string,"expires_at"?: string,"id"?: number,"used_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "attempts"?: number,"code_hash"?: string,"created_at"?: string,"expires_at"?: string,"id"?: number,"used_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "password_reset_codes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "consent_at": string,"created_at": string,"full_name": string,"id": string,"phone": string,"phone2": string | null,"role": Database["public"]['Enums']["user_role"],"status": Database["public"]['Enums']["account_status"],"telegram_chat_id": number | null,"telegram_verified": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string,"created_at"?: string,"full_name": string,"id": string,"phone": string,"phone2"?: string | null,"role": Database["public"]['Enums']["user_role"],"status"?: Database["public"]['Enums']["account_status"],"telegram_chat_id"?: number | null,"telegram_verified"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "consent_at"?: string,"created_at"?: string,"full_name"?: string,"id"?: string,"phone"?: string,"phone2"?: string | null,"role"?: Database["public"]['Enums']["user_role"],"status"?: Database["public"]['Enums']["account_status"],"telegram_chat_id"?: number | null,"telegram_verified"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"progress_photos": {
                  Row: {
                    "client_id": string,"created_at": string,"front_path": string | null,"id": number,"side_path": string | null,"taken_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"front_path"?: string | null,"id"?: number,"side_path"?: string | null,"taken_on": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"front_path"?: string | null,"id"?: number,"side_path"?: string | null,"taken_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "progress_photos_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: string,"p256dh": string,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"reviews": {
                  Row: {
                    "body": string,"client_id": string,"created_at": string,"lost_kg": number | null,"rating": number,"show_name": boolean,"status": string,"updated_at": string,"weeks": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"client_id": string,"created_at"?: string,"lost_kg"?: number | null,"rating": number,"show_name"?: boolean,"status"?: string,"updated_at"?: string,"weeks"?: number | null
                  }
                  Update: {
                    "body"?: string,"client_id"?: string,"created_at"?: string,"lost_kg"?: number | null,"rating"?: number,"show_name"?: boolean,"status"?: string,"updated_at"?: string,"weeks"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reviews_client_id_fkey"
      columns: ["client_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"telegram_link_codes": {
                  Row: {
                    "chat_id": number | null,"code": string,"expires_at": string,"used_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chat_id"?: number | null,"code": string,"expires_at"?: string,"used_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "chat_id"?: number | null,"code"?: string,"expires_at"?: string,"used_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "telegram_link_codes_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"trainer_clients": {
                  Row: {
                    "client_id": string,"created_at": string,"ended_at": string | null,"id": number,"responded_at": string | null,"status": Database["public"]['Enums']["link_status"],"trainer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"ended_at"?: string | null,"id"?: number,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["link_status"],"trainer_id": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"ended_at"?: string | null,"id"?: number,"responded_at"?: string | null,"status"?: Database["public"]['Enums']["link_status"],"trainer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trainer_clients_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trainer_clients_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"trainer_groups": {
                  Row: {
                    "archived_at": string | null,"created_at": string,"description": string | null,"id": number,"join_code": string,"name": string,"trainer_id": string,"women_only": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: number,"join_code"?: string,"name": string,"trainer_id": string,"women_only"?: boolean
                  }
                  Update: {
                    "archived_at"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: number,"join_code"?: string,"name"?: string,"trainer_id"?: string,"women_only"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "trainer_groups_trainer_id_fkey"
      columns: ["trainer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"trainer_profiles": {
                  Row: {
                    "approved": boolean,"approved_at": string | null,"bio": string | null,"city_id": number | null,"created_at": string,"experience_years": number,"gym_id": number | null,"invite_code": string,"sex": Database["public"]['Enums']["sex"] | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"approved_at"?: string | null,"bio"?: string | null,"city_id"?: number | null,"created_at"?: string,"experience_years"?: number,"gym_id"?: number | null,"invite_code"?: string,"sex"?: Database["public"]['Enums']["sex"] | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "approved"?: boolean,"approved_at"?: string | null,"bio"?: string | null,"city_id"?: number | null,"created_at"?: string,"experience_years"?: number,"gym_id"?: number | null,"invite_code"?: string,"sex"?: Database["public"]['Enums']["sex"] | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "trainer_profiles_city_id_fkey"
      columns: ["city_id"]
isOneToOne: false
      referencedRelation: "cities"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trainer_profiles_gym_id_fkey"
      columns: ["gym_id"]
isOneToOne: false
      referencedRelation: "gyms"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "trainer_profiles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"weight_logs": {
                  Row: {
                    "by_trainer": boolean,"client_id": string,"created_at": string,"entered_by": string | null,"id": number,"log_date": string,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "by_trainer"?: boolean,"client_id": string,"created_at"?: string,"entered_by"?: string | null,"id"?: number,"log_date": string,"weight": number
                  }
                  Update: {
                    "by_trainer"?: boolean,"client_id"?: string,"created_at"?: string,"entered_by"?: string | null,"id"?: number,"log_date"?: string,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "weight_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "weight_logs_entered_by_fkey"
      columns: ["entered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"workouts": {
                  Row: {
                    "client_id": string,"created_at": string,"fatigue": Database["public"]['Enums']["fatigue_level"] | null,"finished_at": string | null,"id": number,"minutes_planned": number | null,"plan": NonNullable<Json>,"started_at": string | null,"status": Database["public"]['Enums']["workout_status"],"updated_at": string,"workout_date": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"fatigue"?: Database["public"]['Enums']["fatigue_level"] | null,"finished_at"?: string | null,"id"?: number,"minutes_planned"?: number | null,"plan"?: NonNullable<Json>,"started_at"?: string | null,"status"?: Database["public"]['Enums']["workout_status"],"updated_at"?: string,"workout_date": string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"fatigue"?: Database["public"]['Enums']["fatigue_level"] | null,"finished_at"?: string | null,"id"?: number,"minutes_planned"?: number | null,"plan"?: NonNullable<Json>,"started_at"?: string | null,"status"?: Database["public"]['Enums']["workout_status"],"updated_at"?: string,"workout_date"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workouts_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "effective_weights": {
                  Row: {
                    "by_trainer": boolean,"client_id": string,"log_date": string,"weight": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "weight_logs_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "admin_last_activity":
{ Args: { "p_ids": (string)[] }; Returns: {
              "client_id": string,"day": string
            }[]
                           },
"admin_overview":
{ Args: { "p_days"?: number }; Returns: Json
                           },
"client_last_active":
{ Args: { "p_client": string,"p_day": string }; Returns: string
                           },
"cron_secret_ok":
{ Args: { "p_secret": string }; Returns: boolean
                           },
"cron_tick":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"current_role_name":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["user_role"]
                           },
"find_group_by_code":
{ Args: { "p_code": string }; Returns: {
              "description": string,"id": number,"members": number,"name": string,"trainer_name": string
            }[]
                           },
"find_trainer_by_code":
{ Args: { "p_code": string }; Returns: {
              "city": string,"full_name": string,"id": string
            }[]
                           },
"group_leaderboard":
{ Args: { "p_group": number }; Returns: {
              "client_id": string,"full_name": string,"is_me": boolean,"month_done": number,"show_in_rating": boolean,"week_done": number
            }[]
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_client_of":
{ Args: { "p_trainer": string }; Returns: boolean
                           },
"is_group_member":
{ Args: { "p_group": number }; Returns: boolean
                           },
"is_group_trainer":
{ Args: { "p_group": number }; Returns: boolean
                           },
"is_trainer_of":
{ Args: { "p_client": string }; Returns: boolean
                           },
"is_trainer_of_folder":
{ Args: { "p_folder": string }; Returns: boolean
                           },
"join_group":
{ Args: { "p_code": string,"p_show_in_rating"?: boolean }; Returns: number
                           },
"list_trainers":
{ Args: { "p_city"?: number }; Returns: {
              "bio": string,"city": string,"experience_years": number,"full_name": string,"gym": string,"id": string,"sex": Database["public"]['Enums']["sex"]
            }[]
                           },
"mark_missed_workouts":
{ Args: { "p_day": string }; Returns: number
                           },
"merge_gym":
{ Args: { "p_from": number,"p_into": number }; Returns: undefined
                           },
"needs_doctor":
{ Args: { "cp": Omit<Database["public"]['Tables']["client_profiles"]['Row'], Database["public"]['Tables']["client_profiles"]['ComputedFields']> }; Returns: boolean
                           },
"pending_requests_for_me":
{ Args: Record<PropertyKey, never>; Returns: {
              "city": string,"client_id": string,"created_at": string,"full_name": string,"link_id": number
            }[]
                           },
"push_keys":
{ Args: { "p_private"?: string,"p_public"?: string }; Returns: Json
                           },
"queue_nudges":
{ Args: { "p_now": string }; Returns: number
                           },
"queue_workout_reminders":
{ Args: { "p_now": string }; Returns: number
                           },
"recompute_recipe":
{ Args: { "p_recipe": number }; Returns: undefined
                           },
"set_rating_visibility":
{ Args: { "p_show": boolean }; Returns: undefined
                           }
          }
          Enums: {
            "account_status": "active"|"blocked","equipment": "gym"|"dumbbell"|"band"|"pullup_bar"|"none"|"rope"|"kettlebell"|"bike","exercise_category": "strength"|"core"|"cardio"|"hiit"|"stretch"|"balance","exercise_rating": "easy"|"ok"|"hard","exercise_size": "big"|"small","fatigue_level": "low"|"medium"|"high","fitness_level": "beginner"|"intermediate"|"advanced","food_category": "grain"|"bread"|"meat"|"fish"|"egg"|"dairy"|"legume"|"vegetable"|"fruit"|"nuts"|"fat"|"sweet"|"drink"|"dish"|"other","goal_mode": "loss"|"maintenance","link_status": "pending"|"active"|"ended"|"rejected","meal_type": "breakfast"|"lunch"|"dinner"|"snack","movement_pattern": "squat"|"hinge"|"lunge"|"push"|"pull"|"other","muscle_group": "legs"|"chest"|"back"|"shoulders"|"arms"|"core"|"full_body","pain_area": "knee"|"back"|"shoulder","sex": "male"|"female","train_location": "gym"|"home","user_role": "client"|"trainer"|"admin","weight_source": "auto"|"client"|"trainer","workout_status": "planned"|"done"|"missed"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "account_status": ["active", "blocked"],"equipment": ["gym", "dumbbell", "band", "pullup_bar", "none", "rope", "kettlebell", "bike"],"exercise_category": ["strength", "core", "cardio", "hiit", "stretch", "balance"],"exercise_rating": ["easy", "ok", "hard"],"exercise_size": ["big", "small"],"fatigue_level": ["low", "medium", "high"],"fitness_level": ["beginner", "intermediate", "advanced"],"food_category": ["grain", "bread", "meat", "fish", "egg", "dairy", "legume", "vegetable", "fruit", "nuts", "fat", "sweet", "drink", "dish", "other"],"goal_mode": ["loss", "maintenance"],"link_status": ["pending", "active", "ended", "rejected"],"meal_type": ["breakfast", "lunch", "dinner", "snack"],"movement_pattern": ["squat", "hinge", "lunge", "push", "pull", "other"],"muscle_group": ["legs", "chest", "back", "shoulders", "arms", "core", "full_body"],"pain_area": ["knee", "back", "shoulder"],"sex": ["male", "female"],"train_location": ["gym", "home"],"user_role": ["client", "trainer", "admin"],"weight_source": ["auto", "client", "trainer"],"workout_status": ["planned", "done", "missed"]
          }
        }
} as const
