import React from "react";
import { ChevronRight } from "lucide-react";
import {
	CostBreakdown,
	ExpenseEntry,
	HotelOption,
	RouteOption,
	TravelerProfile,
} from "@/types/trip";
import { ExpenseManager } from "./ExpenseManager";

interface BudgetSummaryProps {
	effectiveTravelers: number;
	idealDays: number;
	travelerProfile: TravelerProfile;
	selectedHotel?: HotelOption;
	selectedRoute?: RouteOption;
	costBreakdown: CostBreakdown;
	expenses: ExpenseEntry[];
	onAddExpense: (expense: ExpenseEntry) => void;
	onRemoveExpense: (expenseId: string) => void;
}

const BOOKING_PARTNERS = [
	{ name: "Booking.com — Hotels & Resorts", url: "https://booking.com" },
	{ name: "Agoda — Best Resort Deals", url: "https://agoda.com" },
	{ name: "Skyscanner — Lowest Flight Fares", url: "https://skyscanner.co.in" },
	{ name: "MakeMyTrip — Flights, Stays & Cabs", url: "https://makemytrip.com" },
	{ name: "IRCTC — Official Train Bookings", url: "https://irctc.co.in" },
];

export function BudgetSummary({
	effectiveTravelers,
	idealDays,
	travelerProfile,
	selectedHotel,
	selectedRoute,
	costBreakdown,
	expenses,
	onAddExpense,
	onRemoveExpense,
}: BudgetSummaryProps) {
	return (
		<section className="space-y-6">
			<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
			<div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
				<div className="flex items-center justify-between">
					<div>
						<h2 className="text-lg font-extrabold text-slate-900">
							Final Trip Expenditure Estimate
						</h2>
						<p className="text-xs text-slate-500">
							Calculated for {effectiveTravelers} traveler(s) • {idealDays} Days
							/ {costBreakdown.nights} Nights
						</p>
					</div>
					<span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-100 text-indigo-700">
						{travelerProfile.replace("_", " ").toUpperCase()}
					</span>
				</div>

				<div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
					<span className="font-extrabold">Planning estimate:</span>{" "}
					Costs based on curated hotel and meal figures may change. Accommodation:{" "}
					{selectedHotel?.priceSource === "curated-estimate"
						? "curated estimate"
						: selectedHotel?.priceSource || "available estimate"}
					.
				</div>

				<div className="space-y-3">
					<div className="flex items-center justify-between p-3.5 rounded-2xl bg-indigo-50/60 border border-indigo-100">
						<div>
							<p className="text-sm font-bold text-slate-900">
								Accommodation ({selectedHotel?.name})
							</p>
							<p className="text-xs text-slate-500">
								{costBreakdown.roomsNeeded} room(s) × {costBreakdown.nights}{" "}
								night(s)
							</p>
						</div>
						<span className="text-base font-extrabold text-indigo-700">
							₹{costBreakdown.stayCost.toLocaleString("en-IN")}
						</span>
					</div>

					<div className="flex items-center justify-between p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100">
						<div>
							<p className="text-sm font-bold text-slate-900">
								Transit, Fuel & Tolls ({selectedRoute?.mode.replace("_", " ")})
							</p>
							<p className="text-xs text-slate-500">
								{selectedRoute?.routeName}
							</p>
						</div>
						<span className="text-base font-extrabold text-sky-700">
							₹{costBreakdown.transitBase.toLocaleString("en-IN")}
						</span>
					</div>

					<div className="flex items-center justify-between p-3.5 rounded-2xl bg-orange-50/60 border border-orange-100">
						<div>
							<p className="text-sm font-bold text-slate-900">
								Contextual Meals & Cafes
							</p>
							<p className="text-xs text-slate-500">
								Breakfast, Lunch, Snacks & Dinner stops
							</p>
						</div>
						<span className="text-base font-extrabold text-orange-700">
							₹{costBreakdown.foodCost.toLocaleString("en-IN")}
						</span>
					</div>

					<div className="flex items-center justify-between p-3.5 rounded-2xl bg-teal-50/60 border border-teal-100">
						<div>
							<p className="text-sm font-bold text-slate-900">
								Sightseeing & Activities
							</p>
							<p className="text-xs text-slate-500">
								Entry tickets & local experiences
							</p>
						</div>
						<span className="text-base font-extrabold text-teal-700">
							₹{costBreakdown.activityCost.toLocaleString("en-IN")}
						</span>
					</div>
				</div>

				<div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
					<div>
						<p className="text-xs font-semibold text-slate-500">
							Grand Total Estimate
						</p>
						<p className="text-3xl font-black text-slate-900">
							₹{costBreakdown.grandTotal.toLocaleString("en-IN")}
						</p>
					</div>
					<div className="bg-gradient-to-r from-pink-500 to-orange-500 text-white px-5 py-3 rounded-2xl text-right shadow-sm">
						<p className="text-[11px] font-semibold uppercase tracking-wider text-white/90">
							Group Split Per Person
						</p>
						<p className="text-xl font-extrabold">
							₹{costBreakdown.perPerson.toLocaleString("en-IN")} / person
						</p>
					</div>
				</div>
			</div>

			<div className="lg:col-span-5 bg-slate-950 text-white rounded-3xl p-6 shadow-md flex flex-col justify-between space-y-5">
				<div className="space-y-2">
					<span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
						Best Price Booking Hub
					</span>
					<h3 className="text-xl font-extrabold pt-1">
						Ready to lock in your trip?
					</h3>
					<p className="text-xs text-white/85">
						Compare live deals across top flight, resort, and train booking
						partners before saving your itinerary for offline PWA access.
					</p>
				</div>

				<div className="space-y-2.5">
					{BOOKING_PARTNERS.map((site) => (
						<a
							key={site.name}
							href={site.url}
							target="_blank"
							rel="noopener noreferrer"
							className="flex items-center justify-between bg-white/15 hover:bg-white/25 backdrop-blur-xs px-4 py-3 rounded-2xl text-sm font-bold transition-all"
						>
							<span>{site.name}</span>
							<ChevronRight className="w-4 h-4" />
						</a>
					))}
				</div>

				<div className="bg-black/20 rounded-2xl p-3.5 text-xs text-white/90">
					💡 <strong>PWA Offline Tip:</strong> Install this app to your home
					screen to access your finalized schedule, toll estimates, and
					emergency restaurant spots without mobile data.
				</div>
			</div>
			</div>
			<ExpenseManager
				effectiveTravelers={effectiveTravelers}
				travelerProfile={travelerProfile}
				expenses={expenses}
				onAddExpense={onAddExpense}
				onRemoveExpense={onRemoveExpense}
			/>
		</section>
	);
}
