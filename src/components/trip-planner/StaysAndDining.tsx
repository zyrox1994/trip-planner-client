"use client";

import { useEffect, useRef, useState } from "react";
import {
	ArrowUpRight,
	CheckCircle2,
	ExternalLink,
	Hotel,
	LoaderCircle,
	MapPin,
	Star,
	X,
} from "lucide-react";
import { api } from "@/lib/api";
import { HotelOption } from "@/types/trip";
import { ImageCarousel } from "./ImageCarousel";

interface StaysAndDiningProps {
	destinationName: string;
	hotels: HotelOption[];
	selectedHotelId: string;
	isUpdatingStay: boolean;
	onSelectHotel: (
		hotelId: string,
		adjustEntireItinerary: boolean,
	) => Promise<void>;
}

function StayChangeDialog({
	hotel,
	isUpdating,
	onClose,
	onConfirm,
}: {
	hotel: HotelOption;
	isUpdating: boolean;
	onClose: () => void;
	onConfirm: (adjustItinerary: boolean) => void;
}) {
	const dialogRef = useRef<HTMLDialogElement>(null);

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
			aria-labelledby="stay-change-title"
			onCancel={(event) => {
				event.preventDefault();
				if (!isUpdating) onClose();
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget && !isUpdating) onClose();
			}}
			className="fixed inset-0 m-0 flex h-dvh max-h-none w-full max-w-none items-center justify-center border-0 bg-transparent p-4 text-slate-950 backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
		>
			<section className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
				<div className="flex items-start justify-between gap-4">
					<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
						<Hotel className="h-6 w-6" />
					</div>
					<button
						type="button"
						onClick={onClose}
						disabled={isUpdating}
						aria-label="Close stay selection"
						className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50"
					>
						<X className="h-5 w-5" />
					</button>
				</div>
				<h2
					id="stay-change-title"
					className="mt-5 text-xl font-black text-slate-950 sm:text-2xl"
				>
					Update your trip for this stay?
				</h2>
				<p className="mt-2 text-sm leading-relaxed text-slate-600">
					You selected <strong>{hotel.name}</strong>. Choose whether AI
					should adjust your itinerary around this hotel or simply replace
					the stay while keeping your current schedule.
				</p>
				<div className="mt-6 grid gap-3">
					<button
						type="button"
						onClick={() => onConfirm(true)}
						disabled={isUpdating}
						className="flex min-h-14 items-center justify-between gap-4 rounded-2xl bg-blue-700 px-4 py-3 text-left text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-70"
					>
						<span>
							<span className="block text-sm font-extrabold">
								Re-plan with AI
							</span>
							<span className="mt-0.5 block text-xs text-blue-100">
								Readjust travel times and stops for the new stay
							</span>
						</span>
						{isUpdating ? (
							<LoaderCircle className="h-5 w-5 shrink-0 animate-spin" />
						) : (
							<ArrowUpRight className="h-5 w-5 shrink-0" />
						)}
					</button>
					<button
						type="button"
						onClick={() => onConfirm(false)}
						disabled={isUpdating}
						className="min-h-12 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-extrabold text-slate-800 transition hover:bg-slate-50 disabled:opacity-70"
					>
						Only change the stay
					</button>
					<button
						type="button"
						onClick={onClose}
						disabled={isUpdating}
						className="min-h-10 rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-50 disabled:opacity-50"
					>
						Keep current selection
					</button>
				</div>
			</section>
		</dialog>
	);
}

