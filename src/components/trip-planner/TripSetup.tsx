"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
	ArrowLeft,
	ArrowRight,
	Baby,
	Compass,
	LocateFixed,
	Minus,
	MapPin,
	Mountain,
	Plus,
	Route,
	Sparkles,
	Search,
	Users,
	WandSparkles,
	Wallet,
} from "lucide-react";
import {
	DestinationPreset,
	DistanceRange,
	Coordinates,
	TravelerProfile,
	TripMood,
} from "@/types/trip";
import { getDistanceKm } from "@/utils/geo";
import type { PlanningMode } from "./TripWelcome";

const MOOD_OPTIONS: {
	id: TripMood;
	label: string;
	description: string;
	icon: ReactNode;
}[] = [
	{
		id: "relaxed",
		label: "Relaxed",
		description: "Slow mornings, nature, and long meals",
		icon: <Sparkles className="w-4 h-4" />,
	},
	{
		id: "action_packed",
		label: "Action-packed",
		description: "A full schedule with maximum sightseeing",
		icon: <WandSparkles className="w-4 h-4" />,
	},
	{
		id: "adventure",
		label: "Adventure",
		description: "Outdoor trails, ghats, and active days",
		icon: <Mountain className="w-4 h-4" />,
	},
	{
		id: "cultural",
		label: "Culture",
		description: "Heritage, local food, markets, and stories",
		icon: <Compass className="w-4 h-4" />,
	},
];

const PROFILE_OPTIONS: {
	id: TravelerProfile;
	label: string;
	description: string;
}[] = [
	{ id: "solo", label: "Solo", description: "One traveler" },
	{ id: "couple", label: "Couple", description: "Two travelers" },
	{ id: "group", label: "Group", description: "Friends or relatives" },
	{
		id: "family_with_child",
		label: "Family",
		description: "Travelling with a child",
	},
];

const DISTANCE_OPTIONS: {
	id: DistanceRange;
	label: string;
	description: string;
}[] = [
	{ id: "any", label: "Any distance", description: "Show every destination" },
	{ id: "100", label: "Within 100 km", description: "A quick getaway" },
	{ id: "300", label: "Within 300 km", description: "A short road trip" },
	{ id: "500", label: "Within 500 km", description: "A weekend journey" },
	{ id: "1000", label: "Within 1,000 km", description: "A longer escape" },
];

interface TripSetupProps {
	mode: PlanningMode;
	selectedMood: TripMood;
	setSelectedMood: (mood: TripMood) => void;
	distanceRange: DistanceRange;
	onSelectDistanceRange: (range: DistanceRange) => void;
	currentCoordinates: Coordinates | null;
	isLocating: boolean;
	locationError: string;
	onRequestLocation: () => void;
	travelerProfile: TravelerProfile;
	setTravelerProfile: (profile: TravelerProfile) => void;
	groupSize: number;
	setGroupSize: (size: number) => void;
	totalBudget: number;
	setTotalBudget: (budget: number) => void;
	effectiveTravelers: number;
	destinations: DestinationPreset[];
	currentDest: DestinationPreset;
	onSelectDestination: (dest: DestinationPreset) => void;
	onSearchDestinations: (query: string) => Promise<DestinationPreset[]>;
	onStartPlanning: () => void;
	onBack: () => void;
}

const MODE_COPY: Record<
	PlanningMode,
	{ title: string; description: string; destinationTitle: string }
> = {
	discover: {
		title: "Let’s find the right trip",
		description:
			"Start with the kind of experience you want. We’ll match it to a destination and plan.",
		destinationTitle: "Destinations matched to your mood",
	},
	destination: {
		title: "Set up your destination",
		description:
			"Choose a place, then tell us who is travelling and what you want to spend.",
		destinationTitle: "Choose your destination",
	},
	road_trip: {
		title: "Build your road-trip plan",
		description:
			"Pick a destination and we’ll compare the available road, toll, and fuel options.",
		destinationTitle: "Choose a road-trip destination",
	},
	curated: {
		title: "Customize a curated trip",
		description:
			"Begin with a ready-made destination plan, then adjust the travellers and budget.",
		destinationTitle: "Choose a curated plan",
	},
};

