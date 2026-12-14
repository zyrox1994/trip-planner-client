"use client";

import { Compass, IndianRupee, User } from "lucide-react";
import { CostBreakdown } from "@/types/trip";

interface TripHeaderProps {
	destinationName: string;
	effectiveTravelers: number;
	costBreakdown: CostBreakdown;
	tripStarted: boolean;
	completionPercent: number;
	userName?: string;
	onOpenHistory: () => void;
}

export function TripHeader({
	destinationName,
	effectiveTravelers,
	costBreakdown,
	tripStarted,
	completionPercent,
	userName,
	onOpenHistory,
}: TripHeaderProps) {
	const isWithinBudget = costBreakdown.remaining >= 0;

	return (
		<header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
			<div className="max-w-7xl mx-auto px-5 sm:px-8 py-3 flex items-center justify-between gap-4">
				<div className="flex items-center gap-3 min-w-0">
					<div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
						<Compass className="w-5 h-5" />
					</div>
					<div className="min-w-0">
						<p className="font-extrabold text-slate-950">WanderSpark</p>
						<p className="text-xs text-slate-500 truncate">
							Planning {destinationName}
						</p>
					</div>
				</div>

				<div className="flex items-center gap-2">
					<div className="hidden sm:block text-right">
						<p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
							Estimate · {effectiveTravelers} travelers
						</p>
						<p className="text-sm font-extrabold text-slate-950 flex items-center justify-end">
							<IndianRupee className="w-3.5 h-3.5" />
							{costBreakdown.grandTotal.toLocaleString("en-IN")}
						</p>
					</div>
					<span
						className={`hidden md:inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${
							isWithinBudget
								? "bg-teal-50 text-teal-800 border border-teal-200"
								: "bg-rose-50 text-rose-700 border border-rose-200"
						}`}
					>
						{isWithinBudget
							? `₹${costBreakdown.remaining.toLocaleString("en-IN")} left`
							: `₹${Math.abs(costBreakdown.remaining).toLocaleString("en-IN")} over`}
					</span>
					<button
						type="button"
						onClick={onOpenHistory}
						className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
					>
						<User className="w-3.5 h-3.5" />
						<span className="hidden sm:inline">
							{userName ? "My trips" : "Account"}
						</span>
					</button>
				</div>
			</div>
			{tripStarted && (
				<div className="border-t border-slate-100 bg-slate-50">
					<div className="max-w-7xl mx-auto px-5 sm:px-8 py-2 flex items-center gap-3">
						<span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 shrink-0">
							Trip progress
						</span>
						<div
							role="progressbar"
							aria-label="Trip completion"
							aria-valuemin={0}
							aria-valuemax={100}
							aria-valuenow={completionPercent}
							className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200"
						>
							<div
								className="h-full rounded-full bg-teal-500 transition-all"
								style={{ width: `${completionPercent}%` }}
							/>
						</div>
						<span className="text-xs font-extrabold text-teal-800">
							{completionPercent}% complete
						</span>
					</div>
				</div>
			)}
		</header>
	);
}