function HotelCard({
	hotel,
	destinationName,
	isSelected,
	isUpdating,
	onSelect,
}: {
	hotel: HotelOption;
	destinationName: string;
	isSelected: boolean;
	isUpdating: boolean;
	onSelect: () => void;
}) {
	const photoContainerRef = useRef<HTMLDivElement>(null);
	const initialImages =
		hotel.imageUrls || (hotel.imageUrl ? [hotel.imageUrl] : []);
	const [isNearViewport, setIsNearViewport] = useState(false);
	const [images, setImages] = useState(initialImages);
	const [photoAttributions, setPhotoAttributions] = useState(
		hotel.photoAttributions || [],
	);
	const [isLoadingPhotos, setIsLoadingPhotos] = useState(
		initialImages.length === 0 && Boolean(hotel.photoEndpoint),
	);
	const [photoError, setPhotoError] = useState("");
	const [retryCount, setRetryCount] = useState(0);

	useEffect(() => {
		const container = photoContainerRef.current;
		if (!container) return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) {
					setIsNearViewport(true);
					observer.disconnect();
				}
			},
			{ rootMargin: "200px" },
		);
		observer.observe(container);
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!isNearViewport || !hotel.photoEndpoint || images.length > 0) return;
		let isActive = true;
		api
			.placePhotos(hotel.photoEndpoint)
			.then((photos) => {
				if (!isActive) return;
				setImages(photos.imageUrls);
				setPhotoAttributions(photos.photoAttributions);
			})
			.catch(() => {
				if (isActive) {
					setPhotoError("Photos could not be loaded. Please try again.");
				}
			})
			.finally(() => {
				if (isActive) setIsLoadingPhotos(false);
			});
		return () => {
			isActive = false;
		};
	}, [hotel.photoEndpoint, images.length, isNearViewport, retryCount]);

	const bookingSearch = encodeURIComponent(`${hotel.name}, ${destinationName}`);
	const bookingProviders = [
		{
			name: "Booking.com",
			url: `https://www.booking.com/searchresults.html?ss=${bookingSearch}`,
		},
		{
			name: "Agoda",
			url: `https://www.agoda.com/search?text=${bookingSearch}`,
		},
		{
			name: "MakeMyTrip",
			url: `https://www.makemytrip.com/hotels/hotel-listing/?searchText=${bookingSearch}`,
		},
	];

	return (
		<article
			className={`overflow-hidden rounded-3xl border bg-white shadow-sm transition ${
				isSelected
					? "border-blue-600 ring-2 ring-blue-100"
					: "border-slate-200 hover:border-slate-300 hover:shadow-md"
			}`}
		>
			<div ref={photoContainerRef} className="relative bg-slate-100">
				{isLoadingPhotos && images.length === 0 ? (
					<div className="flex aspect-[16/8] flex-col items-center justify-center gap-3 bg-white text-sm font-semibold text-slate-600">
						<LoaderCircle className="h-7 w-7 animate-spin text-blue-700" />
						<span>Loading hotel photos…</span>
					</div>
				) : (
					<ImageCarousel
						images={images}
						alt={`${hotel.name} photos`}
						sizes="(max-width: 1280px) 100vw, 50vw"
						aspectClassName="aspect-[16/8]"
					/>
				)}
				{photoError && (
					<div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl bg-white/95 px-3 py-2 text-xs text-rose-800 shadow">
						<span role="status">{photoError}</span>
						<button
							type="button"
							onClick={() => {
								setPhotoError("");
								setIsLoadingPhotos(true);
								setRetryCount((count) => count + 1);
							}}
							className="shrink-0 font-extrabold underline underline-offset-2"
						>
							Retry
						</button>
					</div>
				)}
				{hotel.isChildFriendly && (
					<span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-emerald-800 shadow-sm">
						Family friendly
					</span>
				)}
			</div>

			<div className="space-y-5 p-5 sm:p-6">
				<div className="flex flex-wrap items-start justify-between gap-4">
					<div className="min-w-0">
						<h3 className="text-xl font-black text-slate-950">
							{hotel.name}
						</h3>
						<div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
							<span className="inline-flex items-center gap-1 font-bold text-amber-700">
								<Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
								{hotel.rating || "New"}
								{hotel.reviewCount > 0 &&
									` · ${hotel.reviewCount.toLocaleString("en-IN")} reviews`}
							</span>
							<span className="inline-flex items-center gap-1">
								<MapPin className="h-3.5 w-3.5 text-blue-700" />
								{hotel.distanceFromCenterKm} km from center
							</span>
						</div>
					</div>
					<div className="rounded-2xl bg-blue-50 px-3 py-2 text-right">
						<p className="text-lg font-black text-blue-800">
							₹{hotel.pricePerNight.toLocaleString("en-IN")}
							<span className="text-xs font-semibold"> / night</span>
						</p>
						<p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">
							{hotel.priceSource === "curated-estimate"
								? "Planning estimate"
								: hotel.priceSource || "Indicative price"}
						</p>
					</div>
				</div>

				{hotel.exactAddress && (
					<p className="text-sm leading-relaxed text-slate-600">
						{hotel.exactAddress}
					</p>
				)}
				{hotel.amenities.length > 0 && (
					<div className="flex flex-wrap gap-2">
						{hotel.amenities.map((amenity) => (
							<span
								key={amenity}
								className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
							>
								{amenity}
							</span>
						))}
					</div>
				)}

				<div className="flex flex-wrap gap-2">
					{bookingProviders.map((provider) => (
						<a
							key={provider.name}
							href={provider.url}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800"
						>
							Search {provider.name}
							<ExternalLink className="h-3.5 w-3.5" />
						</a>
					))}
					{hotel.googleMapsUrl && (
						<a
							href={hotel.googleMapsUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
						>
							Maps
							<ExternalLink className="h-3.5 w-3.5" />
						</a>
					)}
				</div>

				{photoAttributions.length > 0 && (
					<p className="text-[11px] leading-relaxed text-slate-500">
						Photo credits:{" "}
						{photoAttributions.map((credit, index) => (
							<span key={`${credit.displayName}-${index}`}>
								{index > 0 ? ", " : ""}
								{credit.uri ? (
									<a
										href={credit.uri}
										target="_blank"
										rel="noopener noreferrer"
										className="font-semibold underline underline-offset-2"
									>
										{credit.displayName}
									</a>
								) : (
									credit.displayName
								)}
							</span>
						))}
					</p>
				)}

				<button
					type="button"
					onClick={onSelect}
					disabled={isSelected || isUpdating}
					className={`inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-extrabold transition disabled:cursor-default ${
						isSelected
							? "bg-emerald-600 text-white"
							: "bg-slate-950 text-white hover:bg-blue-700 disabled:opacity-60"
					}`}
				>
					{isSelected ? (
						<>
							<CheckCircle2 className="h-4 w-4" />
							Planned stay
						</>
					) : (
						"Choose this stay"
					)}
				</button>
			</div>
		</article>
	);
}

