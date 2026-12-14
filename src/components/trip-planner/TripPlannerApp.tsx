"use client";

import { useEffect, useMemo, useState } from "react";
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

	useEffect(() => {
		const timer = window.setTimeout(() => {
			const storedUser = window.localStorage.getItem("wanderspark-user");
			const storedHistory = window.localStorage.getItem("wanderspark-history");
			if (storedUser) {
				setAuthUser(JSON.parse(storedUser) as AuthUser);
			}
			if (storedHistory) {
				setHistory(JSON.parse(storedHistory) as HistoricalTrip[]);
			}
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
			MOCK_DESTINATIONS.find(
				(destination) => destination.id === selectedDestId,
			) || MOCK_DESTINATIONS[0]
		);
	}, [selectedDestId]);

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
		return currentDest.itinerary.map((item) => {
			const replacement = swappedPlaces[item.id];
			if (!replacement) return item;
			return {
				...item,
				place: replacement,
				estimatedCost: replacement.avgCostPerPerson * effectiveTravelers,
			};
		});
	}, [currentDest, swappedPlaces, effectiveTravelers]);

	const handleSelectMode = (mode: PlanningMode) => {
		setPlanningMode(mode);
		setScreen("setup");
	};

	const handleSelectDestination = (destination: DestinationPreset) => {
		setSelectedDestId(destination.id);
		setSelectedHotelId(destination.hotels[0]?.id || "");
		setSelectedRouteId(destination.routeOptions[0]?.id || "");
		setSwappedPlaces({});
		setTripStarted(false);
	};

	const selectDestinationWithinRange = (
		range: DistanceRange,
		coordinates: Coordinates,
	) => {
		if (range === "any") return;
		const match = MOCK_DESTINATIONS.find(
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

	const handleAuthenticated = (user: AuthUser) => {
		setAuthUser(user);
		window.localStorage.setItem("wanderspark-user", JSON.stringify(user));
		setScreen("history");
	};

	const handleOpenHistory = () => {
		if (authUser) {
			setScreen("history");
			return;
		}
		setAuthMode("login");
		setScreen("auth");
	};

	const saveCurrentTrip = () => {
		const trip: HistoricalTrip = {
			id: `trip-${currentDest.id}-${history.length}`,
			destination: currentDest.destination,
			date: new Date().toLocaleDateString("en-IN", {
				day: "2-digit",
				month: "short",
				year: "numeric",
			}),
			status: "upcoming",
			travelers: effectiveTravelers,
			expenditure: costBreakdown.grandTotal,
		};
		const updatedHistory = [trip, ...history];
		setHistory(updatedHistory);
		window.localStorage.setItem(
			"wanderspark-history",
			JSON.stringify(updatedHistory),
		);
		setScreen("history");
	};

	const handleSaveCurrentTrip = () => {
		if (!authUser) {
			setAuthMode("signup");
			setScreen("auth");
			return;
		}
		saveCurrentTrip();
	};

	const handleSmartSwap = (item: ItineraryItem) => {
		if (item.smartSwapAlternatives.length === 0) return;

		if (swappedPlaces[item.id]) {
			const updated = { ...swappedPlaces };
			delete updated[item.id];
			setSwappedPlaces(updated);
			return;
		}

		setSwappedPlaces({
			...swappedPlaces,
			[item.id]: item.smartSwapAlternatives[0],
		});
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
		if (!tripStarted || !now || currentDest.itinerary.length === 0) return 0;
		const firstStart = parseScheduleTime(currentDest.itinerary[0].startTime);
		const lastEnd = parseScheduleTime(
			currentDest.itinerary[currentDest.itinerary.length - 1].endTime,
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
					window.localStorage.removeItem("wanderspark-user");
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
				destinations={MOCK_DESTINATIONS}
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
							/>
						)}

						{activeTab === "stays" && (
							<StaysAndDining
								hotels={currentDest.hotels}
								selectedHotelId={selectedHotel.id}
								onSelectHotel={setSelectedHotelId}
							/>
						)}

						{activeTab === "routes" && (
							<RouteComparison
								destinationName={currentDest.destination}
								routes={currentDest.routeOptions}
								selectedRouteId={selectedRoute.id}
								onSelectRoute={setSelectedRouteId}
							/>
						)}

						{activeTab === "progress" && (
							<TripProgress
								destinationName={currentDest.destination}
								items={resolvedItinerary}
								tripStarted={tripStarted}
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
								onAddExpense={(expense) =>
									setExpenses((current) => [...current, expense])
								}
								onRemoveExpense={(expenseId) =>
									setExpenses((current) =>
										current.filter((expense) => expense.id !== expenseId),
									)
								}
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
