import { useEffect, useRef, useState } from "react";
import {
	AlertCircle,
	ArrowUpRight,
	Baby,
	CalendarDays,
	Clock,
	ExternalLink,
	Landmark,
	LoaderCircle,
	MapPin,
	Navigation,
	RefreshCw,
	Sparkles,
	Star,
	Wallet,
	X,
} from "lucide-react";
import { ItineraryItem } from "@/types/trip";
import { api } from "@/lib/api";
import type { ItinerarySwapOption } from "@/lib/api";
import { ImageCarousel } from "./ImageCarousel";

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

function formatTime(time: string) {
	const match = /^(\d{1,2}):(\d{2})/.exec(time);
	if (!match) return time;
	const hours = Number(match[1]);
	const minutes = Number(match[2]);
	if (hours > 23 || minutes > 59) return time;
	const displayHour = hours % 12 || 12;
	return `${displayHour}:${String(minutes).padStart(2, "0")} ${
		hours < 12 ? "AM" : "PM"
	}`;
}

function durationMinutes(startTime: string, endTime: string) {
	const [startHours, startMinutes] = startTime.split(":").map(Number);
	const [endHours, endMinutes] = endTime.split(":").map(Number);
	return Math.max(
		0,
		endHours * 60 + endMinutes - (startHours * 60 + startMinutes),
	);
}

function stopSpend(item: ItineraryItem, effectiveTravelers: number) {
	return (
		item.estimatedCost ||
		item.place.avgCostPerPerson *
			(item.place.category === "hotel" ? 1 : effectiveTravelers)
	);
}