export function StaysAndDining({
	destinationName,
	hotels,
	selectedHotelId,
	isUpdatingStay,
	onSelectHotel,
}: StaysAndDiningProps) {
	const [pendingHotel, setPendingHotel] = useState<HotelOption | null>(null);

	return (
		<section className="space-y-7">
			<header>
				<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
					Hotels & resorts
				</p>
				<h2 className="mt-2 text-2xl font-black text-slate-950 sm:text-3xl">
					Find the right stay for your trip
				</h2>
				<p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
					Compare available stays and search booking providers. Prices shown
					are planning estimates; confirm live rates and availability with
					the booking provider.
				</p>
			</header>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h3 className="text-lg font-black text-slate-950">
						Stay options in {destinationName}
					</h3>
					<p className="mt-1 text-sm text-slate-600">
						Choose a property to update the stay planned for your trip.
					</p>
				</div>
				<span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
					{hotels.length} {hotels.length === 1 ? "option" : "options"}
				</span>
			</div>

			{hotels.length > 0 ? (
				<div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
					{hotels.map((hotel) => (
						<HotelCard
							key={hotel.id}
							hotel={hotel}
							destinationName={destinationName}
							isSelected={hotel.id === selectedHotelId}
							isUpdating={isUpdatingStay}
							onSelect={() => setPendingHotel(hotel)}
						/>
					))}
				</div>
			) : (
				<div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
					No hotel or resort options are available for this destination yet.
				</div>
			)}

			{pendingHotel && (
				<StayChangeDialog
					hotel={pendingHotel}
					isUpdating={isUpdatingStay}
					onClose={() => {
						if (!isUpdatingStay) setPendingHotel(null);
					}}
					onConfirm={(adjustItinerary) => {
						void onSelectHotel(
							pendingHotel.id,
							adjustItinerary,
						).then(() => setPendingHotel(null));
					}}
				/>
			)}
		</section>
	);
}
