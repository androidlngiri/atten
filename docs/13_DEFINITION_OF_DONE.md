# 13 — Definition of Done & Code Quality

Feature complete भन्नका लागि:
- User story र acceptance criteria पूरा।
- Backend authorization लागू।
- Tenant isolation परीक्षण।
- Input validation र safe error handling।
- Loading/empty/error/success UI states।
- Mobile responsive।
- Unit/integration tests।
- आवश्यक भए end-to-end test।
- Database migration reversible/controlled।
- Audit event जहाँ आवश्यक।
- Documentation अद्यावधिक।
- No secrets in repository।
- Lint/typecheck/build सफल।
- Known limitations स्पष्ट लेखिएको।

## Code conventions
- TypeScript strict mode।
- Domain logic UI component भित्र नराख्ने।
- Shared validation schemas।
- Centralized authorization helpers।
- Centralized time/date utilities।
- Database transaction for multi-step writes।
- Avoid `any`; justify exceptions।
- No silent catch blocks।
- No fake/demo data in production paths।
- Avoid premature microservices and unnecessary abstractions।

## Delivery note after each phase
1. Implemented
2. Files changed
3. Database migrations
4. Tests run and results
5. Manual test instructions
6. Known limitations
7. Next phase recommendation
