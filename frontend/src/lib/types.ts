/** Online payment state of a booking; absent when it wasn't paid online. */
export type PaymentState = "PAID" | "REFUNDING" | "REFUNDED";

export type Role = "TRAVELER" | "AGENCY" | "RENTAL" | "HOTEL" | "ADMIN";
export type BookingStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED";

export interface User { id: number; fullName: string; username: string; email: string; phone?: string; role: Role; companyName?: string; }

export interface PackageCard {
  id: number; name: string; location: string; category: string; summary: string; price: number;
  durationDays: number; imageUrl: string; featured: boolean; ratingAvg: number; ratingCount: number; startFrom?: string | null;
}

export interface Review { id: number; authorName: string; packageId: number; packageName: string; rating: number; comment: string; createdAt: string; }

export interface PackageDetail extends PackageCard {
  lat?: number; lng?: number;
  description: string; itinerary: string[]; inclusions: string[]; exclusions: string[]; travelTips: string[];
  bestSeason?: string; maxGroup: number; availableFrom: string; availableTo: string; active: boolean;
  agencyName: string; agencyId?: number | null; reviews: Review[]; canReview?: boolean;
}

export interface Booking {
  id: number; reference: string; packageId: number; packageName: string; location: string; imageUrl: string;
  durationDays: number; travelDate: string; returnDate: string; travelers: number; totalAmount: number;
  contactPhone: string; specialRequests?: string; status: BookingStatus; cancellable: boolean; createdAt: string;
  customerName?: string; customerEmail?: string;
  payment?: PaymentState | null;
}

export interface Stats { packages: number; destinations: number; travellers: number; reviews: number; }
export interface Home { featured: PackageCard[]; categories: string[]; stats: Stats; testimonials: Review[]; }

export interface PackageForm {
  name: string; location: string; startFrom?: string | null; category: string; summary: string; description: string; itinerary?: string;
  inclusions?: string; exclusions?: string; travelTips?: string; bestSeason?: string; price: number | string;
  durationDays: number | string; maxGroup: number | string; availableFrom: string; availableTo: string; imageUrl: string; featured: boolean;
}

export interface PartnerPackage { id: number; name: string; location: string; category: string; price: number; durationDays: number; active: boolean; featured: boolean; ratingAvg: number; ratingCount: number; }
export interface Dashboard { revenue: number; pending: number; travellers: number; packages: PartnerPackage[]; bookings: Booking[]; }

// ---------- Explore nearby ----------
export type PlaceCategory = "SIGHT" | "FOOD" | "STAY" | "TEMPLE" | "MALL" | "PARK" | "MARKET" | "TRANSIT" | "HEALTH";
export type TravelMode = "WALK" | "METRO" | "AUTO" | "CAB" | "SCOOTER" | "CAR" | "TRAIN" | "FLIGHT";

