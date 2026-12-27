export type Role = "TRAVELER" | "AGENCY" | "RENTAL" | "ADMIN";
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

// ---------- vehicle rentals ----------
export type VehicleType = "SCOOTER" | "MOTORBIKE" | "CAR" | "CAR_WITH_DRIVER";
export interface RentalQuote { hours: number; days: number; extraHours: number; perVehicle: number; units: number; total: number; deposit: number; breakdown: string; }
export interface VehicleCard {
  id: number; type: VehicleType; typeLabel: string; model: string; seats: number; pricePerHour?: number | null; pricePerDay: number;
  deposit: number; minHours: number; licenceRequired: boolean; includes?: string | null; units: number; imageUrl?: string | null;
  available?: number | null; quote?: RentalQuote | null; quoteError?: string | null;
}
export interface ShopCard {
  id: number; name: string; city: string; address: string; lat: number; lng: number; distanceKm?: number | null; verified: boolean;
  openHours?: string | null; phone: string; description?: string | null; fromPerDay?: number | null; vehicles: VehicleCard[];
}
export interface NearbyShops { lat: number; lng: number; radiusKm: number; start?: string | null; end?: string | null; shops: ShopCard[]; }
export interface QuoteView { vehicleId: number; quote: RentalQuote; available: number; }
export interface RentalBooking {
  id: number; reference: string; vehicleId: number; type: VehicleType; typeLabel: string; model: string; shopId: number; shopName: string;
  shopAddress: string; shopPhone: string; shopLat: number; shopLng: number; startAt: string; endAt: string; units: number;
  totalAmount: number; deposit: number; contactPhone: string; notes?: string | null; status: BookingStatus; cancellable: boolean;
  createdAt: string; customerName?: string | null; customerEmail?: string | null;
}
export interface PartnerVehicle {
  id: number; shopId: number; type: VehicleType; typeLabel: string; model: string; seats: number; pricePerHour?: number | null;
  pricePerDay: number; deposit: number; minHours: number; licenceRequired: boolean; includes?: string | null; units: number;
  imageUrl?: string | null; active: boolean;
}
export interface PartnerShop {
  id: number; name: string; city: string; address: string; lat: number; lng: number; phone: string; openHours?: string | null;
  description?: string | null; verified: boolean; active: boolean; vehicles: PartnerVehicle[];
}
export interface RentalDashboard {
  stats: { shops: number; vehicles: number; pending: number; upcoming: number; earned: number };
  shops: PartnerShop[]; bookings: RentalBooking[];
}
export interface AdminShop { id: number; name: string; city: string; address: string; phone: string; ownerName: string; ownerEmail: string; verified: boolean; active: boolean; createdAt: string; }
