import React from "react";
import {
	Plane,
	Train,
	Car,
	Mountain,
	ExternalLink,
	Navigation,
} from "lucide-react";
import { RouteOption } from "@/types/trip";
import { ImageCarousel } from "./ImageCarousel";

interface RouteComparisonProps {
	destinationName: string;
	routes: RouteOption[];
	selectedRouteId: string;
	onSelectRoute: (routeId: string) => void;
}

export function RouteComparison({
	destinationName,
	routes,
	selectedRouteId,
	onSelectRoute,
}: RouteComparisonProps) {
	return (
		<section className="space-y-4">
			<div>
				<h2 className="text-lg font-extrabold text-slate-900">
					Road Trip & Transit Route Options to {destinationName}
				</h2>
				<p className="text-xs text-slate-500">
					Compare scenic views, road conditions, toll expenses, and direct
					turn-by-turn navigation links.
				</p>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
				{routes.length === 0 && (
					<div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 text-center">
						<p className="font-extrabold text-slate-900">No routes available yet</p>
						<p className="mt-1 text-sm text-slate-600">
							Route options will appear after the destination catalog is refreshed.
						</p>
					</div>
				)}
				{routes.map((route) => {
					const isSelected = route.id === selectedRouteId;
					const hours = Math.floor(route.durationMinutes / 60);
					const mins = route.durationMinutes % 60;

					return (
						<div
							key={route.id}
							className={`overflow-hidden bg-white rounded-2xl border flex flex-col justify-between transition-all ${
								isSelected
									? "border-blue-600 shadow-md ring-2 ring-blue-100"
									: "border-slate-200 shadow-sm"
							}`}
						>
							<div className="relative">
								<ImageCarousel
									images={
										route.imageUrls ||
										(route.imageUrl ? [route.imageUrl] : [])
									}
									alt={`Illustrative ${route.mode.replace("_", " ")} travel photo`}
									sizes="(max-width: 1280px) 100vw, 33vw"
									aspectClassName="aspect-[16/9]"
								/>
								<div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/65 to-transparent" />
								<span className="pointer-events-none absolute right-3 top-3 rounded-full bg-slate-950/55 px-2.5 py-1 text-[10px] font-semibold text-white/90 backdrop-blur-sm">
									Illustrative photo
								</span>
								<div className="pointer-events-none absolute left-4 bottom-4 flex items-center gap-2">
									<span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-800">
										{route.mode === "flight" ? (
											<Plane className="w-3.5 h-3.5" />
										) : route.mode === "train" ? (
											<Train className="w-3.5 h-3.5" />
										) : (
											<Car className="w-3.5 h-3.5" />
										)}
										{route.mode.replace("_", " ")}
									</span>
									{route.isScenic && (
										<span className="inline-flex items-center gap-1 rounded-full bg-teal-500 px-3 py-1 text-xs font-bold text-white">
											<Mountain className="w-3.5 h-3.5" /> Scenic
										</span>
									)}
								</div>
							</div>

							<div className="p-5 space-y-3">
								<div className="flex items-center justify-between gap-2">
									<span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
										{route.distanceKm} km journey
									</span>
								</div>

								<h3 className="text-base font-extrabold text-slate-900">
									{route.routeName}
								</h3>

								<div className="bg-slate-50 rounded-2xl p-3 space-y-1.5 text-xs">
									<div className="flex justify-between">
										<span className="text-slate-500">Road Type:</span>
										<span className="font-bold text-slate-800 text-right">
											{route.roadType}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-slate-500">Duration & Distance:</span>
										<span className="font-bold text-slate-800">
											{hours}h {mins}m ({route.distanceKm} km)
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-slate-500">Estimated Tolls:</span>
										<span className="font-bold text-amber-700">
											₹{route.estimatedTollCost.toLocaleString("en-IN")}
										</span>
									</div>
									<div className="flex justify-between">
										<span className="text-slate-500">
											{route.mode === "self_drive"
												? "Est. Fuel Cost:"
												: "Ticket / Cab Est.:"}
										</span>
										<span className="font-bold text-indigo-700">
											₹{route.estimatedFuelOrTicketCost.toLocaleString("en-IN")}
										</span>
									</div>
								</div>

								{route.scenicHighlights && (
									<p className="text-xs text-emerald-800 bg-emerald-50/80 border border-emerald-100 p-2.5 rounded-xl">
										🌲 <strong>Route Highlights:</strong>{" "}
										{route.scenicHighlights}
									</p>
								)}

								{route.bookingAggregators &&
									route.bookingAggregators.length > 0 && (
										<div className="space-y-1.5">
											<p className="text-[11px] font-bold text-slate-500 uppercase">
												Book Tickets
											</p>
											<div className="flex flex-wrap gap-2">
												{route.bookingAggregators.map((agg) => (
													<a
														key={agg.platform}
														href={agg.url}
														target="_blank"
														rel="noopener noreferrer"
														className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100"
													>
														{agg.platform} (₹{agg.price.toLocaleString("en-IN")}
														)
														<ExternalLink className="w-3 h-3" />
													</a>
												))}
											</div>
										</div>
									)}
							</div>

							<div className="m-5 mt-0 pt-4 border-t border-slate-100 flex items-center gap-2">
								<button
									type="button"
									onClick={() => onSelectRoute(route.id)}
									className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition-all ${
										isSelected
											? "bg-emerald-600 text-white"
											: "bg-slate-900 text-white hover:bg-slate-800"
									}`}
								>
									{isSelected ? "✓ Active Route" : "Use This Route"}
								</button>
								<a
									href={route.navigationDeepLink}
									target="_blank"
									rel="noopener noreferrer"
									className="px-3 py-2.5 rounded-xl bg-sky-100 text-sky-800 font-bold text-xs inline-flex items-center gap-1 hover:bg-sky-200"
								>
									<Navigation className="w-3.5 h-3.5" /> Maps
								</a>
							</div>
						</div>
					);
				})}
			</div>
		</section>
	);
}
