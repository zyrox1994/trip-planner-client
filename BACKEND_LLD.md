# WanderSpark Backend Low-Level Design

## 1. Purpose

This document defines the target Python/FastAPI + PostgreSQL/PostGIS backend for the current Next.js WanderSpark frontend.

The frontend currently uses `MOCK_DESTINATIONS` and browser-local state. The target backend should preserve the existing UI behavior while moving:

- Destination and place data to PostgreSQL
- Trip state to authenticated server storage
- Cost calculations to a deterministic backend service
- Expense splitting to server-side records
- Location tracking to a privacy-controlled trip-progress service
- Authentication and trip history to persistent backend storage

The frontend should continue to receive the same domain shapes currently represented by `src/types/trip.ts`.

The architecture separates:

- Browser UI and client state
- FastAPI API edge and middleware
- Domain services
- PostgreSQL/PostGIS persistence
- Optional Redis cache
- External authentication, maps, booking, and image providers

---

## 2. Architecture Overview

Standalone editable source:
[BACKEND_ARCHITECTURE.mmd](./BACKEND_ARCHITECTURE.mmd)

```mermaid
flowchart TB
    classDef frontend fill:#eff6ff,stroke:#2563eb,color:#0f172a,stroke-width:1px;
    classDef api fill:#ecfeff,stroke:#0891b2,color:#0f172a,stroke-width:1px;
    classDef service fill:#f0fdf4,stroke:#16a34a,color:#0f172a,stroke-width:1px;
    classDef data fill:#fff7ed,stroke:#ea580c,color:#0f172a,stroke-width:1px;
    classDef external fill:#faf5ff,stroke:#9333ea,color:#0f172a,stroke-width:1px;
    classDef fallback fill:#f8fafc,stroke:#64748b,color:#475569,stroke-width:1px,stroke-dasharray:4 3;

    subgraph Browser["Browser / Next.js frontend"]
        direction TB
        subgraph Screens["Interactive React screens"]
            Welcome["Welcome<br/>4 planning entry paths"]
            Setup["Trip setup<br/>mood, travellers, budget,<br/>destination + distance range"]
            Workspace["Planning workspace<br/>itinerary, hotels/resorts,<br/>routes, budget"]
            Progress["Trip progress<br/>location, timing,<br/>completion percentage"]
            Auth["Login / signup<br/>email + Google demo"]
            History["Trip history<br/>expenditure + sharing"]
        end

        ClientState["Client state<br/>screen, tab, selections,<br/>swaps, expenses, trip status"]
        APIAdapter["API adapter<br/>camelCase mapping,<br/>validation, error handling"]
        LocalFallback["localStorage fallback<br/>mock account/history only"]
        Visuals["Next/Image + carousel<br/>hotel photos, routes"]
    end

    subgraph Edge["API edge / FastAPI"]
        direction TB
        CDN["Static assets / CDN"]
        Gateway["FastAPI application<br/>/api/v1"]
        Middleware["Middleware<br/>JWT, OAuth, validation,<br/>CORS, rate limiting, request ID"]
        OpenAPI["OpenAPI contract<br/>Pydantic schemas"]
    end

    subgraph Domain["FastAPI domain services"]
        direction TB
        AuthSvc["Auth service<br/>signup, login, Google,<br/>refresh, profile"]
        CatalogSvc["Catalog service<br/>destinations, places,<br/>hotels, routes"]
        TripSvc["Trip service<br/>draft, history,<br/>start, complete, clone"]
        ItinerarySvc["Itinerary service<br/>template, swap, restore,<br/>regenerate"]
        CostSvc["Cost service<br/>stay, transit, food,<br/>activities, budget"]
        ExpenseSvc["Expense service<br/>equal/exact splits,<br/>settlements"]
        ProgressSvc["Progress service<br/>location, PostGIS distance,<br/>on-time status"]
        ShareSvc["Share service<br/>public token,<br/>redaction, revoke"]
    end

    subgraph Data["PostgreSQL 16 + PostGIS 3"]
        direction TB
        UsersDB["users + auth_sessions"]
        CatalogDB["destinations + places<br/>hotels + routes<br/>booking links"]
        TripsDB["trips + trip_members<br/>trip_itinerary_items"]
        FinanceDB["expenses + expense_splits"]
        ProgressDB["trip_progress<br/>location_samples"]
        ShareDB["trip_share_links"]
    end

    subgraph Cache["Optional cache"]
        Redis["Redis<br/>catalog cache, rate limits,<br/>refresh-token blacklist"]
    end

    subgraph External["External providers"]
        Google["Google OAuth"]
        Maps["Google Maps"]
        Booking["Booking / flight / train links"]
        Unsplash["Unsplash image CDN"]
    end

    Welcome --> ClientState
    Setup --> ClientState
    Workspace --> ClientState
    Progress --> ClientState
    Auth --> ClientState
    History --> ClientState

    ClientState --> APIAdapter
    LocalFallback -. "mock only" .-> ClientState
    APIAdapter -->|HTTPS JSON| Gateway
    Gateway --> Middleware
    Middleware --> OpenAPI

    Middleware --> AuthSvc
    Middleware --> CatalogSvc
    Middleware --> TripSvc
    Middleware --> ItinerarySvc
    Middleware --> CostSvc
    Middleware --> ExpenseSvc
    Middleware --> ProgressSvc
    Middleware --> ShareSvc

    AuthSvc --> UsersDB
    CatalogSvc --> CatalogDB
    TripSvc --> TripsDB
    ItinerarySvc --> TripsDB
    ItinerarySvc --> CatalogDB
    CostSvc --> TripsDB
    CostSvc --> CatalogDB
    ExpenseSvc --> FinanceDB
    ExpenseSvc --> TripsDB
    ProgressSvc --> ProgressDB
    ProgressSvc --> TripsDB
    ShareSvc --> ShareDB
    ShareSvc --> TripsDB

    CatalogSvc --> Redis
    Middleware --> Redis
    AuthSvc --> Google
    Workspace --> Maps
    Workspace --> Booking
    Visuals --> Unsplash

    class Welcome,Setup,Workspace,Progress,Auth,History,ClientState,APIAdapter,Visuals frontend;
    class CDN,Gateway,Middleware,OpenAPI api;
    class AuthSvc,CatalogSvc,TripSvc,ItinerarySvc,CostSvc,ExpenseSvc,ProgressSvc,ShareSvc service;
    class UsersDB,CatalogDB,TripsDB,FinanceDB,ProgressDB,ShareDB data;
    class Redis fallback;
    class Google,Maps,Booking,Unsplash external;
    class LocalFallback fallback;
```

