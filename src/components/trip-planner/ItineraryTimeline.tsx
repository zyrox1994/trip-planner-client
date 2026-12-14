import React from "react";
import {
	Clock,
	Baby,
	AlertCircle,
	Star,
	RefreshCw,
	Navigation,
} from "lucide-react";
import { ItineraryItem, Place, TravelerProfile } from "@/types/trip";

const ITEM_TYPE_STYLES: Record<
	ItineraryItem["type"],
	{ label: string; badgeBg: string; badgeText: string; border: string }
> = {
	breakfast: {
		label: "Breakfast Stop",
		badgeBg: "bg-amber-100",
		badgeText: "text-amber-800",
		border: "border-l-amber-400",
	},
	lunch: {
		label: "Contextual Lunch",
		badgeBg: "bg-orange-100",
		badgeText: "text-orange-800",
		border: "border-l-orange-500",
	},
	snack: {
		label: "Evening Snacks",
		badgeBg: "bg-pink-100",
		badgeText: "text-pink-800",
		border: "border-l-pink-500",
	},
	dinner: {
		label: "Dinner Near Stay",
		badgeBg: "bg-indigo-100",
		badgeText: "text-indigo-800",
		border: "border-l-indigo-500",
	},
	activity: {
		label: "Sightseeing / Activity",
		badgeBg: "bg-teal-100",
		badgeText: "text-teal-800",
		border: "border-l-teal-500",
	},
	stay: {
		label: "Check-In",
		badgeBg: "bg-violet-100",
		badgeText: "text-violet-800",
		border: "border-l-violet-500",
	},
	transit: {
		label: "Transit",
		badgeBg: "bg-sky-100",
		badgeText: "text-sky-800",
		border: "border-l-sky-500",
	},
};

interface ItineraryTimelineProps {
	destinationName: string;
	items: ItineraryItem[];
	travelerProfile: TravelerProfile;
	effectiveTravelers: number;
	swappedPlaces: Record<string, Place>;
	onSmartSwap: (item: ItineraryItem) => void;
}

export function ItineraryTimeline({
	destinationName,
	items,
	travelerProfile,
	effectiveTravelers,
	swappedPlaces,
	onSmartSwap,
}: ItineraryTimelineProps) {
	return (
		<section className="space-y-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
						Day 1
					</p>
					<h2 className="mt-2 text-2xl font-black text-slate-950">
						Day 1 Smart Schedule — {destinationName}
					</h2>
					<p className="mt-1 text-sm text-slate-600">
						Automatically paced with destination idle times and contextual meals
						right along your route.
					</p>
				</div>
				<span className="text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1.5 rounded-full">
					Use Smart Swap to customize a stop
				</span>
			</div>

			<div className="space-y-3.5">
				{items.map((item) => {
					const style = ITEM_TYPE_STYLES[item.type];
					const hasSwap =
						item.smartSwapAlternatives && item.smartSwapAlternatives.length > 0;
					const isSwapped = Boolean(swappedPlaces[item.id]);

					return (
						<article
							key={item.id}
							className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
						>
							<div className="grid grid-cols-1 md:grid-cols-[96px_minmax(0,1fr)_auto]">
								<div className={`p-4 border-b md:border-b-0 md:border-r border-slate-200 ${style.badgeBg}`}>
									<p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
										Time
									</p>
									<p className="mt-1 text-sm font-black text-slate-950">
											{item.startTime} – {item.endTime}
									</p>
									<p className={`mt-3 text-[10px] font-bold ${style.badgeText}`}>
										{style.label}
									</p>
								</div>

								<div className="p-4 sm:p-5 min-w-0">
									<div className="flex flex-wrap items-center gap-2">
										<span
											className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg"
										>
											<Clock className="w-3.5 h-3.5 text-blue-600" />
											{item.place.recommendedIdleMinutes} min idle
										</span>
										{item.place.isChildFriendly ? (
											<span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
												<Baby className="w-3.5 h-3.5" /> Child Friendly
											</span>
										) : (
											travelerProfile === "family_with_child" && (
												<span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
													<AlertCircle className="w-3.5 h-3.5" /> Steep Steps /
													Carrier Needed
												</span>
											)
										)}
									</div>

									<div className="mt-3 flex flex-wrap items-center gap-2">
										<h3 className="text-base font-extrabold text-slate-900">
											{item.place.name}
										</h3>
										<span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">
											<Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
											{item.place.rating}
											<span className="text-slate-400 font-normal">
												({item.place.reviewCount.toLocaleString()})
											</span>
										</span>
									</div>

									<p className="mt-2 text-sm leading-relaxed text-slate-600">
										{item.place.reviewSummary}
									</p>

									{item.place.childFriendlyNotes &&
										travelerProfile === "family_with_child" && (
											<p className="text-xs font-medium text-teal-800 bg-teal-50/80 border border-teal-100 px-3 py-1.5 rounded-xl">
												🧸 <strong>Parent Tip:</strong>{" "}
												{item.place.childFriendlyNotes}
											</p>
										)}

									<p className="mt-3 text-xs text-slate-500 border-l-2 border-slate-200 pl-3">
										{item.notes}
									</p>
								</div>

								<div className="p-4 sm:p-5 border-t md:border-t-0 md:border-l border-slate-200 bg-slate-50/60 flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0">
									<div className="text-left md:text-right">
										<span className="text-[11px] text-slate-400 block">
											Est. Stop Spend
										</span>
										<span className="text-base font-extrabold text-slate-900">
											₹
											{(
												item.place.avgCostPerPerson * effectiveTravelers
											).toLocaleString("en-IN")}
										</span>
									</div>

									<div className="flex flex-wrap items-center justify-end gap-2">
										{hasSwap && (
											<button
												type="button"
												onClick={() => onSmartSwap(item)}
												className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border transition-all ${
													isSwapped
														? "bg-purple-600 text-white border-purple-600"
														: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
												}`}
											>
												<RefreshCw className="w-3.5 h-3.5" />
												{isSwapped ? "Restore Original" : "Smart Swap"}
											</button>
										)}

										<a
											href={item.place.googleMapsUrl}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100"
										>
											<Navigation className="w-3.5 h-3.5" />
											Navigate
										</a>
									</div>
								</div>
							</div>
						</article>
					);
				})}
			</div>
		</section>
	);
}
