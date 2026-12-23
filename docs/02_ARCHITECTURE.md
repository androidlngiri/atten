# 02 — Technical Architecture

## 1. सिफारिस गरिएको architecture
MVP का लागि modular monolith प्रयोग गर्नुहोस्। सुरुमै microservices नबनाउनुहोस्। API, background jobs र domain modules स्पष्ट छुट्याउनुहोस् ताकि भविष्यमा आवश्यक परे अलग गर्न सकियोस्।

## 2. प्रस्तावित stack
यो प्रस्ताव हो, बाध्यकारी होइन। Agent ले repository मा पहिलेबाट भएको stack भेटेमा कारणसहित मिलाउनुहोस्।
- Frontend: Next.js + TypeScript
- UI: Tailwind CSS + accessible component library
- Backend: Next.js server routes वा छुट्टै typed API layer
- Database: PostgreSQL
- ORM: Prisma वा Drizzle (एउटा मात्र छान्ने)
- Authentication: secure server-side session; established auth library
- QR: cryptographically secure token generation र QR rendering library
- Background jobs: PostgreSQL-backed queue वा managed queue
- File storage: S3-compatible storage (आवश्यक परे)
- Hosting: managed app hosting + managed PostgreSQL
- Monitoring: structured logs, error tracking, uptime checks

कुनै पनि provider वा framework रोज्दा cost, data location, lock-in र Nepal बाट access परीक्षण गर्नुहोस्।

## 3. Domain modules
- identity-auth
- tenants-organizations
- branches-locations
- employees
- shifts-schedules
- kiosk-devices
- dynamic-qr
- attendance
- geolocation-risk
- approvals-adjustments
- reports-exports
- notifications
- subscriptions-billing
- audit-compliance
- platform-admin

## 4. Request flow
### QR display
Display browser → authenticated kiosk session → request QR challenge → server creates short-lived token → display renders QR → refresh on expiry.

### Attendance
Employee browser → authenticated employee session → scan QR → select IN/OUT → send token + location + accuracy + client metadata → backend validates tenant/location/device/token/time/geofence/policy → create immutable attendance event → return receipt.

## 5. Security boundaries
- Browser केवल untrusted client हो।
- QR display device को kiosk credential बाट authenticate गर्नुहोस्।
- Employee session र kiosk session अलग राख्नुहोस्।
- Kiosk credential rotate/revoke गर्न मिल्ने।
- Tenant ID client बाट आए पनि backend ले session र resource ownership बाट tenant निर्धारण/जाँच गर्नुपर्छ।
- Database मा tenant_id भएका table मा query scope अनिवार्य।
- सम्भव भए PostgreSQL Row-Level Security थप सुरक्षा तहका रूपमा प्रयोग गर्नुहोस्।
- Admin permission प्रत्येक endpoint मा server-side जाँच।
- QR token single-use वा tightly controlled reuse policy सहित हुनुपर्छ।

## 6. Environment separation
- local development
- automated test
- staging
- production

प्रत्येकमा अलग database, secret र callback URL। Production database लाई development test मा प्रयोग नगर्नुहोस्।

## 7. Reliability
- Attendance write transaction atomic हुनुपर्छ।
- duplicate request रोक्न idempotency key।
- server time नै authoritative।
- QR generation वा attendance service असफल हुँदा स्पष्ट error; fake success नदेखाउने।
- Database backup schedule र restore drill।
- Critical events का लागि monitoring/alerting।