function PlaceDetailsDialog({
	item,
	effectiveTravelers,
	onClose,
}: {
	item: ItineraryItem;
	effectiveTravelers: number;
	onClose: () => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const style = ITEM_TYPE_STYLES[item.type];
	const initialPhotoUrls =
		item.place.imageUrls || (item.place.imageUrl ? [item.place.imageUrl] : []);
	const [photoUrls, setPhotoUrls] = useState(initialPhotoUrls);
	const [photoAttributions, setPhotoAttributions] = useState(
		item.place.photoAttributions || [],
	);
	const [isLoadingPhotos, setIsLoadingPhotos] = useState(
		initialPhotoUrls.length === 0 && Boolean(item.place.photoEndpoint),
	);
	const [photoError, setPhotoError] = useState<string | null>(null);
	const [photoRetryCount, setPhotoRetryCount] = useState(0);
	const hasUnavailableReviewSummary =
		/reviews?\s+not\s+published/i.test(item.place.reviewSummary);
	const totalSpend = stopSpend(item, effectiveTravelers);
	const mapsUrl =
		item.place.googleMapsUrl ||
		`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
			item.place.name,
		)}`;
	const detailRows = [
		{
			label: "Place type",
			value:
				item.place.primaryType?.replaceAll("_", " ") ||
				item.place.category,
		},
		{ label: "Address", value: item.place.exactAddress },
		{ label: "Opening hours", value: item.place.openingHours },
		{
			label: "Rating",
			value: item.place.rating > 0 ? `${item.place.rating} / 5` : undefined,
		},
		{
			label: "Reviews",
			value: `${item.place.reviewCount.toLocaleString("en-IN")} ${
				item.place.reviewCount === 1 ? "review" : "reviews"
			}`,
		},
		{
			label: "Scheduled time",
			value: `${formatTime(item.startTime)} – ${formatTime(item.endTime)}`,
		},
		{
			label: "Planned duration",
			value: `${durationMinutes(item.startTime, item.endTime)} minutes`,
		},
		{
			label: "Recommended visit time",
			value:
				item.place.recommendedIdleMinutes > 0 &&
				item.place.category !== "hotel"
					? `${item.place.recommendedIdleMinutes} minutes`
					: undefined,
		},
		{
			label: "Estimated total spend",
			value:
				totalSpend > 0
					? `₹${totalSpend.toLocaleString("en-IN")}`
					: undefined,
		},
		{
			label:
				item.place.category === "hotel"
					? "Price per night"
					: "Typical cost per person",
			value:
				item.place.avgCostPerPerson > 0
					? `₹${item.place.avgCostPerPerson.toLocaleString("en-IN")}`
					: undefined,
		},
		{
			label: "Price information",
			value: item.place.priceSource
				?.replaceAll("_", " ")
				.replaceAll("-", " "),
		},
		{
			label: "Price last verified",
			value: item.place.priceVerifiedAt
				? new Date(item.place.priceVerifiedAt).toLocaleDateString()
				: undefined,
		},
		{
			label: "Family suitability",
			value:
				item.place.isChildFriendly === undefined
					? undefined
					: item.place.isChildFriendly
						? "Marked as child-friendly"
						: "May need additional accessibility planning",
		},
		{
			label: "Distance from city center",
			value:
				item.place.distanceFromCenterKm !== undefined
					? `${item.place.distanceFromCenterKm} km`
					: undefined,
		},
		{ label: "Itinerary note", value: item.notes || undefined },
	].filter(
		(row): row is { label: string; value: string } => Boolean(row.value),
	);

	useEffect(() => {
		const endpoint = item.place.photoEndpoint;
		if (!endpoint || photoUrls.length > 0) return;

		let isActive = true;
		api
			.placePhotos(endpoint)
			.then((result) => {
				if (!isActive) return;
				setPhotoUrls(result.imageUrls);
				setPhotoAttributions(result.photoAttributions);
			})
			.catch(() => {
				if (isActive) {
					setPhotoError(
						"Google photos could not be loaded. Please try again.",
					);
				}
			})
			.finally(() => {
				if (isActive) setIsLoadingPhotos(false);
			});

		return () => {
			isActive = false;
		};
	}, [item.place.photoEndpoint, photoRetryCount, photoUrls.length]);

	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;
		dialog.showModal();
		return () => {
			if (dialog.open) dialog.close();
		};
	}, []);

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby="place-details-title"
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
			className="fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none items-end justify-center overflow-hidden border-0 bg-transparent p-0 text-slate-950 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm sm:items-center sm:p-5"
		>
			<div className="flex max-h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-2xl sm:max-h-[min(92dvh,900px)] sm:rounded-[28px]">
				<header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-6">
					<div className="flex min-w-0 items-center gap-3">
						<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-950 text-white">
							<Landmark className="h-5 w-5" />
						</span>
						<div className="min-w-0">
							<p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-blue-700">
								Day {item.dayNumber} · Stop {item.sequenceOrder}
							</p>
							<p className="truncate text-sm font-bold text-slate-800">
								{style.label}
							</p>
						</div>
					</div>
					<button
						type="button"
						onClick={onClose}
						autoFocus
						aria-label="Close place details"
						className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
					>
						<X className="h-5 w-5" />
					</button>
				</header>

				<div className="min-h-0 overflow-y-auto overscroll-contain">
					<div className="grid lg:grid-cols-2">
						<div className="min-w-0 bg-slate-100 p-3 sm:p-5 lg:order-2 lg:p-0">
							{isLoadingPhotos && photoUrls.length === 0 ? (
								<div className="flex aspect-[16/10] flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl bg-white text-sm font-semibold text-slate-600 lg:aspect-auto lg:h-full lg:min-h-[380px] lg:rounded-none">
									<LoaderCircle className="h-7 w-7 animate-spin text-blue-700" />
									<span>Loading photos from Google Maps…</span>
								</div>
							) : (
								<ImageCarousel
									images={photoUrls}
									alt={`${item.place.name} photos`}
									sizes="(max-width: 1024px) 100vw, 50vw"
									aspectClassName="aspect-[16/10] overflow-hidden rounded-2xl lg:aspect-auto lg:h-full lg:min-h-[380px] lg:rounded-none"
								/>
							)}
							<div className="mt-2 space-y-1 px-1 text-[11px] text-slate-500 lg:px-5">
								{photoError && (
									<div className="flex flex-wrap items-center gap-2">
										<p role="status">{photoError}</p>
										<button
											type="button"
											onClick={() => {
												setPhotoError(null);
												setIsLoadingPhotos(true);
												setPhotoRetryCount((count) => count + 1);
											}}
											className="font-bold text-blue-700 underline underline-offset-2"
										>
											Retry
										</button>
									</div>
								)}
								{photoUrls.length > 0 && (
									<p>Place photos via Google Maps.</p>
								)}
								{photoAttributions.map(
									(attribution, index) => (
										<p key={`${attribution.displayName}-${index}`}>
											Photo credit:{" "}
											{attribution.uri ? (
												<a
													href={attribution.uri}
													target="_blank"
													rel="noopener noreferrer"
													className="font-semibold underline underline-offset-2"
												>
													{attribution.displayName}
												</a>
											) : (
												<span className="font-semibold">
													{attribution.displayName}
												</span>
											)}
										</p>
									),
								)}
							</div>
						</div>

						<div className="p-5 sm:p-7">
							<div className="flex flex-wrap items-center gap-2">
								<span
									className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] ${style.badgeBg} ${style.badgeText}`}
								>
									{style.label}
								</span>
								{item.place.rating > 0 && (
									<span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">
										<Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
										{item.place.rating}
										<span className="font-medium text-amber-800">
											({item.place.reviewCount.toLocaleString("en-IN")})
										</span>
									</span>
								)}
							</div>
							<h2
								id="place-details-title"
								className="mt-4 text-2xl font-black leading-tight tracking-tight text-slate-950 sm:text-3xl"
							>
								{item.place.name}
							</h2>
							{!hasUnavailableReviewSummary &&
								item.place.reviewSummary && (
									<p className="mt-3 text-sm leading-relaxed text-slate-600">
										{item.place.reviewSummary}
									</p>
								)}

							<div className="mt-5 grid grid-cols-2 gap-2">
								<div className="rounded-2xl border border-blue-100 bg-blue-50/80 p-3">
									<p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
										<Clock className="h-3.5 w-3.5" />
										Scheduled
									</p>
									<p className="mt-1.5 text-sm font-extrabold text-slate-900">
										{formatTime(item.startTime)}
									</p>
									<p className="text-xs text-slate-600">
										to {formatTime(item.endTime)}
									</p>
								</div>
								<div className="rounded-2xl border border-emerald-100 bg-emerald-50/80 p-3">
									<p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
										<Wallet className="h-3.5 w-3.5" />
										Estimated spend
									</p>
									<p className="mt-1.5 text-sm font-extrabold text-slate-900">
										{totalSpend > 0
											? `₹${totalSpend.toLocaleString("en-IN")}`
											: "Not available"}
									</p>
									<p className="text-xs text-slate-600">
										{durationMinutes(item.startTime, item.endTime)} min stop
									</p>
								</div>
							</div>

							{item.place.exactAddress && (
								<div className="mt-4 flex gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
									<MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
									<div>
										<p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
											Location
										</p>
										<p className="mt-1 text-sm leading-relaxed text-slate-700">
											{item.place.exactAddress}
										</p>
									</div>
								</div>
							)}

							{item.place.isChildFriendly !== undefined && (
								<div
									className={`mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ${
										item.place.isChildFriendly
											? "bg-teal-50 text-teal-800"
											: "bg-amber-50 text-amber-800"
									}`}
								>
									{item.place.isChildFriendly ? (
										<Baby className="h-4 w-4" />
									) : (
										<AlertCircle className="h-4 w-4" />
									)}
									{item.place.isChildFriendly
										? "Marked as child-friendly"
										: "May need additional accessibility planning"}
								</div>
							)}
						</div>
					</div>

					<div className="border-t border-slate-200 px-5 py-6 sm:px-7">
						<div className="mb-4 flex items-center gap-2">
							<span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
								<CalendarDays className="h-4 w-4" />
							</span>
							<div>
								<h3 className="text-sm font-extrabold text-slate-950">
									Stop information
								</h3>
								<p className="text-xs text-slate-500">
									Details available for this place and itinerary stop
								</p>
							</div>
						</div>
						<dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
							{detailRows.map((row) => (
								<div
									key={row.label}
									className={`rounded-xl border border-slate-200 bg-white p-3 ${
										row.label === "About" ||
										row.label === "Address" ||
										row.label === "Opening hours" ||
										row.label === "Itinerary note"
											? "sm:col-span-2 lg:col-span-3"
											: ""
									}`}
								>
									<dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
										{row.label}
									</dt>
									<dd className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed text-slate-800">
										{row.value}
									</dd>
								</div>
							))}
						</dl>

						{item.place.amenities && item.place.amenities.length > 0 && (
							<div className="mt-5">
								<p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
									Amenities
								</p>
								<div className="mt-2 flex flex-wrap gap-1.5">
									{item.place.amenities.map((amenity) => (
										<span
											key={amenity}
											className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
										>
											{amenity}
										</span>
									))}
								</div>
							</div>
						)}

						{item.place.tags.length > 0 && (
							<div className="mt-5">
								<p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
									Highlights
								</p>
								<div className="mt-2 flex flex-wrap gap-1.5">
									{item.place.tags.map((tag) => (
										<span
											key={tag}
											className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800"
										>
											{tag}
										</span>
									))}
								</div>
							</div>
						)}

						{item.place.childFriendlyNotes && (
							<p className="mt-5 rounded-xl border border-teal-100 bg-teal-50 px-3 py-2 text-sm text-teal-900">
								<strong>Family tip:</strong> {item.place.childFriendlyNotes}
							</p>
						)}
					</div>
				</div>

				<footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
					<p className="hidden text-xs text-slate-500 sm:block">
						{item.place.name} · Day {item.dayNumber}
					</p>
					<div className="ml-auto flex w-full gap-2 sm:w-auto">
						<a
							href={mapsUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-bold text-blue-800 transition hover:bg-blue-100 sm:flex-none"
						>
							<Navigation className="h-4 w-4" />
							Open in Maps
							<ExternalLink className="h-3.5 w-3.5" />
						</a>
						<button
							type="button"
							onClick={onClose}
							className="min-h-11 flex-1 rounded-xl bg-slate-950 px-5 text-sm font-bold text-white transition hover:bg-slate-800 sm:flex-none"
						>
							Done
						</button>
					</div>
				</footer>
			</div>
		</dialog>
	);
}

interface ItineraryTimelineProps {
	destinationName: string;
	items: ItineraryItem[];
	effectiveTravelers: number;
	swapOptionsByItemId: Record<string, ItinerarySwapOption[]>;
	loadingSwapItemId: string | null;
	onRequestSmartSwap: (item: ItineraryItem) => void;
	onApplySwap: (
		item: ItineraryItem,
		option: ItinerarySwapOption,
		adjustEntireItinerary: boolean,
	) => void;
	onRetryDraft: () => void;
	canRetryDraft: boolean;
	isGeneratingDraft: boolean;
}

export function ItineraryTimeline({
	destinationName,
	items,
	effectiveTravelers,
	swapOptionsByItemId,
	loadingSwapItemId,
	onRequestSmartSwap,
	onApplySwap,
	onRetryDraft,
	canRetryDraft,
	isGeneratingDraft,
}: ItineraryTimelineProps) {
	const [pendingSwap, setPendingSwap] = useState<{
		itemId: string;
		option: ItinerarySwapOption;
	} | null>(null);
	const [selectedDetailsItem, setSelectedDetailsItem] =
		useState<ItineraryItem | null>(null);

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
						<RefreshCw
							className={`mx-auto h-5 w-5 text-violet-600 ${
								isGeneratingDraft ? "animate-spin" : ""
							}`}
						/>
						<p className="mt-3 font-extrabold text-violet-950">
							{isGeneratingDraft
								? "Creating your AI itinerary"
								: canRetryDraft
									? "Your AI itinerary could not be generated"
									: "Your itinerary is being prepared"}
						</p>
						<p className="mt-1 text-sm text-violet-700">
							{canRetryDraft
								? "Review the error above, then retry when ready."
								: "We are planning the stops, meal breaks, and timings around your trip."}
						</p>
						{canRetryDraft && !isGeneratingDraft && (
							<button
								type="button"
								onClick={onRetryDraft}
								className="mt-4 rounded-xl bg-violet-700 px-4 py-2 text-sm font-bold text-white hover:bg-violet-800"
							>
								Retry AI planning
							</button>
						)}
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
					const swapOptions = swapOptionsByItemId[item.id] || [];
					const isLoadingSwapOptions = loadingSwapItemId === item.id;
					const canSwap = item.type !== "transit";
					const estimatedSpend = stopSpend(item, effectiveTravelers);
					const selectedSwap =
						pendingSwap?.itemId === item.id ? pendingSwap.option : null;

					return (
						<article
							key={item.id}
							className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:border-slate-300 hover:shadow-md"
						>
							<button
								type="button"
								onClick={() => setSelectedDetailsItem(item)}
								aria-haspopup="dialog"
								aria-expanded={selectedDetailsItem?.id === item.id}
								aria-label={`View full details for ${item.place.name}`}
								className="grid w-full grid-cols-[76px_minmax(0,1fr)] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600 lg:grid-cols-[88px_minmax(0,1fr)_156px]"
							>
								<div
									className={`flex flex-col items-center justify-center border-r border-slate-200/70 px-1.5 py-3 ${style.badgeBg} ${style.border}`}
								>
									<p className="text-sm font-black leading-tight text-slate-950">
										{formatTime(item.startTime)}
									</p>
									<span className="my-1 h-px w-5 bg-slate-300" />
									<p className="text-[10px] font-semibold leading-tight text-slate-600">
										{formatTime(item.endTime)}
									</p>
								</div>

								<div className="min-w-0 p-3 transition-colors group-hover:bg-slate-50/60 sm:p-4">
									<div className="flex items-center justify-between gap-3">
										<span
											className={`inline-flex rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wide ${style.badgeBg} ${style.badgeText}`}
										>
											{style.label}
										</span>
										<ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-blue-700 lg:hidden" />
									</div>
									<h3 className="mt-1.5 line-clamp-1 text-base font-extrabold leading-snug tracking-tight text-slate-950 sm:text-lg">
										{item.place.name}
									</h3>
									<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px]">
										{item.place.rating > 0 && (
											<span className="inline-flex items-center gap-1 font-bold text-amber-800">
												<Star className="h-3 w-3 fill-amber-400 text-amber-400" />
												{item.place.rating}
											</span>
										)}
										{item.place.reviewCount > 0 && (
											<span className="font-medium text-slate-500">
												{item.place.reviewCount.toLocaleString("en-IN")}{" "}
												{item.place.reviewCount === 1 ? "review" : "reviews"}
											</span>
										)}
										<span className="inline-flex items-center gap-1 font-semibold text-slate-600">
											<Clock className="h-3 w-3 text-slate-400" />
											{durationMinutes(item.startTime, item.endTime)} min
										</span>
										{estimatedSpend > 0 && (
											<span className="font-bold text-emerald-800 lg:hidden">
												₹{estimatedSpend.toLocaleString("en-IN")}
												<span className="ml-1 font-medium text-emerald-700">est.</span>
											</span>
										)}
									</div>
									{item.place.exactAddress && (
										<p className="mt-2 flex min-w-0 items-center gap-1.5 text-[11px] leading-snug text-slate-500">
											<MapPin className="h-3 w-3 shrink-0 text-blue-600" />
											<span className="truncate">{item.place.exactAddress}</span>
										</p>
									)}
								</div>
								<div className="hidden flex-col justify-center border-l border-slate-100 bg-slate-50/70 px-3 text-right lg:flex">
									{estimatedSpend > 0 ? (
										<>
											<span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
												Est. spend
											</span>
											<span className="mt-0.5 text-base font-black text-slate-900">
												₹{estimatedSpend.toLocaleString("en-IN")}
											</span>
										</>
									) : (
										<span className="text-xs font-medium text-slate-400">
											Cost unavailable
										</span>
									)}
									{item.place.recommendedIdleMinutes > 0 &&
										item.type !== "stay" && (
											<span className="mt-2 text-[10px] font-semibold text-slate-500">
												{item.place.recommendedIdleMinutes} min suggested
											</span>
										)}
								</div>
							</button>

							<div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-3 py-2 sm:px-4">
								<div className="flex flex-wrap items-center justify-end gap-2">
									{canSwap && (
										<button
											type="button"
											onClick={() => onRequestSmartSwap(item)}
											disabled={isGeneratingDraft || isLoadingSwapOptions}
											className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-bold text-violet-700 transition-all hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-60"
										>
											{isLoadingSwapOptions ? (
												<RefreshCw className="h-3.5 w-3.5 animate-spin" />
											) : (
												<Sparkles className="h-3.5 w-3.5" />
											)}
											AI swap options
										</button>
									)}

									<a
										href={
											item.place.googleMapsUrl ||
											`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.place.name)}`
										}
										target="_blank"
										rel="noopener noreferrer"
										className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100"
									>
										<Navigation className="h-3.5 w-3.5" />
										Navigate
									</a>
								</div>
							</div>

							{swapOptions.length > 0 && (
								<div className="border-t border-violet-100 bg-violet-50/70 p-4 sm:p-5">
									<p className="text-sm font-extrabold text-violet-950">
										AI suggestions for this stop
									</p>
									<div className="mt-3 grid gap-2 sm:grid-cols-2">
										{swapOptions.map((option) => (
											<button
												key={option.place_id}
												type="button"
												onClick={() =>
													setPendingSwap({ itemId: item.id, option })
												}
												disabled={isGeneratingDraft}
												className={`rounded-xl border bg-white p-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
													selectedSwap?.place_id === option.place_id
														? "border-violet-500 ring-2 ring-violet-200"
														: "border-violet-100 hover:border-violet-300"
												}`}
											>
												<span className="block text-sm font-bold text-slate-900">
													{option.place_name}
												</span>
												<span className="mt-1 block text-xs leading-relaxed text-slate-600">
													{option.reason}
												</span>
												<span className="mt-2 block text-xs font-semibold text-slate-500">
													{option.rating > 0 ? `★ ${option.rating} · ` : ""}
													{option.review_count.toLocaleString("en-IN")}{" "}
													{option.review_count === 1 ? "review" : "reviews"}
												</span>
											</button>
										))}
									</div>
									{selectedSwap && (
										<div
											className="mt-4 rounded-xl border border-violet-200 bg-white p-4"
											role="group"
											aria-label="Confirm itinerary swap"
										>
											<p className="text-sm font-bold text-slate-900">
												Replace this stop with {selectedSwap.place_name}?
											</p>
											<p className="mt-1 text-xs leading-relaxed text-slate-600">
												Would you like AI to adjust the rest of the itinerary
												around this change?
											</p>
											<div className="mt-3 flex flex-wrap gap-2">
												<button
													type="button"
													onClick={() => {
														onApplySwap(item, selectedSwap, true);
														setPendingSwap(null);
													}}
													disabled={isGeneratingDraft}
													className="rounded-lg bg-violet-700 px-3 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-60"
												>
													Adjust itinerary with AI
												</button>
												<button
													type="button"
													onClick={() => {
														onApplySwap(item, selectedSwap, false);
														setPendingSwap(null);
													}}
													disabled={isGeneratingDraft}
													className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
												>
													Change this stop only
												</button>
												<button
													type="button"
													onClick={() => setPendingSwap(null)}
													disabled={isGeneratingDraft}
													className="rounded-lg px-3 py-2 text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-60"
												>
													Cancel
												</button>
											</div>
										</div>
									)}
								</div>
							)}
						</article>
					);
					})}
				</div>
			))}
			{selectedDetailsItem && (
				<PlaceDetailsDialog
					item={selectedDetailsItem}
					effectiveTravelers={effectiveTravelers}
					onClose={() => setSelectedDetailsItem(null)}
				/>
			)}
		</section>
	);
}
