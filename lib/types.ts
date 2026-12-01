import type { TripType } from '@/lib/tripTypes'

export type AgentTier = 'agent' | 'agent_plus'
export type ReviewStatus = 'pending' | 'approved' | 'denied'
export type MediaType = 'photo' | 'video'

export interface Agent {
  id: string
  user_id: string | null
  slug: string
  full_name: string
  email: string
  tier: AgentTier
  created_at: string
}

/**
 * One option in the intake form's preferred-agent dropdown.
 *
 * Deliberately has no email field: the dropdown is rendered in the browser, so
 * anything here ends up in public page source. The recipient is resolved from
 * the slug inside submitInquiry() instead.
 */
export interface IntakeAgent {
  slug: string
  label: string
}

export interface AgentProfile {
  id: string
  agent_id: string
  photo_url: string | null
  /** Custom background for the public page hero. Null → the home page beach image. */
  hero_url: string | null
  tagline: string | null
  bio: string | null
  specialties: string[]
  highlights: Highlight[]
  show_deals: boolean
  show_trips: boolean
  show_blog: boolean
  show_reviews: boolean
  show_gallery: boolean
  blog_url: string | null
  updated_at: string
}

export interface Highlight {
  icon: string
  title: string
  text: string
}

export interface Deal {
  id: string
  agent_id: string
  trip_type: TripType
  title: string | null
  description: string | null
  line: string | null
  ship: string | null
  date_from: string | null
  date_to: string | null
  ports: string | null
  price: number | null
  spots: number | null
  active: boolean
  created_at: string
}

export interface Trip {
  id: string
  agent_id: string
  trip_type: TripType
  title: string | null
  description: string | null
  line: string | null
  ship: string | null
  date_from: string | null
  date_to: string | null
  ports: string | null
  price: number | null
  spots: number | null
  active: boolean
  /** Set when the trip was copied from Things to Book (travelapp). */
  travelapp_trip_id?: number | null
  created_at: string
}

export interface BlogPost {
  id: string
  agent_id: string
  title: string
  body: string | null
  url: string | null
  description: string | null
  tags: string[]
  publish_date: string | null
  active: boolean
  created_at: string
}

export interface Review {
  id: string
  agent_id: string
  client_name: string
  trip_type: string | null
  stars: number | null
  review_text: string
  status: ReviewStatus
  created_at: string
}

export interface GalleryItem {
  id: string
  agent_id: string
  image_url: string
  caption: string | null
  alt_text: string | null
  category: string | null
  media_type: MediaType
  order_index: number
  active: boolean
  created_at: string
}

export interface ClientInfo {
  address: string | null
  phone: string | null
  dob: string | null
  loyalty_number: string | null
}

export interface LoyaltyEntry {
  program: string
  number: string
  tier?: string | null
}

export interface ClientPreferences {
  cabin?: string | null
  dining?: string | null
  accessibility?: string | null
  dietary?: string | null
  travel_style?: string | null
}

export interface Client {
  id: string
  agent_id: string
  household_id: string | null
  full_name: string
  preferred_name: string | null
  email: string | null
  phone: string | null
  address: string | null
  /** ISO date (YYYY-MM-DD) */
  dob: string | null
  /** ISO date (YYYY-MM-DD) */
  anniversary: string | null
  citizenship: string | null
  /** ISO date (YYYY-MM-DD). Only the expiry is stored, never the passport number. */
  passport_expiry: string | null
  emergency_contact_name: string | null
  emergency_contact_phone: string | null
  loyalty: LoyaltyEntry[]
  preferences: ClientPreferences
  tags: string[]
  notes: string | null
  created_at: string
  updated_at: string
}

export type WishStatus = 'open' | 'booked' | 'dropped'

export interface ClientWish {
  id: string
  agent_id: string
  client_id: string
  destination: string
  trip_type: string | null
  timeframe: string | null
  budget: string | null
  notes: string | null
  status: WishStatus
  created_at: string
}

export type BookingStatus = 'hold' | 'booked' | 'paid_in_full' | 'completed' | 'cancelled'
export type InsuranceStatus = 'unknown' | 'offered' | 'purchased' | 'declined'

