"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api, type PublicTrip } from "@/lib/api";

export function SharedTripClient() {
	const params = useParams<{ token: string }>();
	const [trip, setTrip] = useState<PublicTrip | null>(null);
	const [error, setError] = useState("");

	useEffect(() => {
		void api.sharing
			.public(params.token)
			.then(setTrip)
			.catch((reason: unknown) => {
				setError(
					reason instanceof Error
						? reason.message
						: "This shared trip is unavailable.",
				);
			});
	}, [params.token]);

	if (error) {
		return (
			<main className="min-h-screen bg-slate-50 grid place-items-center p-6">
				<div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center">
					<h1 className="text-xl font-black text-slate-950">
						Shared trip unavailable
					</h1>
					<p className="mt-2 text-sm text-rose-700">{error}</p>
				</div>
			</main>
		);
	}

	if (!trip) {
		return (
			<main className="min-h-screen bg-slate-50 grid place-items-center">
				<p className="text-sm font-bold text-slate-500">
					Loading shared trip…
				</p>
			</main>
		);
	}

	return (
		<main className="min-h-screen bg-slate-50 px-5 py-10">
			<div className="max-w-4xl mx-auto">
				<section className="rounded-3xl bg-slate-950 text-white p-7 sm:p-9">
					<p className="text-xs font-bold uppercase tracking-wider text-teal-300">
						Shared trip
					</p>
					<h1 className="mt-3 text-3xl sm:text-5xl font-black">
						{trip.title}
					</h1>
					<p className="mt-2 text-slate-300">
						{trip.destination_name} · {trip.group_size} traveler(s)
					</p>
					<div className="mt-6 flex flex-wrap gap-3 text-sm">
						<span className="rounded-xl bg-white/10 px-4 py-2">
							Budget: ₹{trip.total_budget_inr.toLocaleString("en-IN")}
						</span>
						<span className="rounded-xl bg-white/10 px-4 py-2">
							Spent: ₹
							{trip.total_expenditure_inr.toLocaleString("en-IN")}
						</span>
					</div>
				</section>

				<section className="mt-6 space-y-3">
					{trip.itinerary.map((item) => (
						<article
							key={`${item.day_number}-${item.sequence_order}`}
							className="rounded-2xl border border-slate-200 bg-white p-5"
						>
							<p className="text-xs font-bold uppercase tracking-wider text-blue-700">
								Day {item.day_number} · Stop {item.sequence_order}
							</p>
							<h2 className="mt-2 text-lg font-extrabold text-slate-950">
								{item.place_name}
							</h2>
							<p className="mt-1 text-sm text-slate-600">
								{item.item_type} · ₹
								{item.estimated_cost.toLocaleString("en-IN")}
							</p>
							{item.notes && (
								<p className="mt-2 text-sm text-slate-500">
									{item.notes}
								</p>
							)}
						</article>
					))}
				</section>
			</div>
		</main>
	);
}
