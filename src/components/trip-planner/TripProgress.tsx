"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
	CheckCircle2,
	Clock3,
	LocateFixed,
	MapPin,
	Navigation,
	Timer,
} from "lucide-react";
import { Coordinates, ItineraryItem } from "@/types/trip";
import { api } from "@/lib/api";
import { getDistanceKm } from "@/utils/geo";

interface TripProgressProps {
	destinationName: string;
	items: ItineraryItem[];
	tripStarted: boolean;
	tripId?: string | null;
	onStartTrip: () => void;
}

function parseScheduledTime(time: string) {
	const [hours, minutes] = time.split(":").map(Number);
	const date = new Date();
	date.setHours(hours, minutes, 0, 0);
	return date;
}

export function TripProgress({
	destinationName,
	items,
	tripStarted,
	tripId,
	onStartTrip,
}: TripProgressProps) {
	const [currentLocation, setCurrentLocation] = useState<Coordinates | null>(
		null,
	);
	const [locationError, setLocationError] = useState("");
	const [isTracking, setIsTracking] = useState(false);
	const [serverProgress, setServerProgress] = useState<Awaited<
		ReturnType<typeof api.progress.get>
	> | null>(null);
	const [now, setNow] = useState<Date | null>(null);
	const watchId = useRef<number | null>(null);

	useEffect(() => {
		const initialUpdate = window.setTimeout(() => setNow(new Date()), 0);
		const timer = window.setInterval(() => setNow(new Date()), 60_000);
		return () => {
			window.clearTimeout(initialUpdate);
			window.clearInterval(timer);
		};
	}, []);

	useEffect(() => {
		if (!tripId) return;
		void api.progress.get(tripId).then(setServerProgress).catch(() => {
			setServerProgress(null);
		});
	}, [tripId]);

	useEffect(() => {
		return () => {
			if (watchId.current !== null && navigator.geolocation) {
				navigator.geolocation.clearWatch(watchId.current);
			}
		};
	}, []);

	const nextStop = useMemo(() => {
		if (!now) return items[0];
		const upcoming = items.find(
			(item) => parseScheduledTime(item.startTime).getTime() > now.getTime(),
		);
		return upcoming || items[items.length - 1];
	}, [items, now]);

	const progress = useMemo(() => {
		if (serverProgress) {
			const status = serverProgress.on_time_status
				.replaceAll("_", " ")
				.replace(/\b\w/g, (character) => character.toUpperCase());
			return {
				status,
				detail:
					serverProgress.next_stop_name
						? `Next stop: ${serverProgress.next_stop_name}`
						: "No upcoming itinerary stop.",
				marginMinutes: serverProgress.margin_minutes,
			};
		}
		if (!nextStop || !now) {
			return {
				status: "Preparing your live progress",
				detail: "Your next scheduled stop will appear here.",
				marginMinutes: null,
			};
		}

		if (!currentLocation) {
			return {
				status: "Location needed",
				detail: "Enable live location to calculate whether you are on time.",
				marginMinutes: null,
			};
		}

		const scheduledAt = parseScheduledTime(nextStop.startTime);
		const minutesUntil = Math.round(
			(scheduledAt.getTime() - now.getTime()) / 60_000,
		);
		const distanceKm = getDistanceKm(
			currentLocation,
			nextStop.place.coordinates,
		);
		const travelMinutes = Math.ceil(distanceKm / 0.65);
		const availableMinutes = minutesUntil - travelMinutes;

		if (availableMinutes < 0) {
			return {
				status: "Running late",
				detail: `Leave now to reach ${nextStop.place.name}.`,
				marginMinutes: availableMinutes,
			};
		}

		if (availableMinutes < 10) {
			return {
				status: "Leave soon",
				detail: `You have a tight window for ${nextStop.place.name}.`,
				marginMinutes: availableMinutes,
			};
		}

		return {
			status: "On schedule",
			detail: `Your next stop is ${nextStop.place.name} at ${nextStop.startTime}.`,
			marginMinutes: availableMinutes,
		};
	}, [currentLocation, nextStop, now, serverProgress]);

	const startTracking = () => {
		setLocationError("");
		if (!navigator.geolocation) {
			setLocationError("Location tracking is not supported by this browser.");
			return;
		}

		setIsTracking(true);
		watchId.current = navigator.geolocation.watchPosition(
			(position) => {
				const coordinates = {
					lat: position.coords.latitude,
					lng: position.coords.longitude,
				};
				setCurrentLocation(coordinates);
				if (tripId) {
					void api.progress
						.location(tripId, {
							latitude: coordinates.lat,
							longitude: coordinates.lng,
							accuracy_meters: position.coords.accuracy,
							captured_at: new Date(
								position.timestamp,
							).toISOString(),
						})
						.catch(() => {
							setLocationError(
								"Location was read but could not be saved.",
							);
						});
				}
			},
			(error) => {
				setIsTracking(false);
				setLocationError(
					error.code === error.PERMISSION_DENIED
						? "Location permission was denied. Enable it in your browser settings to track your trip."
						: "We could not read your location. Check your device location settings.",
				);
			},
			{ enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
		);
	};

	const distanceKm = useMemo(() => {
		if (!currentLocation || !nextStop) return null;
		return getDistanceKm(currentLocation, nextStop.place.coordinates);
	}, [currentLocation, nextStop]);

	return (
		<section className="space-y-5">
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
						During your trip
					</p>
					<h2 className="mt-2 text-2xl font-black text-slate-950">
						Trip progress
					</h2>
					<p className="mt-1 text-sm text-slate-600">
						Track where you are and see whether you are on time for the next
						stop in {destinationName}.
					</p>
				</div>
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={onStartTrip}
						className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold ${
							tripStarted
								? "bg-teal-50 text-teal-800 border border-teal-200"
								: "bg-slate-900 text-white hover:bg-slate-800"
						}`}
					>
						<CheckCircle2 className="w-4 h-4" />
						{tripStarted ? "Trip active" : "Start trip"}
					</button>
					<button
						type="button"
						onClick={startTracking}
						className={`inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
							isTracking
								? "bg-teal-600 text-white"
								: "bg-blue-600 text-white hover:bg-blue-700"
						}`}
					>
						<LocateFixed className="w-4 h-4" />
						{isTracking ? "Live location active" : "Enable live location"}
					</button>
				</div>
			</div>

			{locationError && (
				<div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
					{locationError}
				</div>
			)}

			<div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
				<div className="lg:col-span-7 bg-slate-950 text-white rounded-2xl p-6">
					<div className="flex items-center justify-between gap-3">
						<div>
							<p className="text-xs font-bold uppercase tracking-wider text-slate-400">
								Current trip status
							</p>
							<h3 className="mt-2 text-2xl font-black">{progress.status}</h3>
						</div>
						{progress.status === "On schedule" ? (
							<CheckCircle2 className="w-9 h-9 text-teal-300" />
						) : (
							<Timer className="w-9 h-9 text-amber-300" />
						)}
					</div>
					<p className="mt-3 text-sm text-slate-300">{progress.detail}</p>

					<div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
						<div className="rounded-xl bg-white/10 p-4">
							<p className="text-[10px] uppercase tracking-wider text-slate-400">
								Next stop
							</p>
							<p className="mt-1 font-bold">{nextStop?.place.name}</p>
						</div>
						<div className="rounded-xl bg-white/10 p-4">
							<p className="text-[10px] uppercase tracking-wider text-slate-400">
								Scheduled
							</p>
							<p className="mt-1 font-bold">{nextStop?.startTime}</p>
						</div>
						<div className="rounded-xl bg-white/10 p-4">
							<p className="text-[10px] uppercase tracking-wider text-slate-400">
								Distance
							</p>
							<p className="mt-1 font-bold">
								{distanceKm === null
									? "Waiting for location"
									: `${distanceKm.toFixed(1)} km`}
							</p>
						</div>
					</div>
				</div>

				<div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
					<div className="flex items-center gap-2">
						<MapPin className="w-5 h-5 text-blue-700" />
						<h3 className="font-extrabold text-slate-950">Your live location</h3>
					</div>
					{currentLocation ? (
						<div className="mt-5 space-y-3">
							<div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
								<p className="text-xs text-slate-500">Latitude</p>
								<p className="mt-1 font-bold text-slate-950">
									{currentLocation.lat.toFixed(5)}
								</p>
							</div>
							<div className="rounded-xl bg-slate-50 border border-slate-200 p-4">
								<p className="text-xs text-slate-500">Longitude</p>
								<p className="mt-1 font-bold text-slate-950">
									{currentLocation.lng.toFixed(5)}
								</p>
							</div>
						</div>
					) : (
						<div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
							Enable live location to see your position and route timing.
						</div>
					)}
					<div className="mt-5 flex items-start gap-2 text-xs text-slate-500">
						<Navigation className="w-4 h-4 shrink-0 text-teal-600" />
						Location is only used in your browser for this mock experience.
					</div>
				</div>
			</div>

			<div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
				<Clock3 className="w-5 h-5 text-blue-700 shrink-0" />
				<p className="text-sm text-blue-950">
					Timing uses your current location, the next scheduled stop, and a
					conservative travel estimate. It will become route-aware with the
					Python/PostgreSQL backend.
				</p>
			</div>
		</section>
	);
}