### Recommended deployment

- Next.js frontend: Vercel or container platform
- FastAPI: containerized ASGI service behind a load balancer
- PostgreSQL: managed PostgreSQL 16+ with PostGIS
- Redis: optional cache/rate-limit/session blacklist
- Object storage: optional for future profile/trip images
- Secret manager: database URL, JWT key, Google OAuth credentials

The frontend should call FastAPI through `NEXT_PUBLIC_API_BASE_URL`; no database credentials should be exposed to the browser.

---

## 3. Runtime and Component Responsibilities

### 3.1 Next.js frontend

Current responsibilities:

- `TripPlannerApp`: screen, tab, setup, selection, expense, auth, and history state
- `TripWelcome`: planning entry point
- `TripSetup`: mood, traveler profile, budget, destination, and distance-from-location filtering
- `ItineraryTimeline`: grouped itinerary cards and smart swap UI
- `StaysAndDining`: hotel/resort comparison, photo carousel, and
  itinerary-aware stay selection
- `RouteComparison`: route selection and image carousel
- `ImageCarousel`: image navigation, indicators, and full-screen photo viewer
- `TripProgress`: browser geolocation and schedule status
- `BudgetSummary` + `ExpenseManager`: estimates and shared expenses
- `AuthScreen`: mock email/password and Google authentication
- `TripHistory`: mock history and sharing

The frontend should not calculate authoritative trip totals after backend integration. It may calculate display-only estimates, but API responses should contain the authoritative `CostBreakdown`.

### 3.2 FastAPI application

Recommended project structure:

```text
backend/
  app/
    main.py
    core/
      config.py
      security.py
      dependencies.py
    api/
      router.py
      routes/
        auth.py
        destinations.py
        trips.py
        itinerary.py
        hotels.py
        routes.py
        expenses.py
        progress.py
        shares.py
    schemas/
      auth.py
      destination.py
      trip.py
      itinerary.py
      expense.py
      progress.py
    models/
      user.py
      destination.py
      place.py
      trip.py
      itinerary.py
      hotel.py
      route.py
      expense.py
      progress.py
    services/
      auth_service.py
      destination_service.py
      trip_service.py
      itinerary_service.py
      cost_service.py
      expense_service.py
      progress_service.py
      share_service.py
    db/
      session.py
      base.py
    migrations/
  tests/
```

Use SQLAlchemy 2.x with async PostgreSQL (`asyncpg`) and Alembic. Pydantic v2 schemas should be separate from database models.

---

## 4. Authentication and Authorization

### 4.1 Authentication methods

1. Email/password signup and login
2. Google OAuth sign-in
3. Optional refresh-token rotation

Recommended token strategy:

- Short-lived access JWT: 15 minutes
- Refresh token: HTTP-only, secure, SameSite cookie
- Password hash: Argon2id
- Google identity linked by `google_subject`

### 4.2 Authorization rules

| Resource | Owner | Trip member | Public share |
| --- | --- | --- | --- |
| Trip | Full CRUD | Read or edit based on role | Read-only if shared |
| Itinerary | Full | Read/edit based on role | Read-only |
| Expenses | Full | Create/read based on role | Read-only |
| Location samples | Owner/member while trip active | Current user only | Never public |
| Trip history | Owner | No access unless explicitly shared | Public summary only |

