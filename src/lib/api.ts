import type {
	AuthUser,
	DestinationPreset,
	ExpenseEntry,
	HotelOption,
	ItineraryItem,
	RouteOption,
	TripMood,
	TravelerProfile,
	PlacePhotoAttribution,
} from "@/types/trip";
import { VISUALS } from "@/data/visuals";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
const API_URL =
	configuredApiUrl ??
	(process.env.NODE_ENV === "development" ? "http://127.0.0.1:8000" : "");

const TOKEN_KEY = "wanderspark-access-token";

export class ApiError extends Error {
	constructor(
		message: string,
		public status: number,
	) {
		super(message);
	}
}

function getToken() {
	if (typeof window === "undefined") return null;
	return window.localStorage.getItem(TOKEN_KEY);
}

function setToken(token: string) {
	window.localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
	window.localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
	path: string,
	init: RequestInit = {},
	withAuth = true,
): Promise<T> {
	const headers = new Headers(init.headers);
	headers.set("Accept", "application/json");
	if (init.body && !headers.has("Content-Type")) {
		headers.set("Content-Type", "application/json");
	}
	if (withAuth) {
		const token = getToken();
		if (token) headers.set("Authorization", `Bearer ${token}`);
	}

	const response = await fetch(`${API_URL}${path}`, {
		...init,
		headers,
	});

	if (!response.ok) {
		let message = `Request failed (${response.status})`;
		try {
			const body = (await response.json()) as { detail?: string };
			if (body.detail) message = body.detail;
		} catch {
			// Keep the status-based message when the response has no JSON body.
		}
		throw new ApiError(message, response.status);
	}

	if (response.status === 204) return undefined as T;
	return (await response.json()) as T;
}

interface AuthResponse {
	user: AuthUser;
	access_token: string;
	token_type: "bearer";
}

interface ServerDestination {
	id: string;
	slug: string;
	title: string;
	destination: string;
	state_or_country: string;
	tagline: string;
	recommended_moods: TripMood[];
	ideal_days: number;
	base_budget_inr: number;
	latitude: number;
	longitude: number;
	highlights: string[];
	active: boolean;
}

interface ServerHotel {
	id: string;
	destination_id: string;
	name: string;
	price_per_night: number;
	rating: number;
	review_count?: number;
	amenities: string[];
	distance_from_center_km: number;
	latitude: number;
	longitude: number;
	google_maps_url: string;
	exact_address?: string;
	opening_hours?: string;
	nearby_restaurants?: ServerRestaurant[];
	price_source?: string;
	price_verified_at?: string | null;
}

export interface ItineraryDraftItem {
	day_number: number;
	sequence_order: number;
	item_type: ItineraryItem["type"];
	start_time: string;
	end_time: string;
	place_name: string;
	estimated_cost: number;
	notes: string;
}

export interface ItineraryDraft {
	items: ItineraryDraftItem[];
}

export type SwappableItineraryItemType = Exclude<
	ItineraryItem["type"],
	"transit"
>;

export interface ItinerarySwapOption {
	place_id: string;
	place_name: string;
	reason: string;
	rating: number;
	review_count: number;
}

interface ServerRestaurant {
	id: string;
	destination_id: string;
	name: string;
	rating: number;
	review_count?: number;
	review_summary: string;
	avg_cost_per_person: number;
	latitude: number;
	longitude: number;
	google_maps_url: string;
	exact_address?: string;
	opening_hours?: string;
	is_child_friendly: boolean;
	price_source?: string;
	price_verified_at?: string | null;
}

interface ServerAttraction {
	id: string;
	destination_id: string;
	name: string;
	rating: number;
	review_count: number;
	review_summary: string;
	avg_cost_per_person: number;
	recommended_idle_minutes: number;
	is_child_friendly: boolean;
	latitude: number;
	longitude: number;
	google_maps_url: string;
	exact_address?: string;
	primary_type?: string;
	opening_hours?: string;
}

