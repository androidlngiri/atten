# 04 — Attendance Flow, Dynamic QR & Security

## 1. Threat model
सम्भावित दुरुपयोग:
- QR को फोटो/स्क्रिनसट अर्को व्यक्तिलाई पठाउने।
- पुरानो QR पुनःप्रयोग।
- कार्यालय बाहिरबाट QR scan गर्ने।
- GPS spoofing वा browser location manipulation।
- कर्मचारीले अर्को कर्मचारीको account प्रयोग गर्ने।
- Kiosk device compromise।
- API replay, brute force वा duplicate submission।
- Admin बाट अनधिकृत attendance edit।

## 2. Dynamic QR design
- QR मा कर्मचारीको नाम, फोन, password वा व्यक्तिगत डेटा नराख्ने।
- Server-generated cryptographically random token वा signed opaque token प्रयोग गर्ने।
- प्रारम्भिक TTL 30 seconds; tenant policy अनुसार 15–60 seconds।
- Token tenant, location, kiosk device, issued_at र expires_at सँग बाँधिएको हुनुपर्छ।
- Server-side signature/MAC validation।
- Token expiry पछि reject।
- Revoked kiosk बाट आएको token reject।
- Token brute force असम्भव हुने पर्याप्त entropy।
- QR refresh server response बाट; client-side clock लाई आधार नबनाउने।
- Display ले QR सहित countdown देखाउन सक्छ, तर countdown authoritative होइन।

### Replay policy
सिफारिस: QR challenge छोटो अवधिको हुन्छ। एउटै QR बाट धेरै कर्मचारीले हाजिरी गर्नुपर्ने भएकाले QR token लाई पहिलो कर्मचारीले प्रयोग गरेपछि पूर्ण रूपमा consume नगर्नुहोस्। यसको सट्टा:
- token valid window भित्र धेरै कर्मचारीले प्रयोग गर्न सक्ने;
- प्रत्येक कर्मचारी + event type + challenge combination का duplicate रोक्ने;
- प्रत्येक attendance request मा unique idempotency key;
- QR expiry पछि नयाँ challenge।
यदि single-use चाहियो भने साझा display QR को उद्देश्यसँग नमिल्न सक्छ।

## 3. Geofence validation
- प्रत्येक WorkLocation मा latitude/longitude र radius meters।
- GPS coordinate browser Geolocation API बाट HTTPS मा माग्ने।
- `accuracy` value पनि अनिवार्य रूपमा पठाउने।
- Backend मा Haversine distance गणना।
- Attendance स्वीकार गर्न:
  1. QR valid;
  2. employee active;
  3. assigned location/shift अनुमति;
  4. reported distance geofence radius भित्र;
  5. location accuracy tenant threshold भित्र;
  6. request time policy window भित्र।
- प्रारम्भिक सुझाव radius 50–100m; वास्तविक स्थलमा परीक्षणपछि संस्था admin ले निर्धारण गर्ने।
- Accuracy खराब हुँदा “हाजिरी असफल” मात्र नभनी location पुनःप्राप्त गर्न निर्देशन दिने।
- Location permission नदिए attendance रोक्ने; admin-approved exception workflow अलग राख्ने।

### GPS limitation
Browser GPS पूर्ण रूपमा trusted proof होइन। VPN ले GPS बदल्दैन, तर mock-location tools वा modified devices ले location spoof गर्न सक्छन्। Web app बाट spoofing शतप्रतिशत रोक्न सकिँदैन। त्यसैले:
- GPS + short-lived QR + registered device + rate limits + anomaly detection;
- असामान्य दूरी/वेग/बारम्बार फरक device संकेत;
- admin review queue;
- high-security ग्राहकका लागि पछि native app/device attestation वा अतिरिक्त verification।

## 4. Device binding
- कर्मचारीले पहिलो login गर्दा device registration गर्न सक्ने।
- संस्था policy अनुसार प्रति कर्मचारी device limit (उदाहरण: 1 वा 2)।
- नयाँ device जोड्दा OTP वा admin approval।
- Device fingerprint लाई एक्लो सुरक्षा प्रमाण नमान्ने; browser identifiers परिवर्तन हुन सक्छन्।
- हराएको/बदलिएको device admin ले revoke गर्न सक्ने।
- Kiosk device employee device भन्दा अलग credential र role मा चल्ने।

## 5. IN/OUT logic
- कर्मचारीले हरेक पटक IN वा OUT स्पष्ट छान्नुपर्छ।
- एउटै दिनमा वैध sequence: IN → OUT → IN → OUT; policy ले अनुमति दिएको खण्डमा मात्र।
- लगातार IN वा लगातार OUT लाई default रूपमा रोक्ने वा review मा पठाउने।
- एउटै कर्मचारीको एउटै location मा duplicate submission रोक्ने।
- Overnight shift लाई shift date logic अनुसार मिलाउने।
- पहिलो IN र अन्तिम OUT बाट काम समय निकाल्ने; break deduction policy configurable।
- Punch हराएको अवस्थामा स्वतः काल्पनिक OUT नबनाउने; incomplete status देखाउने।

## 6. Server validation pseudocode
1. Authenticate employee session.
2. Resolve tenant from authenticated membership.
3. Validate CSRF/origin where applicable.
4. Validate request schema and rate limit.
5. Load QR challenge by opaque token reference.
6. Verify tenant, location, kiosk status, signature, issued/expiry time.
7. Load employee and effective shift/location assignment.
8. Validate event sequence and attendance window.
9. Validate latitude/longitude ranges and accuracy.
10. Calculate server-side distance to assigned work location.
11. Evaluate policy and risk flags.
12. In transaction, enforce idempotency and insert event.
13. Write audit/security event.
14. Return server timestamp and receipt.

## 7. Location privacy
- Attendance का लागि आवश्यक location मात्र capture गर्ने।
- निरन्तर background tracking नगर्ने।
- असफल scan का location पनि default रूपमा स्थायी रूपमा नराख्ने; abuse investigation का लागि राख्नुपरे स्पष्ट retention policy बनाउने।
- कर्मचारीलाई कुन location data कहिले संकलन हुन्छ भन्ने जानकारी दिने।
- Role-based access र retention controls।