export interface PlaceCard {
  id: number; city: string; name: string; category: PlaceCategory; summary: string;
  lat: number; lng: number; address?: string; openHours?: string; entryFee?: string; source?: "TRAVVY" | "OSM"; website?: string; phone?: string;
}
export interface TravelOption {
  mode: TravelMode; label: string; minutes: number; fareMin: number; fareMax: number; perDay: boolean;
  vehicles: number; fromStation?: string; toStation?: string; notes?: string;
}
export interface TravelPlan { straightKm: number; roadKm: number; options: TravelOption[]; recommended?: TravelMode; why?: string; currency?: string; }
export interface NearbyPlace { place: PlaceCard; distanceKm: number; roadKm: number; best?: TravelOption; currency?: string; }
export interface NearbyResult { lat: number; lng: number; radiusKm: number; people: number; near?: string; live: "OFF" | "OK" | "UNAVAILABLE"; results: NearbyPlace[]; }
/** a starting point found by search: a city, or one of our landmarks */
export interface Spot { name: string; area: string; countryCode?: string; kind: "CITY" | PlaceCategory; lat: number; lng: number; }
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
  openHours?: string | null; phone: string; description?: string | null; fromPerDay?: number | null; vehicles: VehicleCard[]; timeZone: string;
}
export interface NearbyShops { lat: number; lng: number; radiusKm: number; start?: string | null; end?: string | null; shops: ShopCard[]; }
export interface QuoteView { vehicleId: number; quote: RentalQuote; available: number; }
export interface RentalBooking {
  id: number; reference: string; vehicleId: number; type: VehicleType; typeLabel: string; model: string; shopId: number; shopName: string;
  shopAddress: string; shopPhone: string; shopLat: number; shopLng: number; timeZone: string; startAt: string; endAt: string; units: number;
  totalAmount: number; deposit: number; contactPhone: string; notes?: string | null; status: BookingStatus; cancellable: boolean;
  createdAt: string; customerName?: string | null; customerEmail?: string | null;
  imageUrl?: string | null;
  payment?: PaymentState | null;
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

// ---------- hotels and homestays ----------
export type HotelKind = "HOTEL" | "HOMESTAY" | "HOSTEL" | "RESORT";
export interface StayQuote { nights: number; weekendNights: number; perRoom: number; rooms: number; total: number; breakdown: string; }
export interface RoomCard {
  id: number; name: string; beds?: string | null; capacity: number; pricePerNight: number; weekendPrice?: number | null;
  breakfastIncluded: boolean; totalRooms: number; available?: number | null; roomsNeeded: number; quote?: StayQuote | null; quoteError?: string | null;
}
export interface HotelCard {
  id: number; kind: HotelKind; kindLabel: string; name: string; city: string; stars?: number | null; address: string; lat: number; lng: number;
  distanceKm?: number | null; verified: boolean; phone: string; checkIn: string; checkOut: string; amenities: string[];
  houseRules?: string | null; description?: string | null; imageUrl?: string | null; fromPerNight?: number | null; rooms: RoomCard[]; timeZone: string;
}
export interface NearbyStays { lat: number; lng: number; radiusKm: number; checkIn?: string | null; checkOut?: string | null; guests: number; hotels: HotelCard[]; }
export interface StayQuoteView { roomId: number; quote: StayQuote; available: number; }
export interface StayBooking {
  id: number; reference: string; roomId: number; roomName: string; hotelId: number; hotelName: string; kind: HotelKind; hotelAddress: string;
  hotelPhone: string; hotelLat: number; hotelLng: number; hotelCheckIn: string; hotelCheckOut: string; checkIn: string; checkOut: string;
  nights: number; rooms: number; guests: number; breakfastIncluded: boolean; totalAmount: number; contactPhone: string; notes?: string | null;
  status: BookingStatus; cancellable: boolean; createdAt: string; customerName?: string | null; customerEmail?: string | null;
  imageUrl?: string | null;
  payment?: PaymentState | null;
}
export interface PartnerRoom {
  id: number; hotelId: number; name: string; beds?: string | null; capacity: number; pricePerNight: number; weekendPrice?: number | null;
  breakfastIncluded: boolean; totalRooms: number; active: boolean;
}
export interface PartnerHotel {
  id: number; kind: HotelKind; kindLabel: string; name: string; city: string; stars?: number | null; lat: number; lng: number; address: string;
  phone: string; checkIn: string; checkOut: string; amenities?: string | null; houseRules?: string | null; description?: string | null;
  imageUrl?: string | null; verified: boolean; active: boolean; rooms: PartnerRoom[];
}
export interface HotelDashboard {
  stats: { properties: number; rooms: number; pending: number; arrivingSoon: number; earned: number };
  hotels: PartnerHotel[]; bookings: StayBooking[];
}
export interface AdminHotel { id: number; kind: HotelKind; name: string; city: string; address: string; phone: string; ownerName: string; ownerEmail: string; verified: boolean; active: boolean; createdAt: string; }

// ---------- payments ----------
export type BookingKind = "PACKAGE" | "RENTAL" | "STAY";
export interface PayConfig { enabled: boolean; provider?: "RAZORPAY" | "DEMO" | null; keyId?: string | null; }
export interface PayOrder { orderId: string; amountPaise: number; currency: string; provider: "RAZORPAY" | "DEMO"; keyId: string; reference: string; description: string; name: string; email: string; contact?: string | null; }
export interface PaymentResult { reference: string; status: PaymentState; amountPaise: number; paymentId?: string | null; paidAt?: string | null; }

// ---------- admin operations ----------
export interface OpsOverview {
  emailMode: "smtp" | "log"; smsMode: "twilio" | "log"; paymentProvider: "RAZORPAY" | "DEMO" | "OFF";
  counts: { messagesPending: number; messagesFailed: number; messagesSent24h: number; paid24h: number; paidPaise24h: number; refundsPending: number };
  failedMessages: { id: number; channel: "EMAIL" | "SMS"; recipient: string; subject?: string | null; attempts: number; lastError?: string | null; createdAt: string }[];
  refundsWaiting: { id: number; bookingKind: string; bookingId: number; amountPaise: number; provider: string; paymentId?: string | null; note?: string | null; since: string }[];
}

// ---------- partner payouts (amounts in paise) ----------
export type PayoutMethod = "UPI" | "BANK_IN" | "BANK_INT";
export type EarningState = "UPCOMING" | "TO_COMPLETE" | "WAITING" | "ON_HOLD" | "READY" | "SENDING" | "PAID_OUT";
export interface PayoutAccount { method: PayoutMethod; holder: string; masked: string; updatedAt: string; }
export interface EarningLine {
  paymentId: number; reference: string; item: string; state: EarningState; grossPaise: number; commissionPaise: number; netPaise: number;
  paidAt: string; dueAt: string; payoutId?: number | null;
}
export interface Payout {
  id: number; status: "CREATED" | "PAID" | "CANCELLED"; grossPaise: number; commissionPaise: number; netPaise: number; masked: string;
  reference?: string | null; bookings: number; createdAt: string; closedAt?: string | null;
}
export interface PayoutDetail { payout: Payout; lines: EarningLine[]; }
export interface MyPayouts {
  commissionPercent: number; holdDays: number; demo: boolean; account?: PayoutAccount | null;
  netPaise: Record<EarningState, number>; lines: EarningLine[]; payouts: Payout[];
}
export interface AdminPayout { payout: Payout; partnerId: number; partnerName: string; holder: string; }
export interface AdminPayouts {
  demo: boolean; toSend: AdminPayout[]; recent: AdminPayout[];
  due: { partnerId: number; name: string; email: string; account?: PayoutAccount | null; netPaise: number; lines: EarningLine[] }[];
}

// ---------- travel agencies and messages ----------
export interface AgencyForm { about?: string | null; address: string; city: string; country: string; phone: string; whatsapp?: string | null; website?: string | null; languages?: string | null; sinceYear?: number | null; lat?: number | null; lng?: number | null; }
export interface AgencyCard {
  id: number; name: string; city?: string | null; country?: string | null; about?: string | null; verified: boolean; imageUrl?: string | null;
  trips: number; goesTo: string[]; startsFrom: string[]; fromPrice?: number | null; ratingAvg: number; ratingCount: number;
}
export interface AgencyPage { id: number; name: string; contact?: AgencyForm | null; verified: boolean; ratingAvg: number; ratingCount: number; trips: PackageCard[]; reviews: Review[]; }
export interface AdminAgency { id: number; name: string; address: string; city: string; country: string; phone: string; ownerName: string; ownerEmail: string; trips: number; verified: boolean; }
export interface ChatCard { id: number; with: string; agencyId?: number | null; last: string; lastMine: boolean; lastAt: string; unread: number; }
export interface Chat { id: number; with: string; agencyId?: number | null; lines: { id: number; mine: boolean; body: string; packageId?: number | null; packageName?: string | null; at: string }[]; }