interface ServerRoute {
	id: string;
	destination_id: string;
	route_name: string;
	mode: "flight" | "train" | "cab" | "self_drive";
	road_type: string;
	is_scenic: boolean;
	scenic_highlights?: string | null;
	duration_minutes: number;
	distance_km: number;
	estimated_toll_cost: number;
	estimated_fuel_or_ticket_cost: number;
	navigation_url: string;
}

interface ServerPlacePhoto {
	url: string;
	author_attributions: {
		display_name: string;
		uri?: string | null;
	}[];
}

interface ServerItineraryItem {
	id: string;
	trip_id: string;
	day_number: number;
	sequence_order: number;
	item_type: ItineraryItem["type"];
	start_time: string;
	end_time: string;
	place_name: string;
	estimated_cost: number;
	notes: string;
	place_rating?: number | null;
	place_review_count?: number | null;
	place_review_summary?: string | null;
	place_recommended_idle_minutes?: number | null;
	place_is_child_friendly?: boolean | null;
	place_latitude?: number | null;
	place_longitude?: number | null;
	place_google_maps_url?: string | null;
	place_category?: string | null;
	place_price_source?: string | null;
	place_avg_cost_per_person?: number | null;
	place_exact_address?: string | null;
	place_primary_type?: string | null;
	place_opening_hours?: string | null;
	place_price_verified_at?: string | null;
	place_amenities?: string[];
	place_distance_from_center_km?: number | null;
	place_photo_endpoint?: string | null;
	place_photos?: ServerPlacePhoto[];
}

interface ServerTrip {
	id: string;
	owner_user_id: string;
	destination_id: string;
	title: string;
	status: "planning" | "upcoming" | "completed" | "cancelled";
	planning_mode: "discover" | "destination" | "road_trip" | "curated";
	mood: TripMood | null;
	traveler_profile: TravelerProfile;
	group_size: number;
	total_budget_inr: number;
	created_at: string;
	updated_at: string;
}

interface ServerExpense {
	id: string;
	trip_id: string;
	description: string;
	amount_inr: number;
	paid_by_member_id: string;
	category: ExpenseEntry["category"];
	split_type: "equal" | "exact";
	created_by_user_id: string;
	splits: { member_id: string; share_inr: number }[];
}

interface ServerExpenseSummary {
	trip_id: string;
	total_inr: number;
	balances: {
		member_id: string;
		paid_inr: number;
		share_inr: number;
		balance_inr: number;
	}[];
	settlements: {
		from_member_id: string;
		to_member_id: string;
		amount_inr: number;
	}[];
}

export interface PublicTrip {
	title: string;
	destination_name: string;
	status: "planning" | "upcoming" | "completed" | "cancelled";
	traveler_profile: TravelerProfile;
	group_size: number;
	total_budget_inr: number;
	total_expenditure_inr: number;
	itinerary: {
		day_number: number;
		sequence_order: number;
		item_type: ItineraryItem["type"];
		place_name: string;
		estimated_cost: number;
		notes: string;
	}[];
}

interface ServerProgress {
	trip_id: string;
	status: string;
	completion_percent: number;
	next_stop_item_id: string | null;
	next_stop_name: string | null;
	scheduled_at: string | null;
	distance_km: number | null;
	on_time_status: string;
	margin_minutes: number | null;
}

interface ServerHistory {
	id: string;
	destination: string;
	date: string;
	status: "completed" | "upcoming";
	travelers: number;
	expenditure: number;
}

export interface TripMember {
	id: string;
	user_id: string;
	role: "owner" | "member";
	display_name: string;
}

function mapDestination(destination: ServerDestination): DestinationPreset {
	return {
		id: destination.id,
		title: destination.title,
		destination: destination.destination,
		stateOrCountry: destination.state_or_country,
		tagline: destination.tagline,
		recommendedMoods: destination.recommended_moods,
		idealDays: destination.ideal_days,
		baseBudgetINR: destination.base_budget_inr,
		coordinates: {
			lat: destination.latitude,
			lng: destination.longitude,
		},
		highlights: destination.highlights,
		isSettlement: destination.slug.startsWith("geonames-"),
		hotels: [],
		routeOptions: [],
		itinerary: [],
		attractions: [],
	};
}

