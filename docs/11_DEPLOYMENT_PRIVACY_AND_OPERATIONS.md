# 11 — Deployment, Privacy & Operations

## 1. Deployment checklist
- Production HTTPS।
- Secure cookies: HttpOnly, Secure, SameSite appropriate।
- Secrets managed through hosting secret manager/environment.
- Database private network access जहाँ सम्भव।
- Automated database backups।
- Restore test।
- Error monitoring र uptime monitoring।
- Rate limiting/WAF।
- Email/SMS/WhatsApp provider configuration।
- Production seed/demo accounts disable।
- Database migration reviewed before release।

## 2. Privacy
- आवश्यकभन्दा बढी व्यक्तिगत डेटा नलिने।
- Continuous employee tracking नगर्ने।
- Location केवल attendance action को समयमा माग्ने।
- Data access role-based।
- Retention अवधि संस्था र लागू कानून/नियामक आवश्यकताअनुसार निर्धारण गर्ने।
- कर्मचारीलाई privacy notice उपलब्ध गराउने।
- Account termination पछि retention/deletion policy लागू गर्ने।
- Legal review बिना “कानून पूर्ण रूपमा पालना भएको” दाबी नगर्ने।

## 3. Security operations
- Admin MFA सिफारिस।
- Password/OTP brute force protection।
- Session revoke।
- Kiosk credential rotate।
- Suspicious attendance alert।
- Dependency/security updates।
- Incident response runbook।
- Audit log monitoring।

## 4. SaaS operations
- Tenant create/suspend/reactivate।
- Plan limits: employees, locations, admins, retention, exports।
- Trial period र billing पछि।
- Subscription overdue policy।
- Tenant data export/termination workflow।
- Customer support access audited र time-limited।

## 5. Nepal-specific considerations
- Default timezone Asia/Kathmandu।
- Nepali date display वैकल्पिक; database timestamp UTC।
- संस्था/कर्मचारी डेटा, श्रमसम्बन्धी अभिलेख र गोपनीयता सम्बन्धी लागू नेपाली कानूनको छुट्टै कानुनी समीक्षा आवश्यक।
- WhatsApp/SMS provider उपलब्धता, शुल्क र template approval deployment अघि पुष्टि गर्नुपर्ने।
