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
