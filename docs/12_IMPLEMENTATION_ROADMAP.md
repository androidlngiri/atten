# 12 — Implementation Roadmap

## Phase 0: Repository inspection & decisions
- Existing project files, package manager र framework जाँच।
- `docs` कागजात पढेर architecture decision record बनाउने।
- Stack र deployment प्रस्ताव confirm।
- `.env.example`, lint, formatting, test setup।

## Phase 1: Foundation
- Database schema/migrations
- Tenant-aware auth
- Tenant membership and RBAC
- Organization settings
- Branch, work location, department CRUD
- Seed: Laltin demo tenant, Dipnagar, Murgiya, Cooperative Shop

## Phase 2: Employee & onboarding
- Employee CRUD
- Invitation token
- OTP provider abstraction + development mock
- WhatsApp share link
- Employee dashboard and session

## Phase 3: Shift & policy
- Shift CRUD
- Location-specific schedule
- Employee assignment
- Attendance policy
- Holiday/exception basics

## Phase 4: Kiosk & dynamic QR
- Kiosk pairing
- Kiosk authentication
- QR challenge issuance
- QR refresh display
- Heartbeat/status and revoke

## Phase 5: Attendance
- Employee QR scanner
- Geolocation capture
- IN/OUT confirmation
- Server validation
- Event transaction/idempotency
- Employee attendance history

## Phase 6: Admin operations
- Live attendance dashboard
- Daily/monthly register
- Correction workflow
- Audit log
- CSV export

## Phase 7: Hardening
- Security tests
- Tenant isolation tests
- QR replay and geofence tests
- Performance tests
- Backup/restore
- Error handling and accessibility

## Phase 8: Pilot at Laltin
- दिपनगर, मुर्गिया र पसलमा वास्तविक location coordinate मापन।
- प्रत्येक स्थानको radius परीक्षण।
- कार्यालय र पसलका वास्तविक shift configuration।
- सीमित कर्मचारीबाट pilot।
- कागजी र डिजिटल हाजिरी केही समय parallel चलाएर तुलना।
- कर्मचारी feedback र GPS accuracy समस्या समाधान।
- त्यसपछि पूर्ण rollout।

## Agent execution discipline
- एक पटकमा एउटा phase पूरा गर्नुहोस्।
- प्रत्येक phase को अन्त्यमा changed files, migration, tests, known issues र next steps लेख्नुहोस्।
- User approval बिना production deployment वा paid provider activation नगर्नुहोस्।