function mapHotel(hotel: ServerHotel): HotelOption {
	return {
		id: hotel.id,
		name: hotel.name,
		category: "hotel",
		rating: hotel.rating,
		reviewCount: hotel.review_count ?? 0,
		reviewSummary: "",
		priceLevel: 2,
		avgCostPerPerson: hotel.price_per_night,
		recommendedIdleMinutes: 0,
		isChildFriendly: true,
		tags: hotel.amenities,
		coordinates: {
			lat: hotel.latitude,
			lng: hotel.longitude,
		},
		googleMapsUrl: hotel.google_maps_url,
		exactAddress: hotel.exact_address || undefined,
		openingHours: hotel.opening_hours || undefined,
		pricePerNight: hotel.price_per_night,
		amenities: hotel.amenities,
		distanceFromCenterKm: hotel.distance_from_center_km,
		priceSource: hotel.price_source,
		priceVerifiedAt: hotel.price_verified_at || undefined,
		photoEndpoint: `/api/v1/destinations/places/hotels/${hotel.id}/photos`,
		nearbyRestaurants: (hotel.nearby_restaurants || []).map((restaurant) => ({
			id: restaurant.id,
			name: restaurant.name,
			category: "restaurant",
			rating: restaurant.rating,
			reviewCount: restaurant.review_count ?? 0,
			reviewSummary: restaurant.review_summary,
			priceSource: restaurant.price_source,
			priceVerifiedAt: restaurant.price_verified_at || undefined,
			priceLevel: 2,
			avgCostPerPerson: restaurant.avg_cost_per_person,
			recommendedIdleMinutes: 45,
			isChildFriendly: restaurant.is_child_friendly,
			tags: [],
			coordinates: {
				lat: restaurant.latitude,
				lng: restaurant.longitude,
			},
			googleMapsUrl: restaurant.google_maps_url,
			exactAddress: restaurant.exact_address || undefined,
			openingHours: restaurant.opening_hours || undefined,
		})),
		bookingLinks: [],
	};
}

const ROUTE_MODE_IMAGES: Record<RouteOption["mode"], string[]> = {
	flight: [VISUALS.flight, VISUALS.flightWing],
	train: [VISUALS.train],
	cab: [VISUALS.jaipurRoad, VISUALS.jaipurRoadHighway],
	self_drive: [VISUALS.coorgRoad, VISUALS.forestRoad, VISUALS.forestRoadCurve],
};

function mapRoute(
	route: ServerRoute,
	index: number,
	fallbackRoutes: RouteOption[],
): RouteOption {
	const matchingRoutes = fallbackRoutes.filter(
		(fallback) => fallback.mode === route.mode,
	);
	const visualFallback =
		matchingRoutes.find((fallback) => fallback.isScenic === route.is_scenic) ||
		matchingRoutes[index % Math.max(matchingRoutes.length, 1)];
	const imageUrls =
		visualFallback?.imageUrls ||
		(visualFallback?.imageUrl
			? [visualFallback.imageUrl]
			: ROUTE_MODE_IMAGES[route.mode]);
	return {
		id: route.id,
		routeName: route.route_name,
		mode: route.mode,
		roadType: route.road_type,
		isScenic: route.is_scenic,
		scenicHighlights: route.scenic_highlights || undefined,
		durationMinutes: route.duration_minutes,
		distanceKm: route.distance_km,
		estimatedTollCost: route.estimated_toll_cost,
		estimatedFuelOrTicketCost:
			route.estimated_fuel_or_ticket_cost,
		navigationDeepLink: route.navigation_url,
		imageUrl: visualFallback?.imageUrl || imageUrls[0],
		imageUrls,
	};
}

function mapPlacePhotos(photos: ServerPlacePhoto[] = []) {
	return {
		imageUrls: photos.map((photo) => `${API_URL}${photo.url}`),
		photoAttributions: photos.flatMap((photo) =>
			photo.author_attributions.map(
				(attribution): PlacePhotoAttribution => ({
					displayName: attribution.display_name,
					uri: attribution.uri || undefined,
				}),
			),
		),
	};
}

