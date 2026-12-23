# 10 — Testing & Acceptance Criteria

## 1. Tenant isolation tests
- Tenant A cannot fetch Tenant B employee by ID.
- Tenant A cannot export Tenant B attendance.
- Cross-tenant foreign key assignment fails.
- Background jobs preserve tenant scope.
- File/report URLs cannot be guessed and accessed across tenants.

## 2. QR tests
- Valid current QR accepted.
- Expired QR rejected.
- Tampered token rejected.
- Wrong tenant/location QR rejected.
- Revoked kiosk QR rejected.
- QR refresh works without page reload.
- Screenshot reused after expiry rejected.
- Multiple employees can use valid QR within its TTL, subject to duplicate policy.

## 3. Geofence tests
- Inside radius and acceptable accuracy accepted.
- Outside radius rejected.
- Poor accuracy rejected with useful guidance.
- Missing location permission rejected.
- Invalid coordinate rejected.
- Boundary behavior documented and tested.
- Haversine calculation verified with known test points.

## 4. Attendance tests
- IN then OUT accepted.
- Duplicate IN rejected or flagged.
- OUT without IN handled per policy.
- Multiple shifts and overnight shifts work.
- Client clock manipulation does not change server timestamp.
- Retry after network delay does not create duplicate event.
- Incomplete attendance visible in reports.

## 5. Onboarding tests
- Valid invitation and OTP activates account.
- Expired/revoked/used link rejected.
- OTP expiry, attempts and rate limits enforced.
- OTP is not logged or stored plaintext.
- Resend cooldown enforced.

## 6. Admin & audit tests
- Unauthorized correction approval rejected.
- Every correction decision audited.
- Role changes audited.
- Deactivated employee cannot punch.
- Kiosk revoke takes effect immediately.

## 7. MVP acceptance
MVP स्वीकृत मान्न:
- Admin ले संस्था, शाखा, location, shift र कर्मचारी बनाउन सक्छ।
- कर्मचारीले invitation link र OTP बाट account activate गर्न सक्छ।
- आधिकारिक kiosk ले dynamic QR देखाउँछ।
- कर्मचारीले location permission सहित QR scan गरी IN/OUT गर्न सक्छ।
- Backend ले QR, location, employee, shift र duplicate checks गर्छ।
- Admin ले live attendance र monthly report हेर्न/export गर्न सक्छ।
- Correction workflow र audit log काम गर्छ।
- Mobile र desktop दुवैमा मुख्य flow चल्छ।
- सबै critical tests पास हुन्छन्।
