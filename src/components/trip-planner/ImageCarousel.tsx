"use client";

import { useState } from "react";
import Image from "next/image";
import {
	ChevronLeft,
	ChevronRight,
	ImageOff,
	Maximize2,
	X,
} from "lucide-react";

interface ImageCarouselProps {
	images: string[];
	alt: string;
	sizes: string;
	aspectClassName: string;
}

function PhotoPlaceholder({
	className,
	label,
}: {
	className: string;
	label: string;
}) {
	return (
		<div
			className={`${className} flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500`}
		>
			<ImageOff className="h-7 w-7" aria-hidden="true" />
			<p className="text-sm font-semibold">{label}</p>
		</div>
	);
}

export function ImageCarousel({
	images,
	alt,
	sizes,
	aspectClassName,
}: ImageCarouselProps) {
	const [activeIndex, setActiveIndex] = useState(0);
	const [isExpanded, setIsExpanded] = useState(false);
	const [failedImages, setFailedImages] = useState<string[]>([]);

	if (images.length === 0) {
		return (
			<PhotoPlaceholder
				className={aspectClassName}
				label="No photos available"
			/>
		);
	}

	const activeImage = images[activeIndex] ?? images[0];
	const activeImageFailed = failedImages.includes(activeImage);
	const isPlacePhotoProxy = activeImage.includes(
		"/api/v1/destinations/places/",
	);
	const showPrevious = () => {
		setActiveIndex((current) =>
			current === 0 ? images.length - 1 : current - 1,
		);
	};

	const showNext = () => {
		setActiveIndex((current) => (current + 1) % images.length);
	};

	return (
		<>
			<div
				className={`relative ${aspectClassName} bg-slate-100 overflow-hidden`}
				aria-label={`${alt} image carousel`}
			>
				{activeImageFailed ? (
					<PhotoPlaceholder
						className="absolute inset-0"
						label="Photo unavailable"
					/>
				) : (
					<div className="absolute inset-0">
						<Image
							src={activeImage}
							alt={alt}
							fill
							sizes={sizes}
							className="object-cover"
							unoptimized={isPlacePhotoProxy}
							priority
							onError={() =>
								setFailedImages((current) =>
									current.includes(activeImage)
										? current
										: [...current, activeImage],
								)
							}
						/>
					</div>
				)}

				{images.length > 1 && (
					<>
						<button
							type="button"
							onClick={showPrevious}
							aria-label="Previous image"
							className="absolute z-20 left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-950/75 text-white flex items-center justify-center hover:bg-slate-950 shadow-lg"
						>
							<ChevronLeft className="w-6 h-6" />
						</button>
						<button
							type="button"
							onClick={showNext}
							aria-label="Next image"
							className="absolute z-20 right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-slate-950/75 text-white flex items-center justify-center hover:bg-slate-950 shadow-lg"
						>
							<ChevronRight className="w-6 h-6" />
						</button>

						<div className="absolute z-20 left-1/2 bottom-3 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-slate-950/70 px-2.5 py-2">
							{images.map((image, index) => (
								<button
									key={image}
									type="button"
									onClick={() => setActiveIndex(index)}
									aria-label={`Show image ${index + 1} of ${images.length}`}
									aria-current={index === activeIndex ? "true" : undefined}
									className={`h-2 rounded-full transition-all ${
										index === activeIndex
											? "w-6 bg-white"
											: "w-2 bg-white/60 hover:bg-white"
									}`}
								/>
							))}
						</div>
						<p className="absolute z-20 right-3 top-3 rounded-full bg-slate-950/70 px-3 py-1.5 text-xs font-bold text-white">
							{activeIndex + 1} / {images.length}
						</p>
					</>
				)}

				<button
					type="button"
					onClick={() => setIsExpanded(true)}
					aria-label={`View larger ${alt} image`}
					className="absolute z-20 left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/70 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-950"
				>
					<Maximize2 className="w-3.5 h-3.5" />
					View photos
				</button>
			</div>

			{isExpanded && (
				<div
					role="dialog"
					aria-modal="true"
					aria-label={`${alt} photo viewer`}
					className="fixed inset-0 z-[100] bg-slate-950/95 p-4 sm:p-8 flex items-center justify-center"
				>
					<button
						type="button"
						onClick={() => setIsExpanded(false)}
						aria-label="Close photo viewer"
						className="absolute right-4 top-4 sm:right-6 sm:top-6 w-11 h-11 rounded-full bg-white text-slate-950 flex items-center justify-center hover:bg-slate-200"
					>
						<X className="w-5 h-5" />
					</button>
					<div className="relative w-full max-w-6xl aspect-[16/10]">
						{activeImageFailed ? (
							<PhotoPlaceholder
								className="h-full w-full"
								label="Photo unavailable"
							/>
						) : (
							<Image
								src={activeImage}
								alt={alt}
								fill
								sizes="100vw"
								className="object-contain"
								unoptimized={isPlacePhotoProxy}
							/>
						)}
						{images.length > 1 && (
							<>
								<button
									type="button"
									onClick={showPrevious}
									aria-label="Previous image"
									className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white text-slate-950 flex items-center justify-center hover:bg-slate-200"
								>
									<ChevronLeft className="w-7 h-7" />
								</button>
								<button
									type="button"
									onClick={showNext}
									aria-label="Next image"
									className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white text-slate-950 flex items-center justify-center hover:bg-slate-200"
								>
									<ChevronRight className="w-7 h-7" />
								</button>
							</>
						)}
					</div>
					<p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-950">
						{activeIndex + 1} / {images.length}
					</p>
				</div>
			)}
		</>
	);
}