function mapItineraryItem(
	item: ServerItineraryItem,
	effectiveTravelers: number,
): ItineraryItem {
	const costPerPerson =
		item.place_avg_cost_per_person ??
		(effectiveTravelers > 0
			? Math.round(item.estimated_cost / effectiveTravelers)
			: item.estimated_cost);
	const category =
		item.place_category === "hotel"
			? "hotel"
			: item.place_category === "restaurant"
				? "restaurant"
				: "attraction";
	const idleMinutes =
		item.place_recommended_idle_minutes ??
		(item.item_type === "activity"
			? 90
			: item.item_type === "stay"
				? 0
				: 45);
	const photos = mapPlacePhotos(item.place_photos);
	return {
		id: item.id,
		dayNumber: item.day_number,
		sequenceOrder: item.sequence_order,
		type: item.item_type,
		startTime: item.start_time,
		endTime: item.end_time,
		place: {
			id: item.id,
			name: item.place_name,
			category,
			rating: item.place_rating ?? 0,
			reviewCount: item.place_review_count ?? 0,
			reviewSummary:
				item.place_review_summary ||
				`Visit ${item.place_name} during this scheduled stop.`,
			priceLevel: 1,
			avgCostPerPerson: costPerPerson,
			recommendedIdleMinutes: idleMinutes,
			isChildFriendly: item.place_is_child_friendly ?? undefined,
			tags: [],
			coordinates: {
				lat: item.place_latitude ?? 0,
				lng: item.place_longitude ?? 0,
			},
			googleMapsUrl: item.place_google_maps_url || "",
			priceSource: item.place_price_source || undefined,
			priceVerifiedAt: item.place_price_verified_at || undefined,
			amenities: item.place_amenities || [],
			distanceFromCenterKm:
				item.place_distance_from_center_km ?? undefined,
			exactAddress: item.place_exact_address || undefined,
			primaryType: item.place_primary_type || undefined,
			openingHours: item.place_opening_hours || undefined,
			...photos,
			photoEndpoint: item.place_photo_endpoint || undefined,
		},
		estimatedCost: item.estimated_cost,
		notes: item.notes,
		smartSwapAlternatives: [],
	};
}

function mapExpense(expense: ServerExpense): ExpenseEntry {
	return {
		id: expense.id,
		description: expense.description,
		amount: expense.amount_inr,
		paidByTraveler: 1,
		category: expense.category,
	};
}

