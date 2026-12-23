# 05 — Employee Onboarding, OTP & Notifications

## 1. Invitation lifecycle
- Admin कर्मचारी record बनाउँछ।
- Server high-entropy random invitation token बनाउँछ।
- Database मा token hash मात्र राख्ने।
- Link मा raw token पठाउने; token one-time र expiry सहित।
- सिफारिस expiry: 48 hours, configurable।
- Admin ले invitation revoke/resend गर्न सक्ने।
- सफल OTP verification र activation पछि invitation consumed।
- Reused/expired token reject।

## 2. OTP rules
- OTP कम्तीमा 6 digits; cryptographically secure random।
- Validity 5 minutes (configurable)।
- प्रति challenge सीमित attempts (उदाहरण 5)।
- फोन नम्बर/IP/device अनुसार send cooldown र daily limits।
- OTP hash गरेर राख्ने; plaintext log नगर्ने।
- OTP verification endpoint rate-limited।
- OTP success पछि challenge consumed।
- OTP response ले account enumeration नगर्ने।

## 3. WhatsApp delivery
Notification provider abstraction बनाउनुहोस्:
- WhatsApp Business Platform/BSP
- SMS provider
- Email provider
- Development console/mock provider

WhatsApp provider configure नभएसम्म admin लाई secure invitation URL copy/share गर्ने विकल्प दिनुहोस्। Automated WhatsApp sending उपलब्ध भएको झूटो UI नबनाउनुहोस्।

Template message उदाहरण:
“लालटिन बहुउद्देश्यीय सहकारी संस्थाको Atten कर्मचारी हाजिरी प्रणालीमा आफ्नो खाता सक्रिय गर्न यो सुरक्षित लिंक खोल्नुहोस्: {invitation_link} । यो लिंक {expiry} सम्म मात्र मान्य हुनेछ। OTP कसैलाई नदिनुहोस्।”

## 4. Dashboard access
- Onboarding link स्थायी dashboard URL होइन।
- सफल onboarding पछि कर्मचारीले सुरक्षित session वा सामान्य login बाट dashboard खोल्ने।
- Session expire/revoke गर्न मिल्ने।
- Passwordless OTP login वा passkey भविष्यमा थप्न सकिने।
- Account deactivate हुँदा active sessions revoke गर्ने।
