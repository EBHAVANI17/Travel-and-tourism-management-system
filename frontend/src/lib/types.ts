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
