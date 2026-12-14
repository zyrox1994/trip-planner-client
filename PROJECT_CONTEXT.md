# WanderSpark AI — Trip Planner Architecture & Context

## Tech Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, `lucide-react`
- **Target Backend & Data:** FastAPI, PostgreSQL + PostGIS, PWA offline support (manifest + service worker)

## Current Folder Structure

- `src/types/trip.ts` — Core interfaces (`TripMood`, `TravelerProfile`, `Place`, `ItineraryItem`, `RouteOption`, `HotelOption`, `DestinationPreset`, `CostBreakdown`)
- `src/data/mockTripData.ts` — Seed data for Coorg & Jaipur presets
- `src/components/trip-planner/TripPlannerApp.tsx` — Main state orchestrator & tab switcher
- `src/components/trip-planner/TripHeader.tsx` — Sticky header & live budget pill
- `src/components/trip-planner/TripControls.tsx` — Mood, traveler profile, budget slider & destination cards
- `src/components/trip-planner/ItineraryTimeline.tsx` — Schedule, idle times, child-friendly tips & Smart Swap
- `src/components/trip-planner/StaysAndDining.tsx` — Hotels, booking aggregator links & nearby restaurants
- `src/components/trip-planner/RouteComparison.tsx` — Road trip vs. flight/train routes, tolls & Maps links
- `src/components/trip-planner/BudgetSummary.tsx` — Itemized cost split & booking hub

## Coding Conventions

- Keep components modular and single-responsibility under `src/components/trip-planner/`.
- Use strict TypeScript types from `@/types/trip`.
- Format currency in INR (`toLocaleString('en-IN')`).
