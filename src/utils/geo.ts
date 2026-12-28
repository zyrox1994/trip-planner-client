import type { Coordinates, ItineraryItem } from "@/types/trip";

export const STOP_ARRIVAL_RADIUS_KM = 0.15;
export const MAX_STOP_LOCATION_ACCURACY_METERS = 100;

export function isTrackableStop(item: ItineraryItem) {
	const { lat, lng } = item.place.coordinates;
	return (
		item.type !== "transit" &&
		Number.isFinite(lat) &&
		Number.isFinite(lng) &&
		Math.abs(lat) <= 90 &&
		Math.abs(lng) <= 180 &&
		(lat !== 0 || lng !== 0)
	);
}

export function getStopVisitKey(item: ItineraryItem) {
	const { lat, lng } = item.place.coordinates;
	return `${item.id}:${item.place.name.toLowerCase()}:${lat}:${lng}`;
}

export function getDistanceKm(from: Coordinates, to: Coordinates) {
	const earthRadiusKm = 6371;
	const latDelta = ((to.lat - from.lat) * Math.PI) / 180;
	const lngDelta = ((to.lng - from.lng) * Math.PI) / 180;
	const fromLat = (from.lat * Math.PI) / 180;
	const toLat = (to.lat * Math.PI) / 180;
	const haversine =
		Math.sin(latDelta / 2) ** 2 +
		Math.cos(fromLat) *
			Math.cos(toLat) *
			Math.sin(lngDelta / 2) ** 2;

	return (
		earthRadiusKm *
		2 *
		Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
	);
}
