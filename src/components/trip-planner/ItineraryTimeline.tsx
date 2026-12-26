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
	isGeneratingDraft?: boolean;
}

export function ItineraryTimeline({
	destinationName,
	items,
	travelerProfile,
	effectiveTravelers,
	swappedPlaces,
	onSmartSwap,
	isGeneratingDraft,
}: ItineraryTimelineProps) {
	const mergeRepeatedStops = (dayItems: ItineraryItem[]) => {
		const merged: ItineraryItem[] = [];
		for (const item of dayItems) {
			const normalizedName = item.place.name
				.trim()
				.toLowerCase()
				.replace(/\s*-\s*(breakfast|lunch|dinner)$/i, "");
			const existing = merged.find(
				(candidate) =>
					candidate.place.name
						.trim()
						.toLowerCase()
						.replace(/\s*-\s*(breakfast|lunch|dinner)$/i, "") ===
					normalizedName,
			);
			if (!existing) {
				merged.push({ ...item, notes: item.notes });
				continue;
			}

			existing.startTime =
				existing.startTime < item.startTime
					? existing.startTime
					: item.startTime;
			existing.endTime =
				existing.endTime > item.endTime
					? existing.endTime
					: item.endTime;
			if (!existing.notes.includes(item.notes) && item.notes) {
				existing.notes = `${existing.notes} ${item.notes}`.trim();
			}
			existing.sequenceOrder = Math.min(
				existing.sequenceOrder,
				item.sequenceOrder,
			);
		}
		return merged.sort((a, b) => a.startTime.localeCompare(b.startTime));
	};

	const formatTime = (time: string) => {
		const [hours, minutes] = time.split(":").map(Number);
		return new Date(2026, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
			hour: "numeric",
			minute: "2-digit",
			hour12: true,
		});
	};

	const durationMinutes = (startTime: string, endTime: string) => {
		const [startHours, startMinutes] = startTime.split(":").map(Number);
		const [endHours, endMinutes] = endTime.split(":").map(Number);
		return Math.max(
			0,
			endHours * 60 + endMinutes - (startHours * 60 + startMinutes),
		);
	};

	return (
		<section className="space-y-4">
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div>
					<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
						{items.length > 0 ? `${new Set(items.map((item) => item.dayNumber)).size}-day itinerary` : "Day plan"}
					</p>
					<h2 className="mt-2 text-2xl font-black text-slate-950">
						Smart Schedule — {destinationName}
					</h2>
					<p className="mt-1 text-sm text-slate-600">
						Automatically paced with destination idle times and contextual meals
						right along your route.
					</p>
				</div>

				{items.length === 0 && (
					<div className="rounded-2xl border border-violet-200 bg-violet-50 p-6 text-center">
						<RefreshCw className="mx-auto h-5 w-5 animate-spin text-violet-600" />
						<p className="mt-3 font-extrabold text-violet-950">
							Generating your complete AI itinerary
						</p>
						<p className="mt-1 text-sm text-violet-700">
							Adding attractions, meal stops, timings, stay return, and practical details.
						</p>
					</div>
				)}
				<div className="flex items-center gap-2">
					{isGeneratingDraft && (
						<span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-700">
							<RefreshCw className="h-3.5 w-3.5 animate-spin" />
							Updating itinerary
						</span>
					)}
				</div>
			</div>

			{Array.from(new Set(items.map((item) => item.dayNumber))).sort((a, b) => a - b).map((dayNumber) => (
				<div key={dayNumber} className="space-y-3.5">
					<div className="sticky top-[96px] z-10 flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
						<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-black text-white">
							{dayNumber}
						</span>
						<div>
							<p className="text-xs font-bold uppercase tracking-wider text-slate-400">Day {dayNumber}</p>
							<p className="text-sm font-extrabold text-slate-900">
								{items.filter((item) => item.dayNumber === dayNumber).length} planned stops
							</p>
						</div>
					</div>
					{mergeRepeatedStops(items.filter((item) => item.dayNumber === dayNumber)).map((item) => {
					const style = ITEM_TYPE_STYLES[item.type];
					const isSwapped = Boolean(swappedPlaces[item.id]);

					return (
						<article
							key={item.id}
							className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
						>
							<div className="grid grid-cols-1 md:grid-cols-[132px_minmax(0,1fr)_auto]">
								<div className={`border-b p-4 md:border-b-0 md:border-r border-slate-200 ${style.badgeBg}`}>
									<p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
										Scheduled
									</p>
									<p className="mt-2 text-lg font-black leading-tight text-slate-950">
										{formatTime(item.startTime)}
									</p>
									<p className="mt-1 text-xs font-bold text-slate-600">
										to {formatTime(item.endTime)}
									</p>
									<div className="mt-3 inline-flex rounded-lg bg-white/80 px-2 py-1 text-[10px] font-extrabold text-slate-700">
										{durationMinutes(item.startTime, item.endTime)} min
									</div>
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
										{item.place.rating > 0 ? (
											<span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">
												<Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
												{item.place.rating}
												<span className="text-slate-400 font-normal">
													{item.place.reviewCount > 0
														? `(${item.place.reviewCount.toLocaleString()} reviews)`
														: ""}
												</span>
											</span>
										) : (
											<span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
												Rating unavailable
											</span>
										)}
									</div>

									<p className="mt-2 text-sm leading-relaxed text-slate-600">
										{item.place.reviewSummary}
									</p>

									<div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-2">
										<div>
											<p className="font-bold uppercase tracking-wide text-slate-400">Exact place</p>
											<p className="mt-1 font-extrabold text-slate-800">{item.place.name}</p>
											{item.place.primaryType && (
												<p className="mt-0.5 text-slate-500">{item.place.primaryType.replaceAll("_", " ")}</p>
											)}
										</div>
										{item.place.exactAddress && (
											<div>
												<p className="font-bold uppercase tracking-wide text-slate-400">Address</p>
												<p className="mt-1 leading-relaxed text-slate-700">{item.place.exactAddress}</p>
											</div>
										)}
										{item.place.openingHours && (
											<div className="sm:col-span-2">
												<p className="font-bold uppercase tracking-wide text-slate-400">Opening hours</p>
												<p className="mt-1 leading-relaxed text-slate-700">{item.place.openingHours}</p>
											</div>
										)}
									</div>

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
										{item.place.avgCostPerPerson > 0 ? (
											<span className="text-base font-extrabold text-slate-900">
												₹
												{(
													item.place.avgCostPerPerson * effectiveTravelers
												).toLocaleString("en-IN")}
												{item.type === "activity" && (
													<span className="block text-[10px] font-bold uppercase text-slate-500">
														Entry estimate
													</span>
												)}
											</span>
										) : (
											<span className="text-xs font-bold text-slate-500">
												{item.place.category === "attraction"
													? "Entry fee not published"
													: "Price not published"}
											</span>
										)}
									</div>

									<div className="flex flex-wrap items-center justify-end gap-2">
										<button
											type="button"
											onClick={() => onSmartSwap(item)}
											disabled={isGeneratingDraft}
											className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl border transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
												isSwapped
													? "bg-purple-600 text-white border-purple-600"
													: "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100"
											}`}
										>
											<RefreshCw className="w-3.5 h-3.5" />
											{isSwapped ? "Restore / Swap" : "Smart Swap"}
										</button>

										<a
											href={
												item.place.googleMapsUrl ||
												`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.place.name)}`
											}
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
			))}
		</section>
	);
}