Use a trip membership table rather than storing a comma-separated traveler list.

---

## 5. API Versioning and Conventions

- Base path: `/api/v1`
- JSON request/response
- UTC timestamps in ISO-8601
- UUID identifiers
- Cursor pagination for lists
- Standard error envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "One or more fields are invalid.",
    "details": [
      {
        "field": "email",
        "message": "A valid email is required."
      }
    ],
    "request_id": "..."
  }
}
```

Success list response:

```json
{
  "items": [],
  "next_cursor": null,
  "has_more": false
}
```

---

## 6. API Endpoints

### 6.1 Authentication

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/auth/signup` | Public | Create email/password account |
| POST | `/api/v1/auth/login` | Public | Login and return access token |
| POST | `/api/v1/auth/google` | Public | Exchange Google authorization code |
| POST | `/api/v1/auth/refresh` | Refresh cookie | Rotate refresh token and issue access token |
| POST | `/api/v1/auth/logout` | Authenticated | Revoke refresh session |
| GET | `/api/v1/users/me` | Authenticated | Return current profile |
| PATCH | `/api/v1/users/me` | Authenticated | Update basic profile |

#### `POST /auth/signup`

Request:

```json
{
  "name": "Ambuj Gupta",
  "email": "ambuj@example.com",
  "phone": "+91...",
  "address": "Bangalore, Karnataka",
  "password": "minimum-8-characters"
}
```

Response:

```json
{
  "user": {
    "id": "uuid",
    "name": "Ambuj Gupta",
    "email": "ambuj@example.com",
    "phone": "+91...",
    "address": "Bangalore, Karnataka",
    "provider": "email"
  },
  "access_token": "...",
  "token_type": "bearer"
}
```

### 6.2 Destination catalog

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/destinations` | Public | List presets and mood matches |
| GET | `/api/v1/destinations/{destination_id}` | Public | Full destination detail |
| GET | `/api/v1/destinations/{destination_id}/hotels` | Public | Hotel options |
| GET | `/api/v1/destinations/{destination_id}/routes` | Public | Route options |
| GET | `/api/v1/destinations/{destination_id}/itinerary` | Public | Template itinerary |
| GET | `/api/v1/destinations/places/{place_type}/{place_id}/photos/{photo_index}` | Public | Proxied Google Places photo |

Query parameters for list:

- `mood`
- `traveler_profile`
- `days`
- `budget`
- `cursor`
- `limit`

### 6.3 Trips

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/trips` | Authenticated | Create trip draft |
| GET | `/api/v1/trips` | Authenticated | Trip history/list |
| GET | `/api/v1/trips/{trip_id}` | Member | Full trip state |
| PATCH | `/api/v1/trips/{trip_id}` | Member | Update setup/settings |
| DELETE | `/api/v1/trips/{trip_id}` | Owner | Soft delete |
| POST | `/api/v1/trips/{trip_id}/start` | Member | Mark trip active |
| POST | `/api/v1/trips/{trip_id}/complete` | Owner/member | Mark trip completed |
| POST | `/api/v1/trips/{trip_id}/clone` | Authenticated | Clone a saved trip |

#### `POST /trips`

Request:

```json
{
  "planning_mode": "discover",
  "destination_id": "uuid",
  "mood": "relaxed",
  "traveler_profile": "family_with_child",
  "group_size": 4,
  "total_budget_inr": 35000,
  "start_date": "2026-12-20",
  "end_date": "2026-12-22"
}
```

The backend creates:

- The trip
- The owner membership
- A trip itinerary snapshot
- Default hotel and route selections
- A server-side cost breakdown

### 6.4 Itinerary

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/trips/{trip_id}/itinerary` | Member | Ordered itinerary |
| POST | `/api/v1/trips/{trip_id}/itinerary/draft` | Member | Generate an AI itinerary or readjust it around a selected place |
| POST | `/api/v1/trips/{trip_id}/itinerary/swap-options` | Member | Generate AI swap suggestions from the destination catalog |
| POST | `/api/v1/trips/{trip_id}/itinerary` | Member | Add an itinerary stop |
| PUT | `/api/v1/trips/{trip_id}/itinerary` | Member | Replace all stops atomically with a validated itinerary |
| PATCH | `/api/v1/trips/{trip_id}/itinerary/{item_id}` | Member | Update time, notes, place |
| DELETE | `/api/v1/trips/{trip_id}/itinerary/{item_id}` | Member | Remove an itinerary stop |

Swap suggestions must refer to places in the destination catalog. The user can
replace only the selected stop or request an AI-generated full-itinerary
readjustment around the selected place.
Itinerary stop responses include available place photos and provider
attributions; the backend serves those photos without exposing the Places API
key to the client.
Itinerary cards keep essential schedule and place information visible, with
full stop details in the place modal. Selecting another hotel lets the user
either replace the itinerary's stay entries or request an AI readjustment.
Hotel photos use the same lazy metadata and backend photo-proxy flow as
itinerary place photos.

### 6.5 Hotels and routes

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/trips/{trip_id}/hotels` | Member | Available hotel options |
| PUT | `/api/v1/trips/{trip_id}/hotel-selection` | Member | Select hotel |
| GET | `/api/v1/trips/{trip_id}/routes` | Member | Route options |
| PUT | `/api/v1/trips/{trip_id}/route-selection` | Member | Select route |
| GET | `/api/v1/trips/{trip_id}/cost` | Member | Recalculate authoritative cost |

