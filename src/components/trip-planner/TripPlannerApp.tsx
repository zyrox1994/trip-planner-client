"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
	Clock,
	Compass,
	Hotel,
	Car,
	MapPin,
	Wallet,
	SlidersHorizontal,
} from "lucide-react";
import { MOCK_DESTINATIONS } from "@/data/mockTripData";
import { api } from "@/lib/api";
import {
	CostBreakdown,
	Coordinates,
	DestinationPreset,
	DistanceRange,
	ExpenseEntry,
	AuthUser,
	HistoricalTrip,
	ItineraryItem,
	Place,
	TravelerProfile,
	TripMood,
} from "@/types/trip";
import { getDistanceKm } from "@/utils/geo";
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

function parseScheduleTime(time: string) {
	const [hours, minutes] = time.split(":").map(Number);
	const date = new Date();
	date.setHours(hours, minutes, 0, 0);
	return date;
}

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
	const [swappedPlaces, setSwappedPlaces] = useState<Record<string, Place>>({});
	const [expenses, setExpenses] = useState<ExpenseEntry[]>([]);
	const [tripStarted, setTripStarted] = useState(false);
	const [now, setNow] = useState<Date | null>(null);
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
										itinerary: fallback.itinerary,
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
		const initialUpdate = window.setTimeout(() => setNow(new Date()), 0);
		const timer = window.setInterval(() => setNow(new Date()), 60_000);
		return () => {
			window.clearTimeout(initialUpdate);
			window.clearInterval(timer);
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
		return (
			currentDest.hotels.find((hotel) => hotel.id === selectedHotelId) ||
			currentDest.hotels[0]
		);
	}, [currentDest, selectedHotelId]);

	const selectedRoute = useMemo(() => {
		return (
			currentDest.routeOptions.find((route) => route.id === selectedRouteId) ||
			currentDest.routeOptions[0]
		);
	}, [currentDest, selectedRouteId]);

	const resolvedItinerary = useMemo(() => {
		return serverItinerary.map((item) => {
			const replacement = swappedPlaces[item.id];
			if (!replacement) return item;
			return {
				...item,
				place: replacement,
				estimatedCost: replacement.avgCostPerPerson * effectiveTravelers,
			};
		});
	}, [currentDest, serverItinerary, swappedPlaces, effectiveTravelers]);

	const handleSelectMode = (mode: PlanningMode) => {
		setPlanningMode(mode);
		setScreen("setup");
	};

	const handleSelectDestination = async (
		destination: DestinationPreset,
	) => {
		setSelectedDestId(destination.id);
		setCurrentTripId(null);
		setServerItinerary([]);
		setSwappedPlaces({});
		setTripStarted(false);
		setSelectedHotelId(destination.hotels[0]?.id || "");
		setSelectedRouteId(destination.routeOptions[0]?.id || "");
		setAutoDraftStarted(false);
		try {
			const detail = await api.destinationDetail(destination.id);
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
		setScreen("workspace");
	};

	const handleAuthenticated = async (user: AuthUser) => {
		setAuthUser(user);
		try {
			setHistory(await api.trips.history());
		} catch {
			setHistory([]);
		}
		setScreen("history");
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

			if (!currentTripId) {
				for (const item of resolvedItinerary) {
					await api.itinerary.create(trip.id, {
						day_number: item.dayNumber,
						sequence_order: item.sequenceOrder,
						item_type: item.type,
						start_time: item.startTime,
						end_time: item.endTime,
						place_name: item.place.name,
						estimated_cost: item.estimatedCost,
						notes: item.notes,
					});
				}
			} else {
				for (const item of serverItinerary) {
					await api.itinerary.delete(trip.id, item.id);
				}
				for (const item of resolvedItinerary) {
					await api.itinerary.create(trip.id, {
						day_number: item.dayNumber,
						sequence_order: item.sequenceOrder,
						item_type: item.type,
						start_time: item.startTime,
						end_time: item.endTime,
						place_name: item.place.name,
						estimated_cost: item.estimatedCost,
						notes: item.notes,
					});
				}
			}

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

	const handleSmartSwap = async (item: ItineraryItem) => {
		let alternatives: Place[] = [];
		if (item.type === "activity") {
			alternatives = (currentDest.attractions || []).filter(
				(place) => place.name !== item.place.name,
		 );
		} else if (
			item.type === "breakfast" ||
			item.type === "lunch" ||
			item.type === "dinner" ||
			item.type === "snack"
		) {
			alternatives =
				currentDest.hotels.flatMap((hotel) => hotel.nearbyRestaurants)
					.filter((place) => place.name !== item.place.name)
					.slice(0, 8);
		} else if (item.type === "stay") {
			alternatives = currentDest.hotels
				.filter((hotel) => hotel.name !== item.place.name)
				.map((hotel) => hotel as Place);
		}

		if (alternatives.length === 0) {
			setApiError("No suitable AI alternative is available for this stop.");
			return;
		}

		const alternative = alternatives[0];
		const readjust = window.confirm(
			`Replace "${item.place.name}" with "${alternative.name}"?\n\nAdjust the entire itinerary around this swap using AI?`,
		);
		if (!readjust) return;

		setApiError("");
		setIsGeneratingDraft(true);
		try {
			let tripId = currentTripId;
			if (!tripId) {
				if (!authUser) {
					setAuthMode("signup");
					setScreen("auth");
					throw new Error("Sign in before adjusting the itinerary.");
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
			}

			const draft = await api.itinerary.draft(tripId, item.place.name);
			for (const existing of serverItinerary) {
				await api.itinerary.delete(tripId, existing.id);
			}
			for (const draftItem of draft.items) {
				await api.itinerary.create(tripId, draftItem);
			}
			setServerItinerary(
				await api.itinerary.list(tripId, effectiveTravelers),
			);
			setSwappedPlaces({
				...swappedPlaces,
				[item.id]: alternative,
			});
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not readjust the itinerary.",
			);
		} finally {
			setIsGeneratingDraft(false);
		}
	};

	const handleGenerateDraft = async (applyImmediately = false) => {
		setApiError("");
		setItineraryDraft(null);
		setIsGeneratingDraft(true);
		try {
			let tripId = currentTripId;
			if (!tripId) {
				if (!authUser) {
					setAuthMode("signup");
					setScreen("auth");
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

				for (const item of resolvedItinerary) {
					await api.itinerary.create(trip.id, {
						day_number: item.dayNumber,
						sequence_order: item.sequenceOrder,
						item_type: item.type,
						start_time: item.startTime,
						end_time: item.endTime,
						place_name: item.place.name,
						estimated_cost: item.estimatedCost,
						notes: item.notes,
					});
				}
				setServerItinerary(
					await api.itinerary.list(trip.id, effectiveTravelers),
				);
			}

			if (!tripId) throw new Error("Could not create the trip.");
			const draft = await api.itinerary.draft(tripId);
			if (applyImmediately) {
				for (const existing of serverItinerary) {
					await api.itinerary.delete(tripId, existing.id);
				}
				for (const draftItem of draft.items) {
					await api.itinerary.create(tripId, draftItem);
				}
				setServerItinerary(
					await api.itinerary.list(tripId, effectiveTravelers),
				);
				setItineraryDraft(null);
			} else {
				setItineraryDraft(draft);
			}
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not generate the AI itinerary draft.",
			);
		} finally {
			setIsGeneratingDraft(false);
		}
	};

	const handleApplyDraft = async () => {
		if (!currentTripId || !itineraryDraft) return;

		setApiError("");
		setIsGeneratingDraft(true);
		try {
			for (const item of serverItinerary) {
				await api.itinerary.delete(currentTripId, item.id);
			}

			for (const item of itineraryDraft.items) {
				await api.itinerary.create(currentTripId, item);
			}

			setServerItinerary(
				await api.itinerary.list(currentTripId, effectiveTravelers),
			);
			setItineraryDraft(null);
			setSwappedPlaces({});
		} catch (error) {
			setApiError(
				error instanceof Error
					? error.message
					: "Could not apply the AI itinerary draft.",
			);
		} finally {
			setIsGeneratingDraft(false);
		}
	};

	useEffect(() => {
		if (
			screen === "workspace" &&
			authUser &&
			!autoDraftStarted &&
			!isGeneratingDraft &&
			serverItinerary.length === 0
		) {
			setAutoDraftStarted(true);
			void handleGenerateDraft(true);
		}
	}, [
		screen,
		authUser,
		autoDraftStarted,
		isGeneratingDraft,
		serverItinerary.length,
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

	const completionPercent = (() => {
		if (!tripStarted || !now || resolvedItinerary.length === 0) return 0;
		const firstStart = parseScheduleTime(resolvedItinerary[0].startTime);
		const lastEnd = parseScheduleTime(
			resolvedItinerary[resolvedItinerary.length - 1].endTime,
		);
		if (now.getTime() <= firstStart.getTime()) return 0;
		if (now.getTime() >= lastEnd.getTime()) return 100;
		return Math.round(
			((now.getTime() - firstStart.getTime()) /
				(lastEnd.getTime() - firstStart.getTime())) *
				100,
		);
	})();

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
			label: "Stays & dining",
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
				onBack={() => setScreen("welcome")}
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
								className="inline-flex min-h-11 items-center justify-center gap-2 border border-slate-300 text-slate-700 rounded-xl px-4 py-2.5 text-sm font-bold hover:bg-slate-50"
							>
								<SlidersHorizontal className="w-4 h-4 shrink-0" />
								<span className="whitespace-nowrap">Edit trip setup</span>
							</button>
							<button
								type="button"
								onClick={handleSaveCurrentTrip}
								className="inline-flex min-h-11 items-center justify-center gap-2 bg-blue-600 text-white rounded-xl px-4 py-2.5 text-sm font-bold hover:bg-blue-700"
							>
								<Compass className="w-4 h-4 shrink-0" />
								<span className="whitespace-nowrap">Save trip</span>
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
								travelerProfile={travelerProfile}
								effectiveTravelers={effectiveTravelers}
								swappedPlaces={swappedPlaces}
								onSmartSwap={handleSmartSwap}
								isGeneratingDraft={isGeneratingDraft}
							/>
						)}

						{activeTab === "stays" && (
							<StaysAndDining
								hotels={currentDest.hotels}
								selectedHotelId={selectedHotel?.id || ""}
								onSelectHotel={setSelectedHotelId}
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
								tripId={currentTripId}
								onStartTrip={() => setTripStarted(true)}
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
