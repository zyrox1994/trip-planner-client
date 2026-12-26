import { Suspense } from "react";
import { SharedTripClient } from "./SharedTripClient";

export default function SharedTripPage() {
	return (
		<Suspense
			fallback={
				<main className="min-h-screen bg-slate-50 grid place-items-center">
					<p className="text-sm font-bold text-slate-500">
						Loading shared trip…
					</p>
				</main>
			}
		>
			<SharedTripClient />
		</Suspense>
	);
}