### 6.6 Expenses and splits

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/trips/{trip_id}/expenses` | Member | List expenses |
| POST | `/api/v1/trips/{trip_id}/expenses` | Member | Add expense |
| PATCH | `/api/v1/trips/{trip_id}/expenses/{expense_id}` | Member | Edit expense |
| DELETE | `/api/v1/trips/{trip_id}/expenses/{expense_id}` | Member | Remove expense |
| GET | `/api/v1/trips/{trip_id}/expense-summary` | Member | Per-person share and settlement |

Expense creation request:

```json
{
  "description": "Dinner",
  "amount_inr": 2400,
  "paid_by_member_id": "uuid",
  "category": "food",
  "split_type": "equal",
  "participant_member_ids": ["uuid", "uuid", "uuid"]
}
```

The backend should not assume a split from the frontend. It should store the split rows and calculate settlements.

### 6.7 Trip progress and location

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/v1/trips/{trip_id}/progress` | Member | Current progress and schedule status |
| POST | `/api/v1/trips/{trip_id}/location` | Member | Add live location sample |
| DELETE | `/api/v1/trips/{trip_id}/location-history` | Owner | Delete location history |
| POST | `/api/v1/trips/{trip_id}/progress/arrived` | Member | Mark current stop arrived |
| POST | `/api/v1/trips/{trip_id}/progress/departed` | Member | Mark current stop departed |

Location request:

```json
{
  "latitude": 12.4215,
  "longitude": 75.7395,
  "accuracy_meters": 12,
  "captured_at": "2026-12-20T08:30:00Z"
}
```

Location samples should be short-lived and optionally deleted after trip completion. They must never be returned in public share responses.

### 6.8 Sharing and history

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/v1/trips/{trip_id}/share-links` | Owner/member | Create share token |
| DELETE | `/api/v1/trips/{trip_id}/share-links/{share_id}` | Owner | Revoke share |
| GET | `/api/v1/shared-trips/{token}` | Public | Public trip summary |
| GET | `/api/v1/trips/history` | Authenticated | Past/upcoming trip history |

Public share response must exclude:

- User email and phone
- Address
- Location history
- Private expense payer identity
- Internal IDs not required for display

---

## 7. Pydantic Model Contracts

The following are the intended API model shapes.

```python
from datetime import date, datetime
from enum import Enum
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field


class TripMood(str, Enum):
    relaxed = "relaxed"
    action_packed = "action_packed"
    adventure = "adventure"
    cultural = "cultural"


class TravelerProfile(str, Enum):
    solo = "solo"
    couple = "couple"
    group = "group"
    family_with_child = "family_with_child"


class PlanningMode(str, Enum):
    discover = "discover"
    destination = "destination"
    road_trip = "road_trip"
    curated = "curated"


class Coordinates(BaseModel):
    lat: float
    lng: float


class PlaceRead(BaseModel):
    id: UUID
    name: str
    category: str
    rating: float
    review_count: int
    review_summary: str
    price_level: int = Field(ge=1, le=4)
    avg_cost_per_person: int
    recommended_idle_minutes: int
    is_child_friendly: bool
    child_friendly_notes: str | None = None
    tags: list[str]
    coordinates: Coordinates
    google_maps_url: str


class CostBreakdownRead(BaseModel):
    stay_cost: int
    transit_base: int
    food_cost: int
    activity_cost: int
    grand_total: int
    per_person: int
    remaining: int
    nights: int
    rooms_needed: int


class TripCreate(BaseModel):
    planning_mode: PlanningMode
    destination_id: UUID
    mood: TripMood
    traveler_profile: TravelerProfile
    group_size: int = Field(ge=1, le=15)
    total_budget_inr: int = Field(ge=0)
    start_date: date | None = None
    end_date: date | None = None


class TripRead(BaseModel):
    id: UUID
    destination_id: UUID
    planning_mode: PlanningMode
    mood: TripMood
    traveler_profile: TravelerProfile
    group_size: int
    total_budget_inr: int
    status: str
    selected_hotel_id: UUID | None
    selected_route_id: UUID | None
    cost_breakdown: CostBreakdownRead
    created_at: datetime
    updated_at: datetime


class ExpenseCreate(BaseModel):
    description: str = Field(min_length=1, max_length=120)
    amount_inr: int = Field(gt=0)
    paid_by_member_id: UUID
    category: str
    split_type: str = "equal"
    participant_member_ids: list[UUID]


