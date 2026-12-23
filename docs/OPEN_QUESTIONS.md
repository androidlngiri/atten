# Open Questions & Decisions Log

Agent ले code मा महत्वपूर्ण अनुमान गर्नुअघि यहाँ निर्णय माग्नुहोस् वा प्रस्ताव राख्नुहोस्।

## प्रारम्भिक प्रस्तावित निर्णय
1. Product: Multi-tenant SaaS।
2. UI: नेपाली प्राथमिक, English-ready।
3. Timezone: Asia/Kathmandu।
4. QR TTL: प्रारम्भिक 30 seconds, configurable।
5. Geofence radius: प्रत्येक location मा configurable; pilot मा 50–100m बाट परीक्षण।
6. Attendance device: कर्मचारीको आफ्नै smartphone browser बाट scan; kiosk छुट्टै आधिकारिक display।
7. WhatsApp: सुरुमा shareable invitation link; automated delivery official provider जोडिएपछि।
8. OTP: provider abstraction; development मा mock provider मात्र।
9. Location: scan गर्दा मात्र; background tracking होइन।
10. Attendance records: immutable event + audited adjustments।

## निर्णय आवश्यक
- कर्मचारी login: OTP-only, password + OTP, वा passkey?
- एक कर्मचारीले कति personal devices register गर्न पाउने?
- संस्था subscription billing MVP मै चाहिन्छ कि pilot पछि?
- Excel export मात्र पर्याप्त कि PDF पनि MVP मा?
- Nepali date (वि.सं.) अनिवार्य हो कि Gregorian मिति पनि देखाउने?
- छुट्टी/बिदा व्यवस्थापन MVP मा कति आवश्यक?
- GPS accuracy threshold कति राख्ने? स्थल परीक्षणपछि तय गर्नुहोस्।
- Kiosk display का लागि dedicated Android phone/tablet वा office computer?
- WhatsApp Business provider र अनुमानित budget पुष्टि गर्ने।
- कर्मचारीले आफ्नै device प्रयोग नगरेमा loan/attendance kiosk विकल्प चाहिन्छ कि?

## निर्णय लेख्ने ढाँचा
- Date:
- Decision:
- Reason:
- Impact:
- Approved by:
