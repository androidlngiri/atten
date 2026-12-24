# 07 — Roles, Permissions & Audit

## 1. Role-based access
Role नाम उदाहरण हुन्; permission matrix बाट अधिकार नियन्त्रण गर्नुहोस्।

| Permission | Super Admin | Org Owner | HR | Branch Manager | Employee | Kiosk |
|---|---:|---:|---:|---:|---:|---:|
| Manage tenants | Yes | No | No | No | No | No |
| Manage org settings | No | Yes | Limited | No | No | No |
| Manage employees | No | Yes | Yes | Scoped | No | No |
| Manage shifts | No | Yes | Yes | Scoped | No | No |
| View all attendance | No | Yes | Yes | Scoped | Own | No |
| Request correction | No | No | No | No | Own | No |
| Approve correction | No | Yes | Yes | Scoped | No | No |
| Generate QR | No | No | No | No | No | Own kiosk |
| View audit log | Platform only | Yes | Limited | Scoped | No | No |

## 1.1 Super admin in the app (current build)
- `users.is_super_admin = 1` marks a platform owner. The account has no tenant membership.
- On start the app creates one from `SUPER_ADMIN_PHONE` (default `+9779800000001`) if it is missing.
- Sign-in with that phone opens `/superadmin`: a list of organizations with employee, member and punch counts.
- From there the owner can create an organization with its first org admin phone, suspend or reactivate one, and open one (`/admin`).
- Opening an organization keeps `role = super_admin` and sets the session tenant. The back link “All organizations” returns to the platform page.
- A suspended organization blocks sign-in for all its people. The super admin stays able to reactivate it.
- Every `/api/superadmin/*` route answers 403 for any other role.

## 2. Least privilege
- Default deny।
- कर्मचारीले आफ्नो tenant र आफ्नै record मात्र।
- Branch Manager ले assigned branch/location मात्र।
- Super Admin ले platform operations मात्र; ग्राहकको HR data सामान्यतया नहेर्ने।
- Support access आवश्यक भए time-limited, reason-required, audited break-glass workflow।

## 3. Audit events
- Login success/failure
- OTP sent/verified/failed
- Invitation created/revoked/used
- Employee create/update/deactivate
- Shift/policy/location change
- Kiosk register/revoke
- QR challenge issue/failure
- Attendance accepted/rejected
- Correction request/review
- Report export
- Role/permission changes
- Subscription changes

Audit log append-only व्यवहारमा राख्नुहोस्। सामान्य admin ले audit record edit/delete गर्न नपाउने।
