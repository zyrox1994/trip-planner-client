import React from "react";
import { Star, ExternalLink, Utensils, CheckCircle2 } from "lucide-react";
import { HotelOption } from "@/types/trip";
import { ImageCarousel } from "./ImageCarousel";

interface StaysAndDiningProps {
	hotels: HotelOption[];
	selectedHotelId: string;
	onSelectHotel: (hotelId: string) => void;
}

export function StaysAndDining({
	hotels,
	selectedHotelId,
	onSelectHotel,
}: StaysAndDiningProps) {
	return (
		<section className="space-y-5">
			<div>
				<p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
					Stay & dining
				</p>
				<h2 className="mt-2 text-2xl font-black text-slate-950">
					Choose where you will feel most comfortable
				</h2>
				<p className="mt-1 text-sm text-slate-600">
					Compare the stay, nearby dining, and booking prices in one place.
				</p>
			</div>
			<div className="flex flex-wrap gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
				<span className="font-extrabold">Price status:</span>
				<span>Curated estimates are planning figures, not live availability or confirmed menu prices.</span>
			</div>
			<div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
			{hotels.map((hotel) => {
				const isSelected = hotel.id === selectedHotelId;
				return (
					<div
						key={hotel.id}
						className={`overflow-hidden bg-white rounded-2xl border transition-all flex flex-col justify-between ${
							isSelected
								? "border-blue-600 shadow-md ring-2 ring-blue-100"
								: "border-slate-200 shadow-sm"
						}`}
					>
						<div className="relative">
							<ImageCarousel
								images={
									hotel.imageUrls ||
									(hotel.imageUrl ? [hotel.imageUrl] : [])
								}
								alt={hotel.name}
								sizes="(max-width: 1280px) 100vw, 50vw"
								aspectClassName="aspect-[16/8]"
							/>
							<div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/70 to-transparent" />
							<div className="pointer-events-none absolute left-4 bottom-4 flex items-center gap-2">
								<span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-slate-800">
									{hotel.distanceFromCenterKm} km from center
								</span>
								{hotel.isChildFriendly && (
									<span className="rounded-full bg-teal-500 px-3 py-1 text-xs font-bold text-white">
										Kid friendly
									</span>
								)}
							</div>
						</div>

						<div className="p-5 space-y-4">
							<div className="flex items-start justify-between gap-3">
								<div className="min-w-0">
									<h3 className="text-xl font-extrabold text-slate-950">
										{hotel.name}
									</h3>
									<button
										type="button"
										onClick={() => onSelectHotel(hotel.id)}
										className={`mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
											isSelected
												? "bg-emerald-600 text-white"
												: "bg-indigo-600 text-white hover:bg-indigo-700"
										}`}
									>
										{isSelected ? (
											<>
												<CheckCircle2 className="w-4 h-4" /> Selected
											</>
										) : (
											"Select This Hotel"
										)}
									</button>
								</div>
								<div className="text-right shrink-0">
									<div className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
										<Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
										{hotel.rating}
									</div>
									<p className="text-lg font-extrabold text-indigo-700 mt-1">
										₹{hotel.pricePerNight.toLocaleString("en-IN")}
										<span className="text-[11px] font-normal text-slate-500">
											/night
										</span>
									</p>
									<p className="mt-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
										{hotel.priceSource === "curated-estimate"
											? "Curated estimate"
											: hotel.priceSource || "Pricing estimate"}
									</p>
								</div>
							</div>

							<p className="text-sm text-slate-600">{hotel.reviewSummary}</p>

							{hotel.childFriendlyNotes && (
								<p className="text-xs text-teal-800 bg-teal-50 px-3 py-2 rounded-xl border border-teal-100">
									🧸 {hotel.childFriendlyNotes}
								</p>
							)}

							<div className="flex flex-wrap gap-1.5">
								{hotel.amenities.map((am) => (
									<span
										key={am}
										className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg"
									>
										{am}
									</span>
								))}
							</div>

							<div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
								<p className="text-xs font-bold text-amber-900 uppercase tracking-wider">
									Compare Best Stay Prices
								</p>
								<div className="flex flex-wrap gap-2">
									{hotel.bookingLinks.map((link) => (
										<a
											key={link.platform}
											href={link.url}
											target="_blank"
											rel="noopener noreferrer"
											className="inline-flex items-center gap-1.5 text-xs font-bold bg-white hover:bg-amber-100 text-slate-800 border border-amber-200 px-3 py-1.5 rounded-xl transition-colors"
										>
											{link.platform}: ₹
											{link.pricePerNight.toLocaleString("en-IN")}
											<ExternalLink className="w-3 h-3 text-amber-600" />
										</a>
									))}
								</div>
							</div>

							<div className="space-y-2 pt-2 border-t border-slate-100">
								<p className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
									<Utensils className="w-3.5 h-3.5 text-orange-500" /> Top
									Restaurants Near This Hotel
								</p>
								<div className="space-y-2">
									{hotel.nearbyRestaurants.map((rest) => (
										<div
											key={rest.id}
											className="p-3 rounded-2xl bg-orange-50/50 border border-orange-100 flex items-center justify-between gap-3"
										>
											<div>
												<div className="flex items-center gap-2">
													<span className="text-sm font-bold text-slate-900">
														{rest.name}
													</span>
													<span className="text-xs font-bold text-amber-600">
														★ {rest.rating}
													</span>
												</div>
												<p className="text-xs text-slate-600 mt-0.5">
													{rest.reviewSummary}
												</p>
											</div>
											<div className="shrink-0 text-right">
												<span className="text-xs font-bold text-orange-700">
													~₹{rest.avgCostPerPerson}/pax
												</span>
												<p className="mt-0.5 text-[9px] font-bold uppercase tracking-wide text-slate-500">
													{rest.priceSource === "curated-estimate"
														? "Curated estimate"
														: rest.priceSource || "Pricing estimate"}
												</p>
											</div>
										</div>
									))}
								</div>
							</div>
						</div>

					</div>
				);
			})}
			</div>
		</section>
	);
}
