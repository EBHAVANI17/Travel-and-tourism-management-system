export type Role = "TRAVELER" | "AGENCY" | "ADMIN";
export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";

export interface User { id: number; fullName: string; username: string; email: string; phone?: string; role: Role; companyName?: string; }

export interface PackageCard {
  id: number; name: string; location: string; category: string; summary: string; price: number;
  durationDays: number; imageUrl: string; featured: boolean; ratingAvg: number; ratingCount: number;
}

export interface Review { id: number; authorName: string; packageId: number; packageName: string; rating: number; comment: string; createdAt: string; }

export interface PackageDetail extends PackageCard {
  description: string; itinerary: string[]; inclusions: string[]; exclusions: string[]; travelTips: string[];
  bestSeason?: string; maxGroup: number; availableFrom: string; availableTo: string; active: boolean;
  agencyName: string; reviews: Review[]; canReview?: boolean;
}

export interface Booking {
  id: number; reference: string; packageId: number; packageName: string; location: string; imageUrl: string;
  durationDays: number; travelDate: string; returnDate: string; travelers: number; totalAmount: number;
  contactPhone: string; specialRequests?: string; status: BookingStatus; cancellable: boolean; createdAt: string;
  customerName?: string; customerEmail?: string;
}

export interface Stats { packages: number; destinations: number; travellers: number; reviews: number; }
export interface Home { featured: PackageCard[]; categories: string[]; stats: Stats; testimonials: Review[]; }

export interface PackageForm {
  name: string; location: string; category: string; summary: string; description: string; itinerary?: string;
  inclusions?: string; exclusions?: string; travelTips?: string; bestSeason?: string; price: number | string;
  durationDays: number | string; maxGroup: number | string; availableFrom: string; availableTo: string; imageUrl: string; featured: boolean;
}

export interface PartnerPackage { id: number; name: string; location: string; category: string; price: number; durationDays: number; active: boolean; featured: boolean; ratingAvg: number; ratingCount: number; }
export interface Dashboard { revenue: number; pending: number; travellers: number; packages: PartnerPackage[]; bookings: Booking[]; }

// ---------- Explore nearby ----------
export type PlaceCategory = "SIGHT" | "TEMPLE" | "MALL" | "FOOD" | "PARK" | "MARKET" | "TRANSIT" | "HEALTH";
export type TravelMode = "WALK" | "METRO" | "AUTO" | "CAB" | "SCOOTER";

export interface PlaceCard {
  id: number; city: string; name: string; category: PlaceCategory; summary: string;
  lat: number; lng: number; address?: string; openHours?: string; entryFee?: string;
}
export interface TravelOption {
  mode: TravelMode; label: string; minutes: number; fareMin: number; fareMax: number; perDay: boolean;
  vehicles: number; fromStation?: string; toStation?: string; notes?: string;
}
export interface TravelPlan { straightKm: number; roadKm: number; options: TravelOption[]; recommended?: TravelMode; why?: string; }
export interface NearbyPlace { place: PlaceCard; distanceKm: number; roadKm: number; best?: TravelOption; }
export interface NearbyResult { lat: number; lng: number; radiusKm: number; people: number; results: NearbyPlace[]; }
export interface PlaceDetail { place: PlaceCard; description?: string; tips?: string; visitMins?: number; travel?: TravelPlan; around: NearbyPlace[]; }
export interface StartPoint { id: number; city: string; name: string; category: PlaceCategory; lat: number; lng: number; }
export interface ExploreMeta { cities: string[]; categories: PlaceCategory[]; startPoints: StartPoint[]; }

export interface AdminPlace { id: number; city: string; name: string; category: PlaceCategory; lat: number; lng: number; startPoint: boolean; active: boolean; }
export interface PlaceForm {
  city: string; name: string; category: PlaceCategory | ""; summary: string; description?: string; lat: number | string; lng: number | string;
  address?: string; openHours?: string; entryFee?: string; tips?: string; visitMins?: number | string | null; startPoint: boolean; active?: boolean;
}
export interface FareRule {
  id: number; city: string; mode: TravelMode; label: string; baseFare: number; baseKm: number; perKm: number; maxFare?: number | null;
  avgKmh: number; minKm: number; maxKm?: number | null; seats: number; perDay: boolean; notes?: string; active: boolean; updatedAt?: string;
}
