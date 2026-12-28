"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
	Clock,
	Compass,
	Hotel,
	Car,
	MapPin,
	Navigation,
	Wallet,
	SlidersHorizontal,
} from "lucide-react";
import { MOCK_DESTINATIONS } from "@/data/mockTripData";
import { api } from "@/lib/api";
import type {
	ItinerarySwapOption,
} from "@/lib/api";
import {
	CostBreakdown,
	Coordinates,
	DestinationPreset,
	DistanceRange,
	ExpenseEntry,
	AuthUser,
	HistoricalTrip,
	ItineraryItem,
	TravelerProfile,
	TripMood,
} from "@/types/trip";
import {
	getDistanceKm,
	getStopVisitKey,
	isTrackableStop,
	MAX_STOP_LOCATION_ACCURACY_METERS,
	STOP_ARRIVAL_RADIUS_KM,
} from "@/utils/geo";
import { TripHeader } from "./TripHeader";
import { TripSetup } from "./TripSetup";
import { TripWelcome } from "./TripWelcome";
import type { PlanningMode } from "./TripWelcome";
import dynamic from "next/dynamic";

const ItineraryTimeline = dynamic(() =>
	import("./ItineraryTimeline").then((module) => module.ItineraryTimeline),
);
const StaysAndDining = dynamic(() =>
	import("./StaysAndDining").then((module) => module.StaysAndDining),
);
const RouteComparison = dynamic(() =>
	import("./RouteComparison").then((module) => module.RouteComparison),
);
const BudgetSummary = dynamic(() =>
	import("./BudgetSummary").then((module) => module.BudgetSummary),
);
const TripProgress = dynamic(() =>
	import("./TripProgress").then((module) => module.TripProgress),
);
const AuthScreen = dynamic(() =>
	import("./AuthScreen").then((module) => module.AuthScreen),
);
const TripHistory = dynamic(() =>
	import("./TripHistory").then((module) => module.TripHistory),
);

type AppScreen = "welcome" | "setup" | "workspace" | "auth" | "history";
type ActiveTab = "itinerary" | "stays" | "routes" | "progress" | "budget";

const DEFAULT_HISTORY: HistoricalTrip[] = [
	{
		id: "history-jaipur",
		destination: "Jaipur",
		date: "12 Feb 2026",
		status: "completed",
		travelers: 2,
		expenditure: 28600,
	},
	{
		id: "history-coorg",
		destination: "Coorg",
		date: "18 Apr 2026",
		status: "upcoming",
		travelers: 4,
		expenditure: 34200,
	},
];

