# 09 — API Contracts & Validation Checklist

API path उदाहरण हुन्; final route naming consistent राख्नुहोस्। API versioning `/api/v1` सिफारिस।

## Authentication
- POST `/auth/login`
- POST `/auth/otp/request`
- POST `/auth/otp/verify`
- POST `/auth/logout`
- GET `/auth/session`

## Onboarding
- POST `/employees/{id}/invitation`
- GET `/onboarding/{token}` (token validation only; no sensitive data leakage)
- POST `/onboarding/{token}/verify-otp`
- POST `/onboarding/{token}/activate`

## Kiosk & QR
- POST `/kiosks/pair`
- POST `/kiosks/heartbeat`
- POST `/kiosks/qr-challenges`
- POST `/kiosks/revoke`
- GET `/kiosks`

## Attendance
- POST `/attendance/validate` (optional preflight; must not create event)
- POST `/attendance/events`
- GET `/attendance/me`
- GET `/attendance/register`
- POST `/attendance/adjustment-requests`
- POST `/attendance/adjustment-requests/{id}/review`

## Admin
- CRUD branches, locations, employees, shifts, policies, departments
- GET reports endpoints
- GET/POST tenant settings

## Validation
- Schema validation on every request.
- Authenticated tenant membership.
- Permission and resource scope.
- Rate limits.
- CSRF/origin protection for cookie sessions.
- Idempotency for attendance writes.
- Strict date/time parsing.
- Latitude [-90,90], longitude [-180,180].
- Accuracy positive and below policy maximum.
- QR expiry/signature/location binding.
- Duplicate event sequence.
- Safe error responses without leaking internal details.
- All writes transactionally consistent.