export interface Booking {
  id: string
  agent_id: string
  client_id: string | null
  traveler_ids: string[]
  quote_id: string | null
  trip_type: TripType
  supplier: string | null
  product: string | null
  title: string | null
  confirmation_number: string | null
  /** ISO date (YYYY-MM-DD) */
  depart_date: string | null
  /** ISO date (YYYY-MM-DD) */
  return_date: string | null
  status: BookingStatus
  total_price: number | null
  amount_paid: number
  /** ISO date. For holds: when the hold lapses without a deposit. */
  deposit_due: string | null
  /** ISO date */
  final_payment_due: string | null
  insurance_status: InsuranceStatus
  /** The full commission the supplier pays on this booking. */
  commission_amount: number | null
  /** The agent's share of commission_amount, 0–100 (not the supplier's rate). Default 100. */
  commission_split_pct: number
  /** ISO date the agent expects to be paid. */
  commission_expected_date: string | null
  commission_received: boolean
  /** ISO date the commission arrived. */
  commission_received_on: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export type QuoteStatus = 'draft' | 'sent' | 'booked' | 'lost'

export interface Quote {
  id: string
  agent_id: string
  customer_name: string | null
  customer_email: string | null
  client_info: ClientInfo | null
  client_id: string | null
  additional_guest_ids: string[]
  line: string
  ship: string
  start_date: string | null
  nights: number | null
  room_category: string | null
  price: number | null
  guests: number
  ai_data: QuoteAIData
  pdf_url: string | null
  notes: string | null
  /** Missing until sql/quote_status.sql is applied; treat as 'draft'. */
  status?: QuoteStatus
  created_at: string
}

export interface QuoteAIData {
  itinerary?: ItineraryDay[]
  ship_description?: string
  highlights?: string[]
  included?: string[]
  ports_detail?: PortDetail[]
}

export interface ItineraryDay {
  day: number
  port: string
  description: string
}

export interface PortDetail {
  port: string
  description: string
  highlights: string[]
}

/** A submission from the public intake or per-agent contact form. */
export interface Inquiry {
  id: string
  created_at: string
  agent_id: string | null
  agent_slug: string
  recipient_email: string
  name: string
  email: string
  phone: string | null
  travelers: string | null
  destination: string | null
  travel_date: string | null
  budget: string | null
  message: string | null
  source: 'intake' | 'agent_page'
  email_status: 'pending' | 'sent' | 'failed'
  email_error: string | null
  provider_id: string | null
}

// Joined type used in portal
export interface AgentWithProfile extends Agent {
  agent_profiles: AgentProfile | null
}

// Supabase Database type (used by createClient generic)
export type Database = {
  public: {
    Tables: {
      agents: { Row: Agent; Insert: Omit<Agent, 'id' | 'created_at'>; Update: Partial<Agent> }
      agent_profiles: { Row: AgentProfile; Insert: Omit<AgentProfile, 'id'>; Update: Partial<AgentProfile> }
      deals: { Row: Deal; Insert: Omit<Deal, 'id' | 'created_at'>; Update: Partial<Deal> }
      trips: { Row: Trip; Insert: Omit<Trip, 'id' | 'created_at'>; Update: Partial<Trip> }
      blog_posts: { Row: BlogPost; Insert: Omit<BlogPost, 'id' | 'created_at'>; Update: Partial<BlogPost> }
      reviews: { Row: Review; Insert: Omit<Review, 'id' | 'created_at'>; Update: Partial<Review> }
      gallery: { Row: GalleryItem; Insert: Omit<GalleryItem, 'id' | 'created_at'>; Update: Partial<GalleryItem> }
      quotes: { Row: Quote; Insert: Omit<Quote, 'id' | 'created_at'>; Update: Partial<Quote> }
      clients: { Row: Client; Insert: Omit<Client, 'id' | 'created_at' | 'updated_at'>; Update: Partial<Client> }
      client_wishes: { Row: ClientWish; Insert: Omit<ClientWish, 'id' | 'created_at'>; Update: Partial<ClientWish> }
      bookings: { Row: Booking; Insert: Omit<Booking, 'id' | 'created_at' | 'updated_at'>; Update: Partial<Booking> }
      inquiries: { Row: Inquiry; Insert: Omit<Inquiry, 'id' | 'created_at'>; Update: Partial<Inquiry> }
    }
  }
}
