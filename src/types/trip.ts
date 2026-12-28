export type TripMood = "relaxed" | "action_packed" | "adventure" | "cultural";
export type TravelerProfile = "solo" | "couple" | "group" | "family_with_child";
export type ItineraryItemType =
	| "stay"
	| "activity"
	| "breakfast"
	| "lunch"
	| "snack"
	| "dinner"
	| "transit";
export type TransitMode = "flight" | "train" | "cab" | "self_drive";
export type DistanceRange = "any" | "100" | "300" | "500" | "1000";

export interface Coordinates {
	lat: number;
	lng: number;
}

export interface PlacePhotoAttribution {
	displayName: string;
	uri?: string;
}

export interface Place {
	id: string;
	name: string;
	category: "attraction" | "hotel" | "restaurant" | "cafe";
	rating: number;
	reviewCount: number;
	reviewSummary: string;
	priceLevel: 1 | 2 | 3 | 4;
	avgCostPerPerson: number;
	recommendedIdleMinutes: number;
	isChildFriendly?: boolean;
	childFriendlyNotes?: string;
	tags: string[];
	coordinates: Coordinates;
	googleMapsUrl: string;
	imageUrl?: string;
	imageUrls?: string[];
	photoAttributions?: PlacePhotoAttribution[];
	photoEndpoint?: string;
	priceSource?: string;
	priceVerifiedAt?: string;
	amenities?: string[];
	distanceFromCenterKm?: number;
	exactAddress?: string;
	primaryType?: string;
	openingHours?: string;
}

export interface ItineraryItem {
	id: string;
	dayNumber: number;
	sequenceOrder: number;
	type: ItineraryItemType;
	startTime: string;
	endTime: string;
	place: Place;
	estimatedCost: number;
	notes: string;
	smartSwapAlternatives: Place[];
}

export interface BookingAggregatorLink {
	platform: string;
	price: number;
	url: string;
}

export interface RouteOption {
	id: string;
	routeName: string;
	mode: TransitMode;
	roadType: string;
	isScenic: boolean;
	scenicHighlights?: string;
	durationMinutes: number;
	distanceKm: number;
	estimatedTollCost: number;
	estimatedFuelOrTicketCost: number;
	navigationDeepLink: string;
	bookingAggregators?: BookingAggregatorLink[];
	imageUrl?: string;
	imageUrls?: string[];
}

export interface HotelBookingLink {
	platform: string;
	pricePerNight: number;
	url: string;
}

export interface HotelOption extends Place {
	pricePerNight: number;
	priceSource?: string;
	priceVerifiedAt?: string;
	amenities: string[];
	distanceFromCenterKm: number;
	nearbyRestaurants: Place[];
	bookingLinks: HotelBookingLink[];
}

export interface DestinationPreset {
	id: string;
	title: string;
	destination: string;
	stateOrCountry: string;
	tagline: string;
	recommendedMoods: TripMood[];
	idealDays: number;
	baseBudgetINR: number;
	coordinates: Coordinates;
	highlights: string[];
	isSettlement?: boolean;
	hotels: HotelOption[];
	routeOptions: RouteOption[];
	itinerary: ItineraryItem[];
	attractions?: Place[];
}

export interface CostBreakdown {
	stayCost: number;
	transitBase: number;
	foodCost: number;
	activityCost: number;
	grandTotal: number;
	perPerson: number;
	remaining: number;
	nights: number;
	roomsNeeded: number;
}

export interface ExpenseEntry {
	id: string;
	description: string;
	amount: number;
	paidByTraveler: number;
	category: "stay" | "transport" | "food" | "activity" | "other";
}

export interface AuthUser {
	id: string;
	name: string;
	email: string;
	phone: string;
	address: string;
	provider: "email" | "google";
}

export interface HistoricalTrip {
	id: string;
	destination: string;
	date: string;
	status: "completed" | "upcoming";
	travelers: number;
	expenditure: number;
}