class ProgressRead(BaseModel):
    trip_id: UUID
    status: str
    completion_percent: int = Field(ge=0, le=100)
    next_stop_item_id: UUID | None
    next_stop_name: str | None
    scheduled_at: datetime | None
    distance_km: float | None
    on_time_status: str
    margin_minutes: int | None
```

The frontend should receive snake_case or configure an explicit camelCase serializer. Keep the current frontend `camelCase` contract by using a response model alias or API adapter. The backend internal schema can remain snake_case.

---

## 8. Database Schema

PostgreSQL 16+ with PostGIS 3.x.

### 8.1 Core tables

```sql
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    address TEXT,
    password_hash TEXT,
    auth_provider TEXT NOT NULL DEFAULT 'email'
        CHECK (auth_provider IN ('email', 'google')),
    google_subject TEXT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE auth_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE destinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    destination TEXT NOT NULL,
    state_or_country TEXT NOT NULL,
    tagline TEXT NOT NULL,
    recommended_moods TEXT[] NOT NULL DEFAULT '{}',
    ideal_days INTEGER NOT NULL CHECK (ideal_days > 0),
    base_budget_inr INTEGER NOT NULL CHECK (base_budget_inr >= 0),
    highlights TEXT[] NOT NULL DEFAULT '{}',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE places (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    destination_id UUID REFERENCES destinations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL
        CHECK (category IN ('attraction', 'hotel', 'restaurant', 'cafe')),
    rating NUMERIC(2,1) NOT NULL CHECK (rating >= 0 AND rating <= 5),
    review_count INTEGER NOT NULL DEFAULT 0 CHECK (review_count >= 0),
    review_summary TEXT NOT NULL,
    price_level SMALLINT NOT NULL CHECK (price_level BETWEEN 1 AND 4),
    avg_cost_per_person INTEGER NOT NULL CHECK (avg_cost_per_person >= 0),
    recommended_idle_minutes INTEGER NOT NULL DEFAULT 0,
    is_child_friendly BOOLEAN NOT NULL DEFAULT FALSE,
    child_friendly_notes TEXT,
    tags TEXT[] NOT NULL DEFAULT '{}',
    coordinates GEOGRAPHY(POINT, 4326) NOT NULL,
    google_maps_url TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_places_destination ON places(destination_id);
CREATE INDEX idx_places_coordinates ON places USING GIST(coordinates);
CREATE INDEX idx_places_category ON places(category);
```

### 8.2 Hotel and route catalog

```sql
CREATE TABLE hotels (
    place_id UUID PRIMARY KEY REFERENCES places(id) ON DELETE CASCADE,
    price_per_night INTEGER NOT NULL CHECK (price_per_night >= 0),
    amenities TEXT[] NOT NULL DEFAULT '{}',
    distance_from_center_km NUMERIC(6,2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE hotel_booking_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    hotel_place_id UUID NOT NULL REFERENCES hotels(place_id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    price_per_night INTEGER NOT NULL,
    url TEXT NOT NULL,
    UNIQUE (hotel_place_id, platform)
);

CREATE TABLE hotel_nearby_restaurants (
    hotel_place_id UUID NOT NULL REFERENCES hotels(place_id) ON DELETE CASCADE,
    restaurant_place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    PRIMARY KEY (hotel_place_id, restaurant_place_id)
);

CREATE TABLE routes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
    route_name TEXT NOT NULL,
    mode TEXT NOT NULL CHECK (mode IN ('flight', 'train', 'cab', 'self_drive')),
    road_type TEXT NOT NULL,
    is_scenic BOOLEAN NOT NULL DEFAULT FALSE,
    scenic_highlights TEXT,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    distance_km NUMERIC(8,2) NOT NULL CHECK (distance_km >= 0),
    estimated_toll_cost INTEGER NOT NULL DEFAULT 0,
    estimated_fuel_or_ticket_cost INTEGER NOT NULL DEFAULT 0,
    navigation_deep_link TEXT NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE route_booking_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    platform TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 0),
    url TEXT NOT NULL,
    UNIQUE (route_id, platform)
);
```

### 8.3 Trip and itinerary tables

```sql
CREATE TABLE trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES users(id),
    destination_id UUID NOT NULL REFERENCES destinations(id),
    planning_mode TEXT NOT NULL
        CHECK (planning_mode IN ('discover', 'destination', 'road_trip', 'curated')),
    mood TEXT NOT NULL
        CHECK (mood IN ('relaxed', 'action_packed', 'adventure', 'cultural')),
    traveler_profile TEXT NOT NULL
        CHECK (traveler_profile IN ('solo', 'couple', 'group', 'family_with_child')),
    group_size INTEGER NOT NULL CHECK (group_size BETWEEN 1 AND 15),
    total_budget_inr INTEGER NOT NULL CHECK (total_budget_inr >= 0),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'planned', 'active', 'completed', 'deleted')),
    start_date DATE,
    end_date DATE,
    selected_hotel_place_id UUID REFERENCES hotels(place_id),
    selected_route_id UUID REFERENCES routes(id),
    trip_started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_trips_owner ON trips(owner_id, created_at DESC);