export default function TripPlannerApp() {
	const [screen, setScreen] = useState<AppScreen>("welcome");
	const [planningMode, setPlanningMode] = useState<PlanningMode>("discover");
	const [selectedMood, setSelectedMood] = useState<TripMood>("relaxed");
	const [distanceRange, setDistanceRange] = useState<DistanceRange>("any");
	const [currentCoordinates, setCurrentCoordinates] =
		useState<Coordinates | null>(null);
	const [isLocating, setIsLocating] = useState(false);
	const [locationError, setLocationError] = useState("");
	const [travelerProfile, setTravelerProfile] =
		useState<TravelerProfile>("family_with_child");
	const [groupSize, setGroupSize] = useState<number>(4);
	const [totalBudget, setTotalBudget] = useState<number>(35000);
	const [selectedDestId, setSelectedDestId] = useState<string>(
		MOCK_DESTINATIONS[0].id,
	);
	const [activeTab, setActiveTab] = useState<ActiveTab>("itinerary");
	const [selectedHotelId, setSelectedHotelId] = useState<string>(
		MOCK_DESTINATIONS[0].hotels[0].id,
	);
	const [selectedRouteId, setSelectedRouteId] = useState<string>(
		MOCK_DESTINATIONS[0].routeOptions[0].id,
	);
	const [swapOptionsByItemId, setSwapOptionsByItemId] = useState<
		Record<string, ItinerarySwapOption[]>
	>({});
	const [loadingSwapItemId, setLoadingSwapItemId] = useState<string | null>(
		null,
	);
	const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
	const [tripStarted, setTripStarted] = useState(false);
	const [currentLocation, setCurrentLocation] = useState<Coordinates | null>(
		null,
	);
	const [locationAccuracyMeters, setLocationAccuracyMeters] = useState<
		number | null
	>(null);
	const [isLocationTracking, setIsLocationTracking] = useState(false);
	const [tripLocationError, setTripLocationError] = useState("");
	const [visitedStopIds, setVisitedStopIds] = useState<string[]>([]);
	const [authMode, setAuthMode] = useState<"login" | "signup">("login");
	const [authUser, setAuthUser] = useState<AuthUser | null>(null);
	const [history, setHistory] = useState<HistoricalTrip[]>(DEFAULT_HISTORY);
	const [destinations, setDestinations] =
		useState<DestinationPreset[]>(MOCK_DESTINATIONS);
	const [currentTripId, setCurrentTripId] = useState<string | null>(null);
	const [serverItinerary, setServerItinerary] = useState<ItineraryItem[]>([]);
	const [ownerMemberId, setOwnerMemberId] = useState<string | null>(null);
	const [apiError, setApiError] = useState("");
	const [isGeneratingDraft, setIsGeneratingDraft] = useState(false);
	const [autoDraftStarted, setAutoDraftStarted] = useState(false);
	const [draftGenerationFailed, setDraftGenerationFailed] = useState(false);
	const [shouldAutoGenerateItinerary, setShouldAutoGenerateItinerary] =
		useState(false);
	const [resumeWorkspaceAfterAuth, setResumeWorkspaceAfterAuth] =
		useState(false);
	const initialDraftInFlight = useRef(false);
	const locationWatchId = useRef<number | null>(null);
	const lastLocationPostedAt = useRef(0);
	const visitedStopIdsRef = useRef<Set<string>>(new Set());
	const trackableStopsRef = useRef<ItineraryItem[]>([]);

	useEffect(() => {
		const timer = window.setTimeout(() => {
			if (!api.getToken()) return;
			void api.auth
				.me()
				.then((user) => {
					setAuthUser(user);
					return api.trips.history();
				})
				.then((serverHistory) => setHistory(serverHistory))
				.catch(() => api.auth.logout());
		}, 0);

		return () => window.clearTimeout(timer);
	}, []);

	useEffect(() => {
		const timer = window.setTimeout(() => {
			void api
				.destinations()
				.then((serverDestinations) =>
					setDestinations(
						serverDestinations.map((destination) => {
							const fallback = MOCK_DESTINATIONS.find(
								(item) =>
									item.destination.toLowerCase() ===
									destination.destination.toLowerCase(),
							);
							return fallback
								? {
										...destination,
										itinerary: [],
										hotels: fallback.hotels,
										routeOptions: fallback.routeOptions,
									}
								: destination;
						}),
					),
				)
				.catch(() => {
					setDestinations(MOCK_DESTINATIONS);
				});
		}, 0);
		return () => window.clearTimeout(timer);
	}, []);

	useEffect(() => {
		return () => {
			if (locationWatchId.current !== null && navigator.geolocation) {
				navigator.geolocation.clearWatch(locationWatchId.current);
			}
		};
	}, []);

	const currentDest: DestinationPreset = useMemo(() => {
		return (
			destinations.find(
				(destination) => destination.id === selectedDestId,
			) || destinations[0] || MOCK_DESTINATIONS[0]
		);
	}, [destinations, selectedDestId]);

	const effectiveTravelers = useMemo(() => {
		if (travelerProfile === "solo") return 1;
		if (travelerProfile === "couple") return 2;
		return groupSize;
	}, [travelerProfile, groupSize]);

	const selectedHotel = useMemo(() => {
		const plannedStay = serverItinerary.find(
			(item) => item.type === "stay",
		);
		const hotelFromItinerary = plannedStay
			? currentDest.hotels.find(
				(hotel) =>
					hotel.name.toLocaleLowerCase() ===
					plannedStay?.place.name.toLocaleLowerCase(),
				)
			: undefined;
		if (plannedStay) return hotelFromItinerary;
		return (
			currentDest.hotels.find((hotel) => hotel.id === selectedHotelId) ||
			currentDest.hotels[0]
		);
	}, [currentDest, selectedHotelId, serverItinerary]);

	const selectedRoute = useMemo(() => {
		return (
			currentDest.routeOptions.find((route) => route.id === selectedRouteId) ||
			currentDest.routeOptions[0]
		);
	}, [currentDest, selectedRouteId]);

	const resolvedItinerary = serverItinerary;
	const trackableStops = useMemo(
		() => resolvedItinerary.filter(isTrackableStop),
		[resolvedItinerary],
	);
	useEffect(() => {
		trackableStopsRef.current = trackableStops;
	}, [trackableStops]);

	const stopLocationTracking = () => {
		if (locationWatchId.current !== null && navigator.geolocation) {
			navigator.geolocation.clearWatch(locationWatchId.current);
			locationWatchId.current = null;
		}
		setIsLocationTracking(false);
	};

	const handleStartTrip = () => {
		setActiveTab("progress");
		setTripLocationError("");
		if (trackableStops.length === 0) {
			setTripLocationError(
				"Your itinerary does not have any stops with usable map locations to track.",
			);
			return;
		}
		if (!navigator.geolocation) {
			setTripLocationError("Location tracking is not supported by this browser.");
			return;
		}
		if (locationWatchId.current !== null) {
			setIsLocationTracking(true);
			return;
		}

		locationWatchId.current = navigator.geolocation.watchPosition(
			(position) => {
				const coordinates = {
					lat: position.coords.latitude,
					lng: position.coords.longitude,
				};
				const accuracy = position.coords.accuracy;
				setCurrentLocation(coordinates);
				setLocationAccuracyMeters(accuracy);
				setTripStarted(true);

				if (accuracy <= MAX_STOP_LOCATION_ACCURACY_METERS) {
					const newlyVisited = trackableStopsRef.current.filter(
						(stop) =>
							!visitedStopIdsRef.current.has(getStopVisitKey(stop)) &&
							getDistanceKm(coordinates, stop.place.coordinates) <=
								STOP_ARRIVAL_RADIUS_KM,
					);
					if (newlyVisited.length > 0) {
						const updated = new Set(visitedStopIdsRef.current);
						newlyVisited.forEach((stop) =>
							updated.add(getStopVisitKey(stop)),
						);
						visitedStopIdsRef.current = updated;
						setVisitedStopIds(Array.from(updated));
					}
				}

				if (
					currentTripId &&
					Date.now() - lastLocationPostedAt.current >= 60_000
				) {
					lastLocationPostedAt.current = Date.now();
					void api.progress
						.location(currentTripId, {
							latitude: coordinates.lat,
							longitude: coordinates.lng,
							accuracy_meters: accuracy,
							captured_at: new Date(position.timestamp).toISOString(),
						})
						.catch(() => {
							setTripLocationError(
								"Location is active, but the latest sample could not be saved.",
							);
						});
				}
			},
			(error) => {
				stopLocationTracking();
				setTripLocationError(
					error.code === error.PERMISSION_DENIED
						? "Location permission was denied. Enable it in browser settings to track visits."
						: "We could not read your location. Check your device location settings.",
				);
			},
			{ enableHighAccuracy: true, timeout: 15_000, maximumAge: 10_000 },
		);
		setIsLocationTracking(true);
	};

	const handleSelectMode = (mode: PlanningMode) => {
		setPlanningMode(mode);
		setScreen("setup");
	};

	const searchDestinations = useCallback(
		(query: string) => api.searchDestinations(query),
		[],
	);

	const handleSelectDestination = async (
		destination: DestinationPreset,
	) => {
		stopLocationTracking();
		setTripStarted(false);
		setCurrentLocation(null);
		setLocationAccuracyMeters(null);
		setTripLocationError("");
		visitedStopIdsRef.current = new Set();
		setVisitedStopIds([]);
		setDestinations((current) =>
			current.some((item) => item.id === destination.id)
				? current
				: [destination, ...current],
		);
		setSelectedDestId(destination.id);
		setCurrentTripId(null);
		setServerItinerary([]);
		setSwapOptionsByItemId({});
		setOwnerMemberId(null);
		setTripStarted(false);
		setSelectedHotelId(destination.hotels[0]?.id || "");
		setSelectedRouteId(destination.routeOptions[0]?.id || "");
		setAutoDraftStarted(false);
		setDraftGenerationFailed(false);
		try {
			const detail = await api.destinationDetail(
				destination.id,
				destination.routeOptions,
			);
			setDestinations((current) =>
				current.map((item) =>
					item.id === destination.id
						? {
								...item,
								hotels: detail.hotels,
								routeOptions: detail.routes,
								attractions: detail.attractions,
							}
						: item,
				),
			);
			setSelectedHotelId(detail.hotels[0]?.id || "");
			setSelectedRouteId(detail.routes[0]?.id || "");
		} catch {
			setSelectedHotelId(destination.hotels[0]?.id || "");
			setSelectedRouteId(destination.routeOptions[0]?.id || "");
		}
	};

	const selectDestinationWithinRange = (
		range: DistanceRange,
		coordinates: Coordinates,
	) => {
		if (range === "any") return;
		const match = destinations.find(
			(destination) =>
				getDistanceKm(coordinates, destination.coordinates) <=
				Number(range),
		);
		if (match) handleSelectDestination(match);
	};

	const handleSelectDistanceRange = (range: DistanceRange) => {
		setDistanceRange(range);
		if (currentCoordinates) {
			selectDestinationWithinRange(range, currentCoordinates);
		}
	};

	const handleRequestLocation = () => {
		setLocationError("");
		if (!navigator.geolocation) {
			setLocationError("Location is not supported by this browser.");
			return;
		}

		setIsLocating(true);
		navigator.geolocation.getCurrentPosition(
			(position) => {
				const coordinates = {
					lat: position.coords.latitude,
					lng: position.coords.longitude,
				};
				setCurrentCoordinates(coordinates);
				setIsLocating(false);
				selectDestinationWithinRange(distanceRange, coordinates);
			},
			(error) => {
				setIsLocating(false);
				setLocationError(
					error.code === error.PERMISSION_DENIED
						? "Location permission was denied. Enable it in browser settings to filter destinations."
						: "We could not read your location. Check your device location settings.",
				);
			},
			{ enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
		);
	};

	const handleStartPlanning = () => {
		setActiveTab(planningMode === "road_trip" ? "routes" : "itinerary");
		setAutoDraftStarted(false);
		setShouldAutoGenerateItinerary(true);
		if (!authUser) {
			setResumeWorkspaceAfterAuth(true);
			setAuthMode("signup");
			setScreen("auth");
			return;
		}
		setScreen("workspace");
	};

	const handleAuthenticated = async (user: AuthUser) => {
		setAuthUser(user);
		try {
			setHistory(await api.trips.history());
		} catch {
			setHistory([]);
		}
		if (resumeWorkspaceAfterAuth) {
			setResumeWorkspaceAfterAuth(false);
			setScreen("workspace");
		} else {
			setScreen("history");
		}
	};

	const handleOpenHistory = async () => {
		if (authUser) {
			try {
				setHistory(await api.trips.history());
			} catch {
				setApiError("Could not load trip history.");
			}
			setScreen("history");
			return;
		}
		setAuthMode("login");
		setScreen("auth");
	};

	const saveCurrentTrip = async () => {
		setApiError("");
		try {
			const payload = {
				destination_id: currentDest.id,
				title: `${currentDest.destination} trip`,
				planning_mode: planningMode,
				mood: selectedMood,
				traveler_profile: travelerProfile,
				group_size: effectiveTravelers,
				total_budget_inr: totalBudget,
			};
			const trip = currentTripId
				? await api.trips.update(currentTripId, payload)
				: await api.trips.create(payload);
			setCurrentTripId(trip.id);
			const members = await api.trips.members(trip.id);
			setOwnerMemberId(
				members.find((member) => member.role === "owner")?.id || null,
			);

			await api.itinerary.replace(
				trip.id,
				resolvedItinerary.map((item) => ({
					day_number: item.dayNumber,
					sequence_order: item.sequenceOrder,
					item_type: item.type,
					start_time: item.startTime,
					end_time: item.endTime,
					place_name: item.place.name,
					estimated_cost: item.estimatedCost,
					notes: item.notes,
				})),
			);

			setServerItinerary(
				await api.itinerary.list(trip.id, effectiveTravelers),
			);
			setExpenses(await api.expenses.list(trip.id));
			setHistory(await api.trips.history());
			setScreen("history");
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not save the trip.",
			);
		}
	};

	const handleSaveCurrentTrip = () => {
		if (!authUser) {
			setAuthMode("signup");
			setScreen("auth");
			return;
		}
		saveCurrentTrip();
	};

	const handleRequestSmartSwap = async (item: ItineraryItem) => {
		if (!currentTripId || item.type === "transit") {
			setApiError("Save the trip before requesting AI swap suggestions.");
			return;
		}

		setApiError("");
		setLoadingSwapItemId(item.id);
		setSwapOptionsByItemId((current) => ({
			...current,
			[item.id]: [],
		}));
		try {
			const options = await api.itinerary.swapOptions(
				currentTripId,
				item.type,
				item.place.name,
			);
			setSwapOptionsByItemId((current) => ({
				...current,
				[item.id]: options,
			}));
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not generate AI swap suggestions.",
			);
		} finally {
			setLoadingSwapItemId(null);
		}
	};

	const handleApplySwap = async (
		item: ItineraryItem,
		option: ItinerarySwapOption,
		adjustEntireItinerary: boolean,
	) => {
		if (!currentTripId || item.type === "transit") {
			setApiError("Save the trip before changing its itinerary.");
			return;
		}

		setApiError("");
		setIsGeneratingDraft(true);
		try {
			if (adjustEntireItinerary) {
				const draft = await api.itinerary.draft(currentTripId, {
					placeName: item.place.name,
					replacementPlaceName: option.place_name,
					replacementPlaceId: option.place_id,
					itemType: item.type,
				});
				await api.itinerary.replace(currentTripId, draft.items);
			} else {
				await api.itinerary.update(currentTripId, item.id, {
					place_name: option.place_name,
				});
			}

			setServerItinerary(
				await api.itinerary.list(currentTripId, effectiveTravelers),
			);
			setSwapOptionsByItemId((current) => {
				const updated = { ...current };
				delete updated[item.id];
				return updated;
			});
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not apply the selected itinerary swap.",
			);
		} finally {
			setIsGeneratingDraft(false);
		}
	};

	const handleSelectHotel = async (
		hotelId: string,
		adjustEntireItinerary: boolean,
	) => {
		const hotel = currentDest.hotels.find((option) => option.id === hotelId);
		if (!hotel) {
			setApiError("That stay option is no longer available.");
			return;
		}

		setApiError("");
		setIsGeneratingDraft(true);
		try {
			const currentStay = resolvedItinerary.find(
				(item) => item.type === "stay",
			);
			if (adjustEntireItinerary) {
				if (!currentTripId || !currentStay) {
					throw new Error(
						"Generate an itinerary before asking AI to re-plan it around a new stay.",
					);
				}
				const draft = await api.itinerary.draft(currentTripId, {
					placeName: currentStay.place.name,
					replacementPlaceName: hotel.name,
					replacementPlaceId: hotel.id,
					itemType: "stay",
				});
				await api.itinerary.replace(currentTripId, draft.items);
			} else if (currentTripId && currentStay) {
				await api.itinerary.replace(
					currentTripId,
					resolvedItinerary.map((item) => ({
						day_number: item.dayNumber,
						sequence_order: item.sequenceOrder,
						item_type: item.type,
						start_time: item.startTime,
						end_time: item.endTime,
						place_name:
							item.type === "stay" ? hotel.name : item.place.name,
						estimated_cost: item.estimatedCost,
						notes: item.notes,
					})),
				);
			}

			setSelectedHotelId(hotel.id);
			if (currentTripId && (currentStay || adjustEntireItinerary)) {
				setServerItinerary(
					await api.itinerary.list(currentTripId, effectiveTravelers),
				);
			}
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not update the selected stay.",
			);
		} finally {
			setIsGeneratingDraft(false);
		}
	};

	const handleGenerateInitialItinerary = useCallback(async () => {
		if (initialDraftInFlight.current) return;
		initialDraftInFlight.current = true;
		setApiError("");
		setDraftGenerationFailed(false);
		setIsGeneratingDraft(true);
		try {
			let tripId = currentTripId;
			if (!tripId) {
				if (!authUser) {
					throw new Error("Sign in before generating an AI itinerary.");
				}
				const trip = await api.trips.create({
					destination_id: currentDest.id,
					title: `${currentDest.destination} trip`,
					planning_mode: planningMode,
					mood: selectedMood,
					traveler_profile: travelerProfile,
					group_size: effectiveTravelers,
					total_budget_inr: totalBudget,
				});
				tripId = trip.id;
				setCurrentTripId(trip.id);
				const members = await api.trips.members(trip.id);
				setOwnerMemberId(
					members.find((member) => member.role === "owner")?.id || null,
				);
			}

			const draft = await api.itinerary.draft(tripId);
			await api.itinerary.replace(tripId, draft.items);
			setServerItinerary(
				await api.itinerary.list(tripId, effectiveTravelers),
			);
		} catch (error) {
			setDraftGenerationFailed(true);
			setApiError(
				error instanceof Error
					? error.message
					: "Could not generate your AI itinerary.",
			);
		} finally {
			initialDraftInFlight.current = false;
			setIsGeneratingDraft(false);
		}
	}, [
		authUser,
		currentDest,
		currentTripId,
		effectiveTravelers,
		planningMode,
		selectedMood,
		totalBudget,
		travelerProfile,
	]);

	useEffect(() => {
		if (
			shouldAutoGenerateItinerary &&
			screen === "workspace" &&
			authUser &&
			!autoDraftStarted &&
			!isGeneratingDraft &&
			serverItinerary.length === 0
		) {
			const timer = window.setTimeout(() => {
				setAutoDraftStarted(true);
				void handleGenerateInitialItinerary();
			}, 0);
			return () => window.clearTimeout(timer);
		}
		return;
	}, [
		screen,
		authUser,
		shouldAutoGenerateItinerary,
		autoDraftStarted,
		isGeneratingDraft,
		serverItinerary.length,
		handleGenerateInitialItinerary,
	]);

	const handleAddExpense = async (expense: ExpenseEntry) => {
		if (!currentTripId) {
			setExpenses((current) => [...current, expense]);
			return;
		}
		setApiError("");
		try {
			let memberId = ownerMemberId;
			if (!memberId) {
				const members = await api.trips.members(currentTripId);
				memberId =
					members.find((member) => member.role === "owner")?.id || null;
				setOwnerMemberId(memberId);
			}
			if (!memberId) throw new Error("Trip owner member not found.");

			const saved = await api.expenses.create(currentTripId, {
				description: expense.description,
				amount_inr: expense.amount,
				paid_by_member_id: memberId,
				category: expense.category,
				split_type: "equal",
				participant_member_ids: [memberId],
			});
			setExpenses((current) => [...current, saved]);
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not add the expense.",
			);
		}
	};

	const handleRemoveExpense = async (expenseId: string) => {
		if (currentTripId) {
			try {
				await api.expenses.delete(currentTripId, expenseId);
			} catch (error) {
				setApiError(
					error instanceof Error
						? error.message
						: "Could not remove the expense.",
				);
				return;
			}
		}
		setExpenses((current) =>
			current.filter((expense) => expense.id !== expenseId),
		);
	};

	const costBreakdown: CostBreakdown = (() => {
		const nights = Math.max(1, currentDest.idealDays - 1);
		const roomsNeeded = Math.ceil(effectiveTravelers / 2);
		const stayCost = (selectedHotel?.pricePerNight || 0) * nights * roomsNeeded;

		const transitBase =
			selectedRoute?.mode === "self_drive"
				? (selectedRoute?.estimatedFuelOrTicketCost || 0) +
					(selectedRoute?.estimatedTollCost || 0)
				: ((selectedRoute?.estimatedFuelOrTicketCost || 0) +
						(selectedRoute?.estimatedTollCost || 0)) *
					effectiveTravelers;

		const foodCost = resolvedItinerary
			.filter((item) =>
				["breakfast", "lunch", "snack", "dinner"].includes(item.type),
			)
			.reduce(
				(total, item) =>
					total + item.place.avgCostPerPerson * effectiveTravelers,
				0,
			);

		const activityCost = resolvedItinerary
			.filter((item) => item.type === "activity")
			.reduce(
				(total, item) =>
					total + item.place.avgCostPerPerson * effectiveTravelers,
				0,
			);

		const grandTotal = stayCost + transitBase + foodCost + activityCost;
		const perPerson = Math.round(grandTotal / effectiveTravelers);

		return {
			stayCost,
			transitBase,
			foodCost,
			activityCost,
			grandTotal,
			perPerson,
			remaining: totalBudget - grandTotal,
			nights,
			roomsNeeded,
		};
	})();

	const visitedStopCount = trackableStops.filter((stop) =>
		visitedStopIds.includes(getStopVisitKey(stop)),
	).length;
	const completionPercent =
		tripStarted && trackableStops.length > 0
			? Math.round((visitedStopCount / trackableStops.length) * 100)
			: 0;

	const tabs: {
		id: ActiveTab;
		label: string;
		mobileLabel: string;
		icon: ReactNode;
	}[] = [
		{
			id: "itinerary",
			label: "Itinerary",
			mobileLabel: "Plan",
			icon: <Clock className="w-4 h-4" />,
		},
		{
			id: "stays",
			label: "Hotels & resorts",
			mobileLabel: "Stays",
			icon: <Hotel className="w-4 h-4" />,
		},
		{
			id: "routes",
			label: "Routes",
			mobileLabel: "Routes",
			icon: <Car className="w-4 h-4" />,
		},
		{
			id: "progress",
			label: "Trip progress",
			mobileLabel: "Progress",
			icon: <MapPin className="w-4 h-4" />,
		},
		{
			id: "budget",
			label: "Budget",
			mobileLabel: "Budget",
			icon: <Wallet className="w-4 h-4" />,
		},
	];

	if (screen === "welcome") {
		return (
			<TripWelcome
				onSelectMode={handleSelectMode}
				userName={authUser?.name}
				onLogin={() => {
					setAuthMode("login");
					setScreen("auth");
				}}
				onSignup={() => {
					setAuthMode("signup");
					setScreen("auth");
				}}
				onOpenHistory={handleOpenHistory}
			/>
		);
	}

	if (screen === "auth") {
		return (
			<AuthScreen
				initialMode={authMode}
				onBack={() => {
					if (resumeWorkspaceAfterAuth) {
						setResumeWorkspaceAfterAuth(false);
						setShouldAutoGenerateItinerary(false);
						setScreen("setup");
					} else {
						setScreen("welcome");
					}
				}}
				onAuthenticated={handleAuthenticated}
			/>
		);
	}

	if (screen === "history" && authUser) {
		return (
			<TripHistory
				user={authUser}
				trips={history}
				onBack={() => setScreen("workspace")}
				onSaveCurrentTrip={saveCurrentTrip}
				onLogout={() => {
					setAuthUser(null);
					api.auth.logout();
					setScreen("welcome");
				}}
			/>
		);
	}

	if (screen === "setup") {
		return (
			<TripSetup
				mode={planningMode}
				selectedMood={selectedMood}
				setSelectedMood={setSelectedMood}
				distanceRange={distanceRange}
				onSelectDistanceRange={handleSelectDistanceRange}
				currentCoordinates={currentCoordinates}
				isLocating={isLocating}
				locationError={locationError}
				onRequestLocation={handleRequestLocation}
				travelerProfile={travelerProfile}
				setTravelerProfile={setTravelerProfile}
				groupSize={groupSize}
				setGroupSize={setGroupSize}
				totalBudget={totalBudget}
				setTotalBudget={setTotalBudget}
				effectiveTravelers={effectiveTravelers}
				destinations={destinations}
				currentDest={currentDest}
				onSelectDestination={handleSelectDestination}
				onSearchDestinations={searchDestinations}
				onStartPlanning={handleStartPlanning}
				onBack={() => setScreen("welcome")}
			/>
		);
	}

	return (
		<div className="min-h-screen bg-slate-50 text-slate-800 pb-28 lg:pb-16">
			<TripHeader
				destinationName={currentDest.destination}
				effectiveTravelers={effectiveTravelers}
				costBreakdown={costBreakdown}
				tripStarted={tripStarted}
				completionPercent={completionPercent}
				userName={authUser?.name}
				onOpenHistory={handleOpenHistory}
			/>

			<main className="max-w-7xl mx-auto px-5 sm:px-8 pt-8">
				<section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
						<div className="min-w-0">
							<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
								Trip workspace
							</p>
							<h1 className="mt-2 text-2xl sm:text-3xl font-black text-slate-950">
								{currentDest.destination}
							</h1>
							<p className="mt-1 text-sm text-slate-600">
								{currentDest.tagline}
							</p>
						</div>
						<div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:shrink-0">
							<button
								type="button"
								onClick={() => setScreen("setup")}
								disabled={isGeneratingDraft}
								className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
							>
								<SlidersHorizontal className="w-4 h-4 shrink-0" />
								<span className="whitespace-nowrap">Edit trip setup</span>
							</button>
							<button
								type="button"
								onClick={handleSaveCurrentTrip}
								disabled={isGeneratingDraft}
								className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
							>
								<Compass className="w-4 h-4 shrink-0" />
								<span className="whitespace-nowrap">Save trip</span>
							</button>
							<button
								type="button"
								onClick={handleStartTrip}
								disabled={trackableStops.length === 0}
								className={`col-span-2 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-1 ${
									isLocationTracking
										? "bg-teal-50 text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100"
										: "bg-slate-950 text-white hover:bg-slate-800"
								}`}
							>
								<Navigation className="h-4 w-4 shrink-0" />
								<span className="whitespace-nowrap">
									{isLocationTracking
										? "Trip tracking active"
										: tripStarted
											? "Resume trip"
											: "Start trip"}
								</span>
							</button>
						</div>
					</div>
				</section>

				{apiError && (
					<div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
						{apiError}
					</div>
				)}

				<div className="mt-6 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-6 items-start">
					<nav
						aria-label="Trip planning sections"
						className="hidden lg:block sticky top-[96px] bg-white border border-slate-200 rounded-2xl p-3 shadow-sm"
					>
						<p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
							Trip sections
						</p>
						<div className="space-y-1">
							{tabs.map((tab) => {
								const active = activeTab === tab.id;
								return (
									<button
										key={tab.id}
										type="button"
										onClick={() => setActiveTab(tab.id)}
										aria-current={active ? "page" : undefined}
										className={`w-full inline-flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-bold transition-all ${
											active
												? "bg-slate-900 text-white shadow-sm"
												: "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
										}`}
									>
										<span
											className={`w-8 h-8 rounded-lg flex items-center justify-center ${
												active
													? "bg-white/15 text-white"
													: "bg-slate-100 text-slate-500"
											}`}
										>
											{tab.icon}
										</span>
										{tab.label}
									</button>
								);
							})}
						</div>
					</nav>

					<div className="min-w-0">
						{activeTab === "itinerary" && (
							<ItineraryTimeline
								destinationName={currentDest.destination}
								items={resolvedItinerary}
								effectiveTravelers={effectiveTravelers}
								swapOptionsByItemId={swapOptionsByItemId}
								loadingSwapItemId={loadingSwapItemId}
								onRequestSmartSwap={handleRequestSmartSwap}
								onApplySwap={handleApplySwap}
								onRetryDraft={() => {
									setApiError("");
									setAutoDraftStarted(false);
									setDraftGenerationFailed(false);
								}}
								canRetryDraft={draftGenerationFailed}
								isGeneratingDraft={isGeneratingDraft}
							/>
						)}

						{activeTab === "stays" && (
							<StaysAndDining
								destinationName={currentDest.destination}
								hotels={currentDest.hotels}
								selectedHotelId={selectedHotel?.id || ""}
								isUpdatingStay={isGeneratingDraft}
								onSelectHotel={handleSelectHotel}
							/>
						)}

						{activeTab === "routes" && (
							<RouteComparison
								destinationName={currentDest.destination}
								routes={currentDest.routeOptions}
								selectedRouteId={selectedRoute?.id || ""}
								onSelectRoute={setSelectedRouteId}
							/>
						)}

						{activeTab === "progress" && (
							<TripProgress
								destinationName={currentDest.destination}
								items={resolvedItinerary}
								tripStarted={tripStarted}
								currentLocation={currentLocation}
								locationAccuracyMeters={locationAccuracyMeters}
								isLocationTracking={isLocationTracking}
								locationError={tripLocationError}
								visitedStopIds={visitedStopIds}
								visitedStopCount={visitedStopCount}
								trackableStopCount={trackableStops.length}
								completionPercent={completionPercent}
								onStartTrip={handleStartTrip}
								onStopTracking={stopLocationTracking}
							/>
						)}

						{activeTab === "budget" && (
							<BudgetSummary
								effectiveTravelers={effectiveTravelers}
								idealDays={currentDest.idealDays}
								travelerProfile={travelerProfile}
								selectedHotel={selectedHotel}
								selectedRoute={selectedRoute}
								costBreakdown={costBreakdown}
								expenses={expenses}
								onAddExpense={handleAddExpense}
								onRemoveExpense={handleRemoveExpense}
							/>
						)}
					</div>
				</div>
			</main>

			<nav
				aria-label="Trip planning sections"
				className="lg:hidden fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-[0_8px_30px_rgba(15,23,42,0.18)] backdrop-blur"
			>
				<div className="grid grid-cols-5 gap-1">
					{tabs.map((tab) => {
						const active = activeTab === tab.id;
						return (
							<button
								key={tab.id}
								type="button"
								onClick={() => setActiveTab(tab.id)}
								aria-current={active ? "page" : undefined}
								className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-bold transition-colors ${
									active
										? "bg-blue-600 text-white"
										: "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
								}`}
							>
								<span
									className={`w-7 h-7 rounded-lg flex items-center justify-center ${
										active ? "bg-white/15" : "bg-slate-100"
									}`}
								>
									{tab.icon}
								</span>
								<span className="truncate">{tab.mobileLabel}</span>
							</button>
						);
					})}
				</div>
			</nav>
		</div>
	);
}
