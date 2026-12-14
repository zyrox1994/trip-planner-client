"use client";

import type { ReactNode } from "react";
import {
	Compass,
	Map,
	MapPinned,
	Route,
	Sparkles,
	SquareStack,
	User,
} from "lucide-react";

export type PlanningMode =
	| "discover"
	| "destination"
	| "road_trip"
	| "curated";

interface TripWelcomeProps {
	onSelectMode: (mode: PlanningMode) => void;
	userName?: string;
	onLogin: () => void;
	onSignup: () => void;
	onOpenHistory: () => void;
}

const ENTRY_OPTIONS: {
	mode: PlanningMode;
	title: string;
	description: string;
	eyebrow: string;
	icon: ReactNode;
}[] = [
	{
		mode: "discover",
		title: "Help me decide",
		description:
			"Tell us your mood, pace, and travel group. We’ll narrow down where you should go.",
		eyebrow: "No destination yet",
		icon: <Sparkles className="w-5 h-5" />,
	},
	{
		mode: "destination",
		title: "I know my destination",
		description:
			"Choose your place and build the complete itinerary, stays, routes, and budget.",
		eyebrow: "Destination in mind",
		icon: <MapPinned className="w-5 h-5" />,
	},
	{
		mode: "road_trip",
		title: "Plan a road trip",
		description:
			"Compare scenic and faster routes, tolls, fuel costs, and road-trip stops.",
		eyebrow: "Driving the journey",
		icon: <Route className="w-5 h-5" />,
	},
	{
		mode: "curated",
		title: "Explore curated trips",
		description:
			"Start from a ready-made destination plan and customize it to your group.",
		eyebrow: "Ready-made inspiration",
		icon: <SquareStack className="w-5 h-5" />,
	},
];

export function TripWelcome({
	onSelectMode,
	userName,
	onLogin,
	onSignup,
	onOpenHistory,
}: TripWelcomeProps) {
	return (
		<div className="min-h-screen bg-slate-50">
			<header className="border-b border-slate-200 bg-white">
				<div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
					<div className="flex items-center gap-3">
						<div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
							<Compass className="w-5 h-5" />
						</div>
						<div>
							<p className="font-bold text-slate-950">WanderSpark</p>
							<p className="text-xs text-slate-500">AI trip planner</p>
						</div>
					</div>
					<div className="flex items-center gap-2">
						{userName ? (
							<button
								type="button"
								onClick={onOpenHistory}
								className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
							>
								<User className="w-3.5 h-3.5" />
								My trips
							</button>
						) : (
							<>
								<button
									type="button"
									onClick={onLogin}
									className="rounded-xl px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
								>
									Log in
								</button>
								<button
									type="button"
									onClick={onSignup}
									className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
								>
									Sign up
								</button>
							</>
						)}
					</div>
				</div>
			</header>

			<main>
				<section className="bg-slate-950 text-white">
					<div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
						<div className="max-w-3xl">
							<div className="inline-flex items-center gap-2 text-sm font-semibold text-teal-300 mb-5">
								<Map className="w-4 h-4" />
								Plan with clarity, not tabs
							</div>
							<h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05]">
								Where would you like to begin?
							</h1>
							<p className="mt-5 text-lg text-slate-300 max-w-2xl leading-relaxed">
								Choose the path that fits you. WanderSpark will turn your
								preferences into one focused, budget-aware trip plan.
							</p>
						</div>
					</div>
				</section>

				<section className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						{ENTRY_OPTIONS.map((option) => (
							<button
								key={option.mode}
								type="button"
								onClick={() => onSelectMode(option.mode)}
								className="group text-left bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-sm hover:border-blue-300 hover:shadow-md transition-all"
							>
								<div className="flex items-start justify-between gap-4">
									<div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
										{option.icon}
									</div>
									<span className="text-xs font-bold uppercase tracking-wider text-slate-400">
										{option.eyebrow}
									</span>
								</div>
								<h2 className="mt-6 text-xl font-extrabold text-slate-950">
									{option.title}
								</h2>
								<p className="mt-2 text-sm leading-relaxed text-slate-600">
									{option.description}
								</p>
								<span className="mt-5 inline-flex text-sm font-bold text-blue-700">
									Start here →
								</span>
							</button>
						))}
					</div>

					<div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-500">
						<span>✓ Personalized recommendations</span>
						<span>✓ Live budget tracking</span>
						<span>✓ Routes, stays, and meals in one place</span>
					</div>
				</section>
			</main>
		</div>
	);
}