export const api = {
	getToken,
	clearToken,

	auth: {
		async signup(payload: {
			name: string;
			email: string;
			phone: string;
			address: string;
			password: string;
		}) {
			const response = await request<AuthResponse>(
				"/api/v1/auth/signup",
				{
					method: "POST",
					body: JSON.stringify(payload),
				},
				false,
			);
			setToken(response.access_token);
			return response.user;
		},
		async login(email: string, password: string) {
			const response = await request<AuthResponse>(
				"/api/v1/auth/login",
				{
					method: "POST",
					body: JSON.stringify({ email, password }),
				},
				false,
			);
			setToken(response.access_token);
			return response.user;
		},
		me() {
			return request<AuthUser>("/api/v1/users/me");
		},
		logout() {
			clearToken();
		},
	},

	async destinations() {
		const destinations = await request<ServerDestination[]>(
			"/api/v1/destinations",
			{},
			false,
		);
		return destinations.map(mapDestination);
	},
	async searchDestinations(query: string) {
		const searchParams = new URLSearchParams({
			q: query,
			limit: "30",
		});
		const destinations = await request<ServerDestination[]>(
			`/api/v1/destinations?${searchParams}`,
			{},
			false,
		);
		return destinations.map(mapDestination);
	},
	async destinationDetail(
		destinationId: string,
		fallbackRoutes: RouteOption[] = [],
	) {
		const [hotels, routes, attractions] = await Promise.all([
			request<ServerHotel[]>(
				`/api/v1/destinations/${destinationId}/hotels`,
				{},
				false,
			),
			request<ServerRoute[]>(
				`/api/v1/destinations/${destinationId}/routes`,
				{},
				false,
			),
			request<ServerAttraction[]>(
				`/api/v1/destinations/${destinationId}/attractions`,
				{},
				false,
			),
		]);
		return {
			hotels: hotels.map(mapHotel),
			routes: routes.map((route, index) =>
				mapRoute(route, index, fallbackRoutes),
			),
			attractions: attractions.map((attraction) => ({
				id: attraction.id,
				name: attraction.name,
				category: "attraction" as const,
				rating: attraction.rating,
				reviewCount: attraction.review_count,
				reviewSummary: attraction.review_summary,
				priceLevel: (attraction.avg_cost_per_person > 500 ? 2 : 1) as
					| 1
					| 2,
				avgCostPerPerson: attraction.avg_cost_per_person,
				recommendedIdleMinutes: attraction.recommended_idle_minutes,
				isChildFriendly: attraction.is_child_friendly,
				tags: [],
				coordinates: {
					lat: attraction.latitude,
					lng: attraction.longitude,
				},
				googleMapsUrl: attraction.google_maps_url,
				exactAddress: attraction.exact_address || undefined,
				primaryType: attraction.primary_type || undefined,
				openingHours: attraction.opening_hours || undefined,
			})),
		};
	},

	placePhotos(endpoint: string) {
		return request<ServerPlacePhoto[]>(endpoint, {}, false).then(
			mapPlacePhotos,
		);
	},

	trips: {
		list() {
			return request<ServerTrip[]>("/api/v1/trips");
		},
		create(payload: {
			destination_id: string;
			title: string;
			planning_mode: "discover" | "destination" | "road_trip" | "curated";
			mood: TripMood | null;
			traveler_profile: TravelerProfile;
			group_size: number;
			total_budget_inr: number;
		}) {
			return request<ServerTrip>("/api/v1/trips", {
				method: "POST",
				body: JSON.stringify(payload),
			});
		},
		update(tripId: string, payload: Record<string, unknown>) {
			return request<ServerTrip>(`/api/v1/trips/${tripId}`, {
				method: "PATCH",
				body: JSON.stringify(payload),
			});
		},
		history() {
			return request<ServerHistory[]>("/api/v1/trips/history");
		},
		members(tripId: string) {
			return request<TripMember[]>(
				`/api/v1/trips/${tripId}/members`,
			);
		},
	},

	itinerary: {
		draft(
			tripId: string,
			swap?: {
				placeName: string;
				replacementPlaceName: string;
				replacementPlaceId: string;
				itemType: SwappableItineraryItemType;
			},
		) {
			return request<ItineraryDraft>(
				`/api/v1/trips/${tripId}/itinerary/draft`,
				{
					method: "POST",
					body: JSON.stringify({
						replace_place_name: swap?.placeName || null,
						replacement_place_name:
							swap?.replacementPlaceName || null,
						replacement_place_id: swap?.replacementPlaceId || null,
						replacement_item_type: swap?.itemType || null,
					}),
				},
			);
		},
		swapOptions(
			tripId: string,
			itemType: SwappableItineraryItemType,
			placeName: string,
		) {
			return request<ItinerarySwapOption[]>(
				`/api/v1/trips/${tripId}/itinerary/swap-options`,
				{
					method: "POST",
					body: JSON.stringify({
						item_type: itemType,
						place_name: placeName,
					}),
				},
			);
		},
		list(tripId: string, effectiveTravelers: number) {
			return request<ServerItineraryItem[]>(
				`/api/v1/trips/${tripId}/itinerary`,
			).then((items) =>
				items.map((item) =>
					mapItineraryItem(item, effectiveTravelers),
				),
			);
		},
		replace(tripId: string, items: ItineraryDraftItem[]) {
			return request<void>(
				`/api/v1/trips/${tripId}/itinerary`,
				{
					method: "PUT",
					body: JSON.stringify({ items }),
				},
			);
		},
		create(
			tripId: string,
			payload: {
				day_number: number;
				sequence_order: number;
				item_type: ItineraryItem["type"];
				start_time: string;
				end_time: string;
				place_name: string;
				estimated_cost: number;
				notes: string;
			},
		) {
			return request<ServerItineraryItem>(
				`/api/v1/trips/${tripId}/itinerary`,
				{
					method: "POST",
					body: JSON.stringify(payload),
				},
			);
		},
		update(
			tripId: string,
			itemId: string,
			payload: Record<string, unknown>,
		) {
			return request<ServerItineraryItem>(
				`/api/v1/trips/${tripId}/itinerary/${itemId}`,
				{
					method: "PATCH",
					body: JSON.stringify(payload),
				},
			);
		},
		delete(tripId: string, itemId: string) {
			return request<void>(
				`/api/v1/trips/${tripId}/itinerary/${itemId}`,
				{ method: "DELETE" },
			);
		},
	},

	expenses: {
		list(tripId: string) {
			return request<ServerExpense[]>(
				`/api/v1/trips/${tripId}/expenses`,
			).then((items) => items.map(mapExpense));
		},
		create(
			tripId: string,
			payload: {
				description: string;
				amount_inr: number;
				paid_by_member_id: string;
				category: ExpenseEntry["category"];
				split_type: "equal";
				participant_member_ids: string[];
			},
		) {
			return request<ServerExpense>(
				`/api/v1/trips/${tripId}/expenses`,
				{
					method: "POST",
					body: JSON.stringify(payload),
				},
			).then(mapExpense);
		},
		update(
			tripId: string,
			expenseId: string,
			payload: Record<string, unknown>,
		) {
			return request<ServerExpense>(
				`/api/v1/trips/${tripId}/expenses/${expenseId}`,
				{
					method: "PATCH",
					body: JSON.stringify(payload),
				},
			).then(mapExpense);
		},
		delete(tripId: string, expenseId: string) {
			return request<void>(
				`/api/v1/trips/${tripId}/expenses/${expenseId}`,
				{ method: "DELETE" },
			);
		},
		summary(tripId: string) {
			return request<ServerExpenseSummary>(
				`/api/v1/trips/${tripId}/expense-summary`,
			);
		},
	},

	progress: {
		get(tripId: string) {
			return request<ServerProgress>(
				`/api/v1/trips/${tripId}/progress`,
			);
		},
		location(
			tripId: string,
			payload: {
				latitude: number;
				longitude: number;
				accuracy_meters?: number;
				captured_at: string;
			},
		) {
			return request<{ status: string }>(
				`/api/v1/trips/${tripId}/location`,
				{
					method: "POST",
					body: JSON.stringify(payload),
				},
			);
		},
		deleteHistory(tripId: string) {
			return request<void>(
				`/api/v1/trips/${tripId}/location-history`,
				{ method: "DELETE" },
			);
		},
		arrived(tripId: string, itemId: string) {
			return request<ServerProgress>(
				`/api/v1/trips/${tripId}/progress/arrived`,
				{
					method: "POST",
					body: JSON.stringify({ item_id: itemId }),
				},
			);
		},
		departed(tripId: string, itemId: string) {
			return request<ServerProgress>(
				`/api/v1/trips/${tripId}/progress/departed`,
				{
					method: "POST",
					body: JSON.stringify({ item_id: itemId }),
				},
			);
		},
	},

	sharing: {
		create(tripId: string) {
			return request<{ id: string; token: string }>(
				`/api/v1/trips/${tripId}/share-links`,
				{
					method: "POST",
					body: JSON.stringify({}),
				},
			);
		},
		revoke(tripId: string, shareId: string) {
			return request<void>(
				`/api/v1/trips/${tripId}/share-links/${shareId}`,
				{ method: "DELETE" },
			);
		},
		public(token: string) {
			return request<PublicTrip>(
				`/api/v1/shared-trips/${encodeURIComponent(token)}`,
				{},
				false,
			);
		},
	},
};