CREATE INDEX idx_trips_status ON trips(status);

CREATE TABLE trip_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    traveler_number INTEGER NOT NULL CHECK (traveler_number > 0),
    display_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member'
        CHECK (role IN ('owner', 'editor', 'viewer')),
    UNIQUE (trip_id, traveler_number),
    UNIQUE (trip_id, user_id)
);

CREATE TABLE destination_itinerary_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    destination_id UUID NOT NULL REFERENCES destinations(id) ON DELETE CASCADE,
    day_number INTEGER NOT NULL CHECK (day_number > 0),
    sequence_order INTEGER NOT NULL CHECK (sequence_order > 0),
    item_type TEXT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    place_id UUID NOT NULL REFERENCES places(id),
    estimated_cost INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    UNIQUE (destination_id, day_number, sequence_order)
);

CREATE TABLE itinerary_item_alternatives (
    destination_itinerary_item_id UUID NOT NULL
        REFERENCES destination_itinerary_items(id) ON DELETE CASCADE,
    alternative_place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
    priority INTEGER NOT NULL DEFAULT 1,
    PRIMARY KEY (destination_itinerary_item_id, alternative_place_id)
);

CREATE TABLE trip_itinerary_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    template_item_id UUID REFERENCES destination_itinerary_items(id),
    day_number INTEGER NOT NULL,
    sequence_order INTEGER NOT NULL,
    item_type TEXT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    place_id UUID NOT NULL REFERENCES places(id),
    original_place_id UUID NOT NULL REFERENCES places(id),
    estimated_cost INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    arrived_at TIMESTAMPTZ,
    departed_at TIMESTAMPTZ,
    UNIQUE (trip_id, day_number, sequence_order)
);

CREATE INDEX idx_trip_itinerary ON trip_itinerary_items(trip_id, day_number, sequence_order);
```

### 8.4 Expense and split tables

```sql
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    amount_inr INTEGER NOT NULL CHECK (amount_inr > 0),
    paid_by_member_id UUID NOT NULL REFERENCES trip_members(id),
    category TEXT NOT NULL
        CHECK (category IN ('stay', 'transport', 'food', 'activity', 'other')),
    split_type TEXT NOT NULL DEFAULT 'equal'
        CHECK (split_type IN ('equal', 'exact')),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE expense_splits (
    expense_id UUID NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES trip_members(id),
    share_inr INTEGER NOT NULL CHECK (share_inr >= 0),
    PRIMARY KEY (expense_id, member_id)
);

