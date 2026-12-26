"use client";

import { useState } from "react";
import {
	ArrowLeft,
	CalendarDays,
	CheckCircle2,
	Compass,
	Copy,
	MapPin,
	Share2,
	Wallet,
} from "lucide-react";
import { AuthUser, HistoricalTrip } from "@/types/trip";
import { api } from "@/lib/api";

interface TripHistoryProps {
	user: AuthUser;
	trips: HistoricalTrip[];
	onBack: () => void;
	onSaveCurrentTrip: () => void;
	onLogout: () => void;
}

export function TripHistory({
	user,
	trips,
	onBack,
	onSaveCurrentTrip,
	onLogout,
}: TripHistoryProps) {
	const [shareStatus, setShareStatus] = useState("");

	const shareTrip = async (trip: HistoricalTrip) => {
		const text = `${trip.destination} — ${trip.status} trip for ${trip.travelers} traveler(s). Total expenditure: ₹${trip.expenditure.toLocaleString("en-IN")}.`;
		setShareStatus("");

		try {
			const share = await api.sharing.create(trip.id);
			const url = `${window.location.origin}/shared/${share.token}`;
			if (navigator.share) {
				await navigator.share({
					title: `My ${trip.destination} trip`,
					text: `${text}\n${url}`,
				});
				setShareStatus("Trip shared.");
				return;
			}

			await navigator.clipboard.writeText(`${text}\n${url}`);
			setShareStatus("Trip summary copied to your clipboard.");
		} catch {
			setShareStatus("Sharing was cancelled or unavailable.");
		}
	};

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
						Back to planner
					</button>
					<div className="flex items-center gap-3">
						<div className="hidden sm:block text-right">
							<p className="text-xs font-bold text-slate-950">{user.name}</p>
							<p className="text-[10px] text-slate-500">{user.email}</p>
						</div>
						<button
							type="button"
							onClick={onLogout}
							className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
						>
							Log out
						</button>
					</div>
				</div>
			</header>

			<main className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-14">
				<div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
					<div>
						<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
							My travel account
						</p>
						<h1 className="mt-3 text-3xl sm:text-4xl font-black text-slate-950">
							Your trip history
						</h1>
						<p className="mt-2 text-sm text-slate-600">
							Review past trips, expenditure, and share a trip summary.
						</p>
					</div>
					<button
						type="button"
						onClick={onSaveCurrentTrip}
						className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"
					>
						<Compass className="w-4 h-4" />
						Save current trip
					</button>
				</div>

				{shareStatus && (
					<div className="mt-5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
						{shareStatus}
					</div>
				)}

				<div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-5">
					<section className="lg:col-span-8 space-y-4">
						{trips.length === 0 ? (
							<div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
								<p className="font-bold text-slate-950">No saved trips yet</p>
								<p className="mt-1 text-sm text-slate-500">
									Save the trip you are planning to add it here.
								</p>
							</div>
						) : (
							trips.map((trip) => (
								<article
									key={trip.id}
									className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6"
								>
									<div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
										<div>
											<div className="flex flex-wrap items-center gap-2">
												<h2 className="text-lg font-extrabold text-slate-950">
													{trip.destination}
												</h2>
												<span
													className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
														trip.status === "completed"
															? "bg-teal-50 text-teal-800 border border-teal-200"
															: "bg-blue-50 text-blue-800 border border-blue-200"
													}`}
												>
													{trip.status === "completed" && (
														<CheckCircle2 className="w-3 h-3" />
													)}
													{trip.status}
												</span>
											</div>
											<div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-500">
												<span className="inline-flex items-center gap-1.5">
													<CalendarDays className="w-3.5 h-3.5" />
													{trip.date}
												</span>
												<span className="inline-flex items-center gap-1.5">
													<MapPin className="w-3.5 h-3.5" />
													{trip.travelers} traveler(s)
												</span>
												<span className="inline-flex items-center gap-1.5">
													<Wallet className="w-3.5 h-3.5" />
													₹{trip.expenditure.toLocaleString("en-IN")} spent
												</span>
											</div>
										</div>
										<button
											type="button"
											onClick={() => shareTrip(trip)}
											className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
										>
											<Share2 className="w-3.5 h-3.5" />
											Share
										</button>
									</div>
								</article>
							))
						)}
					</section>

					<aside className="lg:col-span-4">
						<div className="bg-slate-950 text-white rounded-2xl p-5">
							<h2 className="font-extrabold">Travel spending overview</h2>
							<p className="mt-1 text-xs text-slate-400">
								Across all saved trips
							</p>
							<p className="mt-5 text-3xl font-black">
								₹
								{trips
									.reduce((total, trip) => total + trip.expenditure, 0)
									.toLocaleString("en-IN")}
							</p>
							<div className="mt-5 flex items-start gap-2 text-xs text-slate-300">
								<Copy className="w-4 h-4 shrink-0 text-teal-300" />
								Share a concise trip summary using your device&apos;s share menu
								or clipboard.
							</div>
						</div>
					</aside>
				</div>
			</main>
		</div>
	);
}
