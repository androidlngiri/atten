# 03 — Data Model (Conceptual)

सबै tenant-owned tables मा `tenant_id` राख्नुहोस्। UUID primary key सिफारिस। Created/updated timestamps UTC मा राख्नुहोस्।

## मुख्य entities

### Tenant
- id
- legal_name
- display_name
- slug
- status: trial/active/suspended/cancelled
- timezone (default Asia/Kathmandu)
- subscription_plan_id
- created_at

### User
- id
- phone_e164
- email (nullable)
- auth identity fields
- status
एक व्यक्ति एकभन्दा बढी tenant मा फरक membership राख्न सक्ने डिजाइन गर्नुहोस्।

### TenantMembership
- id
- tenant_id
- user_id
- employee_id (nullable)
- role
- status
- invited_at
- activated_at

### Branch
- id, tenant_id, name, code, address, status

### WorkLocation
- id, tenant_id, branch_id
- name, type (office/shop/warehouse/other)
- latitude, longitude
- geofence_radius_m
- max_allowed_accuracy_m
- status

### Department
- id, tenant_id, name, code

### Employee
- id, tenant_id, employee_code
- user_id (nullable until onboarding)
- full_name, phone
- branch_id, department_id
- designation
- employment_status
- joined_on, left_on

### Shift
- id, tenant_id, name
- start_time, end_time
- grace_minutes
- late_after_minutes
- early_departure_minutes
- break configuration
- overnight flag

### EmployeeShiftAssignment
- id, tenant_id, employee_id, shift_id
- work_location_id
- effective_from, effective_to
- weekdays / schedule rule

### AttendancePolicy
- id, tenant_id, work_location_id (nullable for tenant default)
- qr_ttl_seconds
- geofence enforcement
- allowed accuracy
- duplicate punch rules
- late/early calculation rules
- allowed attendance window
- active flag

### KioskDevice
- id, tenant_id, work_location_id
- device_name
- credential_hash (never store raw secret)
- status: pending/active/revoked
- last_seen_at
- last_ip (if appropriate)
- created_at

### QRChallenge
- id, tenant_id, work_location_id, kiosk_device_id
- token_hash or jti
- issued_at, expires_at
- consumed_at (if single-use)
- status
Raw token should not be stored in plaintext where avoidable.

### AttendanceEvent
- id, tenant_id, employee_id, work_location_id
- event_type: IN/OUT
- server_recorded_at
- qr_challenge_id
- latitude, longitude
- location_accuracy_m
- validation_status
- idempotency_key
- source (employee_web/kiosk/admin_adjustment)
- risk_flags JSON
- created_at

### AttendanceAdjustmentRequest
- id, tenant_id, employee_id
- target_date
- requested_event_type
- requested_time
- reason
- status: pending/approved/rejected
- reviewed_by, reviewed_at, review_note

### AttendanceAdjustment
- id, tenant_id, employee_id
- original_event_id (nullable)
- adjusted_event_data
- reason
- approved_by
- created_at

### Invitation / OTP
- Invitation: tenant_id, employee_id, token_hash, expires_at, used_at, status
- OTPChallenge: user/contact, purpose, code_hash, expires_at, attempts, consumed_at
Never store OTP plaintext. Rate-limit sending and verification.

### AuditLog
- id, tenant_id (nullable for platform actions)
- actor_user_id
- action, entity_type, entity_id
- before_snapshot, after_snapshot (sensitive fields redacted)
- ip, user_agent
- created_at

### Subscription
- plan, tenant subscription, invoice/payment records (later if MVP excludes billing).

## Constraints and indexes
- Unique `(tenant_id, employee_code)`.
- Unique active membership where applicable.
- Index attendance `(tenant_id, employee_id, server_recorded_at)`.
- Index attendance `(tenant_id, work_location_id, server_recorded_at)`.
- Unique idempotency key per tenant/user operation.
- Foreign keys must include tenant-consistency checks where feasible.
- Do not permit cross-tenant foreign key references.