CREATE INDEX idx_expenses_trip ON expenses(trip_id, created_at DESC);
```

### 8.5 Progress and sharing tables

```sql
CREATE TABLE trip_progress (
    trip_id UUID PRIMARY KEY REFERENCES trips(id) ON DELETE CASCADE,
    completion_percent SMALLINT NOT NULL DEFAULT 0
        CHECK (completion_percent BETWEEN 0 AND 100),
    current_itinerary_item_id UUID REFERENCES trip_itinerary_items(id),
    last_location_at TIMESTAMPTZ,
    on_time_status TEXT NOT NULL DEFAULT 'not_started'
        CHECK (on_time_status IN (
            'not_started', 'location_needed', 'on_schedule',
            'leave_soon', 'running_late', 'completed'
        )),
    margin_minutes INTEGER,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE location_samples (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    member_id UUID NOT NULL REFERENCES trip_members(id),
    coordinates GEOGRAPHY(POINT, 4326) NOT NULL,
    accuracy_meters NUMERIC(8,2),
    captured_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_location_samples_trip_time
    ON location_samples(trip_id, captured_at DESC);

CREATE TABLE trip_share_links (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 8.6 Suggested constraints and indexes

- Add `ON DELETE CASCADE` for trip-owned records.
- Use `updated_at` triggers or application timestamps.
- Use partial indexes for active trips and active destinations.
- Use a database-level `CHECK` to prevent `end_date < start_date`.
- Use PostGIS spatial indexes for nearest-place queries.
- Use `TIMESTAMPTZ` for all absolute time values.
- Store local schedule times separately from timezone; add `timezone` to destinations/trips when implementing multi-country support.

---

## 9. ER Diagram

```mermaid
erDiagram
    USERS ||--o{ AUTH_SESSIONS : has
    USERS ||--o{ TRIPS : owns
    USERS ||--o{ TRIP_MEMBERS : joins
    DESTINATIONS ||--o{ PLACES : contains
    DESTINATIONS ||--o{ ROUTES : offers
    DESTINATIONS ||--o{ DESTINATION_ITINERARY_ITEMS : templates
    PLACES ||--o{ HOTELS : extends
    HOTELS ||--o{ HOTEL_BOOKING_LINKS : has
    HOTELS ||--o{ HOTEL_NEARBY_RESTAURANTS : has
    ROUTES ||--o{ ROUTE_BOOKING_LINKS : has
    DESTINATION_ITINERARY_ITEMS ||--o{ ITINERARY_ITEM_ALTERNATIVES : has
    TRIPS ||--o{ TRIP_MEMBERS : contains
    TRIPS ||--o{ TRIP_ITINERARY_ITEMS : snapshots
    TRIPS ||--o{ EXPENSES : has
    TRIP_MEMBERS ||--o{ EXPENSE_SPLITS : receives
    EXPENSES ||--o{ EXPENSE_SPLITS : splits
    TRIPS ||--|| TRIP_PROGRESS : tracks
    TRIPS ||--o{ LOCATION_SAMPLES : records
    TRIPS ||--o{ TRIP_SHARE_LINKS : shares
```

---

## 10. Domain Service Rules

### 10.1 Effective traveler count

```text
solo                 -> 1
couple               -> 2
group                -> group_size
family_with_child    -> group_size
```

The frontend should send `traveler_profile` and `group_size`; the backend should calculate `effective_travelers`.

### 10.2 Cost calculation

```text
nights = max(1, ideal_days - 1)
rooms_needed = ceil(effective_travelers / 2)

stay_cost =
    selected_hotel.price_per_night * nights * rooms_needed

transit_base =
    if selected_route.mode == "self_drive":
        fuel_or_ticket_cost + toll_cost
    else:
        (fuel_or_ticket_cost + toll_cost) * effective_travelers

food_cost =
    sum(place.avg_cost_per_person * effective_travelers
        for selected itinerary items of type breakfast/lunch/snack/dinner)

activity_cost =
    sum(place.avg_cost_per_person * effective_travelers
        for selected itinerary items of type activity)

grand_total = stay_cost + transit_base + food_cost + activity_cost
per_person = round(grand_total / effective_travelers)
remaining = total_budget_inr - grand_total
```

The backend should store `cost_snapshot` with `calculated_at` and `calculation_version`. It should not rely on frontend-calculated values.

### 10.3 Expense splitting

For equal split:

```text
share = floor(amount / participant_count)
remainder = amount - share * participant_count
```

Assign the remainder to the payer or use deterministic member order. The API should expose the exact split rows, avoiding floating-point rounding.

Settlement calculation:

```text
net_balance(member) =
    total paid by member - total assigned share for member
```

Positive balance is owed money; negative balance owes money. Generate the minimum or deterministic settlement list.

### 10.4 Trip completion percentage

Current frontend uses:

```text
completion = (now - first_start) / (last_end - first_start)
```

The backend should improve this by calculating based on itinerary item status:

```text
completed_items / total_items * 100
```

For a smoother live percentage, use schedule interpolation only when no arrival/departure events exist.

### 10.5 On-time status

```text
distance_km = PostGIS distance(current_location, next_stop.coordinates)
estimated_travel_minutes = distance_km / conservative_speed_kmh * 60
margin_minutes = scheduled_minutes_until - estimated_travel_minutes

margin < 0       -> running_late
margin < 10      -> leave_soon
otherwise        -> on_schedule
```

The backend should use route geometry in a later phase. The current frontend uses straight-line distance and a conservative speed estimate.

---

## 11. Frontend Integration Plan

### Phase 1: Replace mock catalog

- `MOCK_DESTINATIONS` becomes `GET /destinations`
- `DestinationPreset` response becomes `DestinationDetail`
- `TripPlannerApp` fetches destinations on startup
- Keep fallback mock data only for development/offline mode

### Phase 2: Replace trip state

- `POST /trips` creates the server trip
- `GET /trips/{id}` restores trip state
- `PATCH /trips/{id}` updates setup
- `PUT /hotel-selection` and `PUT /route-selection` persist choices

### Phase 3: Replace itinerary state

- `GET /trips/{id}/itinerary`
- `POST /.../swap`
- `POST /.../restore`
- The frontend should not store a replacement place map as the source of truth

### Phase 4: Auth and history

- Replace localStorage account with `/auth/*`
- Replace mock history with `/trips/history`
- Save current trip via `POST /trips`
- Use `/shared-trips/{token}` for public sharing

### Phase 5: Live progress

- Send location samples to `POST /trips/{id}/location`
- Poll or stream `GET /trips/{id}/progress`
- Use WebSocket/SSE only if live update frequency requires it

---

## 12. Request Flow Sequences

### 12.1 Create trip

```mermaid
sequenceDiagram
    participant U as User
    participant FE as Next.js Client
    participant API as FastAPI
    participant TS as Trip Service
    participant CS as Cost Service
    participant DB as PostgreSQL

    U->>FE: Complete setup
    FE->>API: POST /trips
    API->>API: Validate JWT + request
    API->>TS: create_trip(request)
    TS->>DB: Insert trip + owner membership
    TS->>DB: Copy destination itinerary template
    TS->>DB: Select default hotel and route
    TS->>CS: calculate_cost(trip)
    CS->>DB: Read hotel, route, itinerary
    CS-->>TS: CostBreakdown
    TS->>DB: Save cost snapshot
    TS-->>API: TripRead
    API-->>FE: 201 TripRead
    FE-->>U: Open planning workspace
```

### 12.2 Smart swap

```mermaid
sequenceDiagram
    participant FE as Next.js Client
    participant API as FastAPI
    participant IS as Itinerary Service
    participant DB as PostgreSQL

    FE->>API: POST /itinerary/{item}/swap
    API->>IS: swap_item(trip_id, item_id)
    IS->>DB: Load item + alternatives
    IS->>DB: Update selected place
    IS->>DB: Recalculate trip cost
    IS-->>API: Updated itinerary + cost
    API-->>FE: 200 result
```

### 12.3 Location progress

```mermaid
sequenceDiagram
    participant FE as Browser
    participant API as FastAPI
    participant PS as Progress Service
    participant DB as PostgreSQL/PostGIS

    FE->>API: POST /trips/{id}/location
    API->>PS: record_location()
    PS->>DB: Insert short-lived location sample
    PS->>DB: Load next itinerary stop
    PS->>DB: PostGIS distance calculation
    PS->>DB: Update trip_progress
    PS-->>API: ProgressRead
    API-->>FE: 200 ProgressRead
```

---

## 13. Security and Privacy

- Validate all request schemas with Pydantic.
- Use parameterized SQL through SQLAlchemy.
- Never expose database errors to clients.
- Use CORS allowlist for the frontend domain.
- Apply rate limiting to auth and location endpoints.
- Add a request ID and structured logs.
- Redact email, phone, address, and location from logs.
- Encrypt backups and database connections (`sslmode=require`).
- Rotate secrets and refresh tokens.
- Delete location samples after a retention period or trip completion.
- Require explicit location consent in the UI.
- Do not include location in public share links.
- Use CSRF protection for refresh-cookie flows.
- Add CSP and secure headers at the frontend and API gateway.

---

## 14. Performance and Reliability

### Database

- Use connection pooling.
- Use `SELECT` projections rather than loading full JSON models.
- Add indexes for owner history, trip status, itinerary order, expense order, and location time.
- Use PostGIS `ST_DWithin` and `ST_Distance` for nearest-stop queries.
- Use read replicas only after measured need.

### API

- Cache destination catalog responses in Redis/CDN.
- Use ETags or `Cache-Control` for public destination data.
- Use DB transactions for trip creation and cost recalculation.
- Use optimistic locking (`updated_at` or version) for concurrent trip edits.
- Ensure all mutation endpoints are idempotent where appropriate.

### Observability

- Metrics: request latency, error rate, DB pool saturation, auth failures
- Tracing: request ID propagated across API and DB
- Alerts: 5xx rate, slow queries, location ingestion failure
- Audit logs: trip deletion, share-link creation/revocation, permission changes

---

## 15. Testing Strategy

### Unit tests

- Traveler count calculation
- Cost calculation
- Expense split rounding
- Settlement generation
- Completion percentage
- On-time status

### Integration tests

- Signup/login and Google identity linking
- Trip creation and default selections
- Smart swap and restore
- Hotel/route selection and cost recalculation
- Expense CRUD and authorization
- Location ingestion and progress calculation
- Public share redaction

### Database tests

- PostGIS distance queries
- Constraint violations
- Cascading deletion
- Index usage for trip history and location queries

### Contract tests

- OpenAPI schema matches frontend TypeScript types
- API response aliases match `camelCase` frontend fields
- Error envelope consistency

---

## 16. Migration from Current Mock Frontend

The current frontend can be migrated incrementally:

1. Keep `MOCK_DESTINATIONS` as a development fallback.
2. Introduce an API adapter that maps backend snake_case responses to existing frontend types.
3. Add `GET /destinations` and render destination cards from it.
4. Add `POST /trips` and persist setup.
5. Replace `swappedPlaces` with server trip itinerary calls.
6. Replace localStorage account/history with auth and trip-history APIs.
7. Replace browser-only expense state with expense endpoints.
8. Send location samples to the progress endpoint.
9. Remove mock fallback once backend parity is verified.

The frontend should keep a single API adapter, rather than adding fetch logic to individual UI components.

---

## 17. Open Decisions Before Implementation

The following decisions should be confirmed before coding:

1. Will Google OAuth use Authorization Code Flow with PKCE?
2. Will trip history be private-only or support shared trip members?
3. Is location history retained for 24 hours, until trip completion, or deleted immediately?
4. Is a trip itinerary template immutable or editable by users?
5. Should expense split support exact shares in the first release?
6. Should public share links expose itinerary and expenditure?
7. Is PostgreSQL the only source of truth, or is Redis needed for progress caching?
8. What timezone and date model is required for multi-day trips?

Once these decisions are resolved, the implementation can begin with Alembic migrations, Pydantic schemas, and the first vertical slice: authentication + create/read trip.
