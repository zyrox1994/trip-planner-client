"use client";

import { useEffect, useMemo, useState } from "react";
import {
	CheckCircle2,
	Clock3,
	LocateFixed,
	MapPin,
	Navigation,
	Timer,
} from "lucide-react";
import { Coordinates, ItineraryItem } from "@/types/trip";
import {
	getDistanceKm,
	getStopVisitKey,
	isTrackableStop,
	MAX_STOP_LOCATION_ACCURACY_METERS,
	STOP_ARRIVAL_RADIUS_KM,
} from "@/utils/geo";

interface TripProgressProps {
	destinationName: string;
	items: ItineraryItem[];
	tripStarted: boolean;
	currentLocation: Coordinates | null;
	locationAccuracyMeters: number | null;
	isLocationTracking: boolean;
	locationError: string;
	visitedStopIds: string[];
	visitedStopCount: number;
	trackableStopCount: number;
	completionPercent: number;
	onStartTrip: () => void;
	onStopTracking: () => void;
}

function parseScheduledTime(time: string) {
	const [hours, minutes] = time.split(":").map(Number);
	const date = new Date();
	date.setHours(hours, minutes, 0, 0);
	return date;
}

function formatTime(time: string) {
	const [hours, minutes] = time.split(":").map(Number);
	if (!Number.isInteger(hours) || hours < 0 || hours > 23) return time;
	return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${
		hours < 12 ? "AM" : "PM"
	}`;
}

export function TripProgress({
	destinationName,
	items,
	tripStarted,
	currentLocation,
	locationAccuracyMeters,
	isLocationTracking,
	locationError,
	visitedStopIds,
	visitedStopCount,
	trackableStopCount,
	completionPercent,
	onStartTrip,
	onStopTracking,
}: TripProgressProps) {
	const [now, setNow] = useState<Date | null>(null);

	useEffect(() => {
		const initialUpdate = window.setTimeout(() => setNow(new Date()), 0);
		const timer = window.setInterval(() => setNow(new Date()), 60_000);
		return () => {
			window.clearTimeout(initialUpdate);
			window.clearInterval(timer);
		};
	}, []);

	const trackableStops = useMemo(
		() => items.filter(isTrackableStop),
		[items],
	);
	const visitedIds = useMemo(() => new Set(visitedStopIds), [visitedStopIds]);
	const nextStop = trackableStops.find(
		(item) => !visitedIds.has(getStopVisitKey(item)),
	);
	const distanceKm = useMemo(() => {
		if (!currentLocation || !nextStop) return null;
		return getDistanceKm(currentLocation, nextStop.place.coordinates);
	}, [currentLocation, nextStop]);

	const status = useMemo(() => {
		if (!tripStarted) {
			return {
				title: "Ready when you are",
				detail: "Start the trip to enable location-based stop tracking.",
				isComplete: false,
			};
		}
		if (trackableStopCount === 0) {
			return {
				title: "No stops to track",
				detail: "Add itinerary places with map locations to track visits.",
				isComplete: false,
			};
		}
		if (visitedStopCount >= trackableStopCount) {
			return {
				title: "Trip complete",
				detail: "You have visited every place in this itinerary.",
				isComplete: true,
			};
		}
		if (!isLocationTracking) {
			return {
				title: "Trip paused",
				detail: "Resume location tracking when you are ready to continue.",
				isComplete: false,
			};
		}
		if (!currentLocation) {
			return {
				title: "Waiting for location",
				detail: "Allow location access to detect when you reach a stop.",
				isComplete: false,
			};
		}
		if (
			locationAccuracyMeters !== null &&
			locationAccuracyMeters > MAX_STOP_LOCATION_ACCURACY_METERS
		) {
			return {
				title: "Improving GPS accuracy",
				detail: "Move to an open area; visits are confirmed when GPS is precise.",
				isComplete: false,
			};
		}
		if (distanceKm !== null && distanceKm <= STOP_ARRIVAL_RADIUS_KM) {
			return {
				title: "You are at your next stop",
				detail: `${nextStop?.place.name} is within arrival range.`,
				isComplete: false,
			};
		}
		if (!nextStop || !now || distanceKm === null) {
			return {
				title: "Trip in progress",
				detail: "Location is active; your next stop is being checked.",
				isComplete: false,
			};
		}

		const minutesUntil = Math.round(
			(parseScheduledTime(nextStop.startTime).getTime() - now.getTime()) /
				60_000,
		);
		const travelMinutes = Math.ceil(distanceKm / 0.65);
		const availableMinutes = minutesUntil - travelMinutes;
		if (availableMinutes < 0) {
			return {
				title: "Running late",
				detail: `Leave now to reach ${nextStop.place.name}.`,
				isComplete: false,
			};
		}
		if (availableMinutes < 10) {
			return {
				title: "Leave soon",
				detail: `You have a tight window for ${nextStop.place.name}.`,
				isComplete: false,
			};
		}
		return {
			title: "On schedule",
			detail: `Your next stop is ${nextStop.place.name} at ${formatTime(nextStop.startTime)}.`,
			isComplete: false,
		};
	}, [
		currentLocation,
		distanceKm,
		isLocationTracking,
		locationAccuracyMeters,
		nextStop,
		now,
		trackableStopCount,
		tripStarted,
		visitedStopCount,
	]);

	return (
		<section className="space-y-5">
			<div className="flex flex-wrap items-end justify-between gap-4">
				<div>
					<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
						During your trip
					</p>
					<h2 className="mt-2 text-2xl font-black text-slate-950">
						Trip progress
					</h2>
					<p className="mt-1 text-sm text-slate-600">
						Your progress updates when your location reaches itinerary places in{" "}
						{destinationName}.
					</p>
				</div>
				{isLocationTracking ? (
					<button
						type="button"
						onClick={onStopTracking}
						className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-50"
					>
						<LocateFixed className="h-4 w-4" />
						Stop location tracking
					</button>
				) : (
					<button
						type="button"
						onClick={onStartTrip}
						disabled={trackableStopCount === 0}
						className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
					>
						<Navigation className="h-4 w-4" />
						{tripStarted ? "Resume trip tracking" : "Start trip"}
					</button>
				)}
			</div>

			{locationError && (
				<div
					role="alert"
					className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
				>
					{locationError}
				</div>
			)}

			<div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
				<div className="rounded-2xl bg-slate-950 p-6 text-white lg:col-span-7">
					<div className="flex items-center justify-between gap-3">
						<div>
							<p className="text-xs font-bold uppercase tracking-wider text-slate-400">
								Current trip status
							</p>
							<h3 className="mt-2 text-2xl font-black">{status.title}</h3>
						</div>
						{status.isComplete ? (
							<CheckCircle2 className="h-9 w-9 text-teal-300" />
						) : (
							<Timer className="h-9 w-9 text-amber-300" />
						)}
					</div>
					<p className="mt-3 text-sm text-slate-300">{status.detail}</p>

					<div className="mt-6 rounded-xl bg-white/10 p-4">
						<div className="flex items-center justify-between gap-3">
							<div>
								<p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
									Places visited
								</p>
								<p className="mt-1 font-bold">
									{visitedStopCount} of {trackableStopCount}
								</p>
							</div>
							<p className="text-xl font-black text-teal-200">
								{completionPercent}%
							</p>
						</div>
						<div
							role="progressbar"
							aria-label="Places visited"
							aria-valuemin={0}
							aria-valuemax={100}
							aria-valuenow={completionPercent}
							className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"
						>
							<div
								className="h-full rounded-full bg-teal-400 transition-all"
								style={{ width: `${completionPercent}%` }}
							/>
						</div>
					</div>

					<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
						<div className="rounded-xl bg-white/10 p-4">
							<p className="text-[10px] uppercase tracking-wider text-slate-400">
								Next stop
							</p>
							<p className="mt-1 font-bold">
								{nextStop?.place.name || "All stops visited"}
							</p>
						</div>
						<div className="rounded-xl bg-white/10 p-4">
							<p className="text-[10px] uppercase tracking-wider text-slate-400">
								Scheduled
							</p>
							<p className="mt-1 font-bold">
								{nextStop ? formatTime(nextStop.startTime) : "—"}
							</p>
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

				<div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
					<div className="flex items-center gap-2">
						<MapPin className="h-5 w-5 text-blue-700" />
						<h3 className="font-extrabold text-slate-950">
							Location tracking
						</h3>
					</div>
					<div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
						<div className="flex items-center justify-between gap-3">
							<p className="text-sm font-bold text-slate-800">
								{isLocationTracking
									? "Live location active"
									: "Location is paused"}
							</p>
							<span
								className={`h-2.5 w-2.5 rounded-full ${
									isLocationTracking ? "bg-emerald-500" : "bg-slate-300"
								}`}
							/>
						</div>
						<p className="mt-2 text-sm leading-relaxed text-slate-600">
							{currentLocation && locationAccuracyMeters !== null
								? `GPS accuracy ±${Math.round(locationAccuracyMeters)} m`
								: "Start your trip to detect arrivals at itinerary places."}
						</p>
					</div>
					<div className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
						<Navigation className="h-4 w-4 shrink-0 text-teal-600" />
						Location confirms arrivals within 150 m. A location sample is saved
						to your trip every minute while tracking; stop at any time.
					</div>
					{trackableStopCount > 0 && (
						<p className="mt-4 text-xs font-medium text-slate-500">
							{trackableStops.length - visitedStopCount}{" "}
							{trackableStops.length - visitedStopCount === 1
								? "place remains"
								: "places remain"}{" "}
							in your itinerary.
						</p>
					)}
				</div>
			</div>

			<div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4">
				<Clock3 className="h-5 w-5 shrink-0 text-blue-700" />
				<p className="text-sm text-blue-950">
					Stops are marked visited when your GPS is accurate and you are within
					150 m of their itinerary location. Transit segments are not counted
					as visited places.
				</p>
			</div>
		</section>
	);
}