export function TripSetup({
	mode,
	selectedMood,
	setSelectedMood,
	distanceRange,
	onSelectDistanceRange,
	currentCoordinates,
	isLocating,
	locationError,
	onRequestLocation,
	travelerProfile,
	setTravelerProfile,
	groupSize,
	setGroupSize,
	totalBudget,
	setTotalBudget,
	effectiveTravelers,
	destinations,
	currentDest,
	onSelectDestination,
	onSearchDestinations,
	onStartPlanning,
	onBack,
}: TripSetupProps) {
	const copy = MODE_COPY[mode];
	const [destinationQuery, setDestinationQuery] = useState("");
	const [showAllDestinations, setShowAllDestinations] = useState(false);
	const [searchState, setSearchState] = useState<{
		query: string;
		results: DestinationPreset[];
		loading: boolean;
		error: string;
	}>({ query: "", results: [], loading: false, error: "" });
	const query = destinationQuery.trim();
	const filteredDestinations =
		mode === "discover" &&
		distanceRange !== "any" &&
		currentCoordinates
			? destinations.filter(
					(destination) =>
						getDistanceKm(currentCoordinates, destination.coordinates) <=
						Number(distanceRange),
				)
			: destinations;
	useEffect(() => {
		let current = true;
		if (query.length < 2) return;

		const timeout = window.setTimeout(() => {
			setSearchState({
				query,
				results: [],
				loading: true,
				error: "",
			});
			void onSearchDestinations(query)
				.then((results) => {
					if (current) {
						setSearchState({
							query,
							results,
							loading: false,
							error: "",
						});
					}
				})
				.catch((error: unknown) => {
					if (current) {
						setSearchState({
							query,
							results: [],
							loading: false,
							error:
								error instanceof Error
									? error.message
									: "Could not search places. Please try again.",
						});
					}
				});
		}, 300);

		return () => {
			current = false;
			window.clearTimeout(timeout);
		};
	}, [onSearchDestinations, query]);

	const isSearching =
		query.length >= 2 &&
		(searchState.query !== query || searchState.loading);
	const searchError =
		searchState.query === query ? searchState.error : "";
	const searchedDestinations = useMemo(() => {
		const candidates = query
			? searchState.query === query
				? searchState.results
				: []
			: filteredDestinations;
		if (
			mode !== "discover" ||
			distanceRange === "any" ||
			!currentCoordinates
		) {
			return query.length === 1 ? [] : candidates;
		}
		return candidates.filter(
			(destination) =>
				getDistanceKm(currentCoordinates, destination.coordinates) <=
				Number(distanceRange),
		);
	}, [
		currentCoordinates,
		distanceRange,
		filteredDestinations,
		mode,
		query,
		searchState,
	]);
	const visibleDestinations =
		!query && showAllDestinations
			? searchedDestinations
			: searchedDestinations.slice(0, 8);

	return (
		<div className="min-h-screen bg-slate-50">
			<header className="border-b border-slate-200 bg-white">
				<div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
					<button
						type="button"
						onClick={onBack}
						className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-950"
					>
						<ArrowLeft className="w-4 h-4" />
						All planning options
					</button>
					<div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
						<span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center">
							1
						</span>
						<span>Trip setup</span>
						<span className="text-slate-300">—</span>
						<span>2. Plan</span>
					</div>
				</div>
			</header>

			<main className="max-w-7xl mx-auto px-5 sm:px-8 py-9 sm:py-12">
				<div className="max-w-3xl">
					<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
						Step 1 of 2
					</p>
					<h1 className="mt-3 text-3xl sm:text-4xl font-black text-slate-950">
						{copy.title}
					</h1>
					<p className="mt-3 text-base text-slate-600">{copy.description}</p>
				</div>

				<div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5">
					<div className="lg:col-span-8 space-y-5">
						{mode === "discover" && (
							<>
								<section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
									<div className="flex items-center gap-2 mb-4">
										<Sparkles className="w-5 h-5 text-blue-700" />
										<h2 className="font-extrabold text-slate-950">
											What kind of trip feels right?
										</h2>
									</div>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										{MOOD_OPTIONS.map((mood) => {
											const active = selectedMood === mood.id;
											return (
												<button
													key={mood.id}
													type="button"
													onClick={() => setSelectedMood(mood.id)}
													className={`text-left p-4 rounded-xl border transition-all ${
														active
															? "border-blue-600 bg-blue-50"
															: "border-slate-200 hover:border-slate-300"
													}`}
												>
													<div
														className={`flex items-center gap-2 font-bold ${
															active ? "text-blue-800" : "text-slate-900"
														}`}
													>
														{mood.icon}
														{mood.label}
													</div>
													<p className="mt-1 text-xs text-slate-500">
														{mood.description}
													</p>
												</button>
											);
										})}
									</div>
								</section>

								<section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
									<div className="flex items-start justify-between gap-4">
										<div>
											<div className="flex items-center gap-2">
												<MapPin className="w-5 h-5 text-blue-700" />
												<h2 className="font-extrabold text-slate-950">
													How far do you want to travel?
												</h2>
											</div>
											<p className="mt-1 text-xs text-slate-500">
												Choose a distance from your current location.
											</p>
										</div>
										<button
											type="button"
											onClick={onRequestLocation}
											disabled={isLocating}
											className="shrink-0 inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
										>
											<LocateFixed className="w-3.5 h-3.5" />
											{isLocating
												? "Finding..."
												: currentCoordinates
													? "Update location"
													: "Use my location"}
										</button>
									</div>

									<div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2">
										{DISTANCE_OPTIONS.map((option) => {
											const active = distanceRange === option.id;
											return (
												<button
													key={option.id}
													type="button"
													onClick={() => onSelectDistanceRange(option.id)}
													className={`text-left p-3 rounded-xl border transition-all ${
														active
															? "border-blue-600 bg-blue-50"
															: "border-slate-200 hover:border-slate-300"
													}`}
												>
													<span
														className={`block text-xs font-extrabold ${
															active ? "text-blue-800" : "text-slate-900"
														}`}
													>
														{option.label}
													</span>
													<span className="mt-1 block text-[10px] leading-tight text-slate-500">
														{option.description}
													</span>
												</button>
											);
										})}
									</div>

									{locationError && (
										<p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
											{locationError}
										</p>
									)}
									{distanceRange !== "any" && !currentCoordinates && (
										<p className="mt-3 text-xs text-slate-500">
											Use your current location to filter destinations by this
											distance.
										</p>
									)}
								</section>
							</>
						)}

						<section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
							<div className="flex items-center justify-between gap-3 mb-4">
								<div>
									<h2 className="font-extrabold text-slate-950">
										{copy.destinationTitle}
									</h2>
									<p className="text-xs text-slate-500 mt-1">
										You can change this later in the planning workspace.
									</p>
								</div>
								{mode === "road_trip" && (
									<span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 bg-teal-50 border border-teal-200 px-3 py-1.5 rounded-full">
										<Route className="w-3.5 h-3.5" />
										Road-trip ready
									</span>
								)}
							</div>
							<div className="relative mb-3">
								<Search className="pointer-events-none absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" />
								<input
									type="search"
									value={destinationQuery}
									onChange={(event) => {
										setDestinationQuery(event.target.value);
										setShowAllDestinations(false);
									}}
									placeholder="Search an Indian city, town, village, or state"
									className="min-h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
								/>
							</div>
							<p className="mb-3 text-[11px] text-slate-500">
								Search by place name or state. Settlement data from{" "}
								<a
									href="https://www.geonames.org/"
									target="_blank"
									rel="noreferrer"
									className="underline underline-offset-2 hover:text-slate-700"
								>
									GeoNames (CC BY 4.0)
								</a>
								.
							</p>
							<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
								{visibleDestinations.map((dest) => {
									const active = dest.id === currentDest.id;
									const moodMatch = dest.recommendedMoods.includes(selectedMood);
									const distanceKm = currentCoordinates
										? getDistanceKm(currentCoordinates, dest.coordinates)
										: null;
									return (
										<button
											key={dest.id}
											type="button"
											onClick={() => onSelectDestination(dest)}
											className={`text-left p-4 rounded-xl border transition-all ${
												active
													? "border-blue-600 bg-blue-50"
													: "border-slate-200 hover:border-slate-300"
											}`}
										>
											<div className="flex items-start justify-between gap-3">
												<div>
													<p className="text-xs font-bold uppercase tracking-wider text-slate-400">
														{dest.stateOrCountry}
													</p>
													<h3 className="mt-1 font-extrabold text-slate-950">
														{dest.destination}
													</h3>
												</div>
												{mode === "discover" && moodMatch && (
													<span className="text-[10px] font-bold uppercase tracking-wide text-blue-700 bg-white border border-blue-200 px-2 py-1 rounded-full">
														Good match
													</span>
												)}
											</div>
											{distanceKm !== null && (
												<p className="mt-2 text-[11px] font-bold text-blue-700">
													~{Math.round(distanceKm).toLocaleString("en-IN")} km
													from your location
												</p>
											)}
											<p className="mt-2 text-xs text-slate-600 leading-relaxed">
												{dest.tagline}
											</p>
											{dest.isSettlement && (
												<p className="mt-2 text-[11px] font-medium text-amber-800">
													Place listed; verified attractions and stay details
													may be limited.
												</p>
											)}
										</button>
									);
								})}
								{searchedDestinations.length === 0 && (
									<div className="sm:col-span-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
										{isSearching
											? "Searching Indian settlements..."
											: searchError
												? searchError
												: query.length === 1
													? "Type at least two characters to search Indian settlements."
													: "No places match your search. Try another place name or state."}
									</div>
								)}
							</div>
							{!query && searchedDestinations.length > 8 && (
								<button
									type="button"
									onClick={() => setShowAllDestinations((current) => !current)}
									className="mt-3 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
								>
									{showAllDestinations
										? "Show fewer destinations"
										: `Show all ${searchedDestinations.length} destinations`}
								</button>
							)}
						</section>
					</div>

					<aside className="lg:col-span-4 space-y-5">
						<section className="bg-white border border-slate-200 rounded-2xl p-5">
							<div className="flex items-center gap-2">
								<Users className="w-5 h-5 text-blue-700" />
								<h2 className="font-extrabold text-slate-950">
									Who is travelling?
								</h2>
							</div>
							<div className="mt-4 grid grid-cols-2 gap-2">
								{PROFILE_OPTIONS.map((profile) => {
									const active = travelerProfile === profile.id;
									return (
										<button
											key={profile.id}
											type="button"
											onClick={() => setTravelerProfile(profile.id)}
											className={`text-left p-3 rounded-xl border ${
												active
													? "border-blue-600 bg-blue-50"
													: "border-slate-200 hover:border-slate-300"
											}`}
										>
											<span
												className={`block text-sm font-bold ${
													active ? "text-blue-800" : "text-slate-900"
												}`}
											>
												{profile.label}
											</span>
											<span className="block mt-0.5 text-[11px] text-slate-500">
												{profile.description}
											</span>
										</button>
									);
								})}
							</div>

							{(travelerProfile === "group" ||
								travelerProfile === "family_with_child") && (
								<div
									role="group"
									aria-label="Group size"
									className="mt-4 flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-3"
								>
									<span className="text-xs font-semibold text-slate-600">
										{travelerProfile === "family_with_child"
											? "Family size"
											: "Group size"}
									</span>
									<div className="flex items-center rounded-lg border border-slate-300 bg-white p-1 shadow-sm">
										<button
											type="button"
											onClick={() => setGroupSize(Math.max(2, groupSize - 1))}
											aria-label="Decrease group size"
											className="w-8 h-8 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
											disabled={groupSize <= 2}
										>
											<Minus className="w-4 h-4" />
										</button>
										<span
											aria-live="polite"
											className="w-10 text-center text-sm font-extrabold text-slate-950"
										>
											{groupSize}
										</span>
										<button
											type="button"
											onClick={() => setGroupSize(Math.min(15, groupSize + 1))}
											aria-label="Increase group size"
											className="w-8 h-8 rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center"
											disabled={groupSize >= 15}
										>
											<Plus className="w-4 h-4" />
										</button>
									</div>
								</div>
							)}
						</section>

						<section className="bg-slate-950 text-white rounded-2xl p-5">
							<div className="flex items-center gap-2">
								<Wallet className="w-5 h-5 text-teal-300" />
								<h2 className="font-extrabold">Trip budget</h2>
							</div>
							<p className="mt-1 text-xs text-slate-400">
								We’ll keep the estimate visible as you plan.
							</p>
							<div className="mt-5">
								<p className="text-3xl font-black">
									₹{totalBudget.toLocaleString("en-IN")}
								</p>
								<p className="mt-1 text-xs text-slate-400">
									~₹
									{Math.round(totalBudget / effectiveTravelers).toLocaleString(
										"en-IN",
									)}{" "}
									per traveler
								</p>
							</div>
							<input
								type="range"
								min={10000}
								max={100000}
								step={2000}
								value={totalBudget}
								onChange={(event) =>
									setTotalBudget(Number(event.target.value))
								}
								className="mt-5 w-full accent-teal-400"
							/>
							<div className="mt-2 flex justify-between text-[10px] text-slate-400">
								<span>₹10k</span>
								<span>₹50k</span>
								<span>₹1L</span>
							</div>
						</section>

						{travelerProfile === "family_with_child" && (
							<div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
								<Baby className="w-4 h-4 shrink-0 mt-0.5" />
								Child-friendly notes will appear in your itinerary and stays.
							</div>
						)}

						<button
							type="button"
							onClick={onStartPlanning}
							className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl px-5 py-3.5 font-bold transition-colors"
						>
							Build my trip
							<ArrowRight className="w-4 h-4" />
						</button>
					</aside>
				</div>
			</main>
		</div>
	);
}
