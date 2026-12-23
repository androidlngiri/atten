# 01 — Product Requirements Document (PRD)

## 1. उत्पादन परिचय
**नाम:** Atten  
**प्रकार:** Multi-tenant SaaS Attendance & Workforce Time Management  
**मुख्य उद्देश्य:** कागजी हाजिरी रजिस्टरलाई सुरक्षित, प्रमाणित र व्यवस्थापन गर्न सजिलो डिजिटल हाजिरी प्रणालीले प्रतिस्थापन गर्नु।

## 2. प्रयोगकर्ता वर्ग
- SaaS Super Admin: सबै ग्राहक संस्था, subscription र platform configuration व्यवस्थापन।
- Organization Owner/Admin: आफ्नो संस्था, शाखा, कर्मचारी, नियम र रिपोर्ट व्यवस्थापन।
- HR/Attendance Manager: कर्मचारी तथा हाजिरी समीक्षा, correction request स्वीकृति।
- Branch/Location Manager: आफ्नो अधिकार क्षेत्रभित्रका कर्मचारी र हाजिरी हेर्ने।
- Employee: आफ्नो प्रोफाइल, हाजिरी, समय विवरण र अनुरोध हेर्ने।
- Display/Kiosk Operator: आधिकारिक QR display device चलाउने; कर्मचारी डेटा परिवर्तन गर्न नपाउने।

## 3. मुख्य कार्यक्षमता

### 3.1 संस्था दर्ता र अलगाव
- प्रत्येक ग्राहक संस्था छुट्टै tenant हुनेछ।
- संस्था सिर्जना गर्दा unique tenant identifier र प्रारम्भिक admin account बनाउने।
- संस्थामा धेरै branch, work location, department, shift र attendance policy हुन सक्ने।
- Tenant A ले Tenant B को कुनै पनि डेटा/API/file access गर्न नपाउने।
- संस्था सक्रिय, trial, suspended वा cancelled अवस्थामा हुन सक्ने।

### 3.2 कर्मचारी दर्ता र WhatsApp onboarding
1. Admin ले कर्मचारीको नाम, कर्मचारी कोड, मोबाइल नम्बर, शाखा, विभाग, पद र लागू हुने shift राखेर निमन्त्रणा पठाउने।
2. प्रणालीले सुरक्षित, एकपटक प्रयोग गर्न मिल्ने onboarding link बनाउने।
3. Admin ले link WhatsApp बाट पठाउने। पहिलो संस्करणमा copy/share link सुविधा राख्न सकिन्छ।
4. कर्मचारीले link खोलेर OTP verification पूरा गर्ने।
5. OTP सफल भएपछि कर्मचारीले आफ्नो login credential/secure session स्थापना गर्ने।
6. कर्मचारीले सोही सुरक्षित link वा सामान्य login URL बाट dashboard खोल्न सक्ने; onboarding token भने एकपटक मात्र प्रयोग हुने र expire हुने।
7. कर्मचारीले आफ्नो विवरण पुष्टि गर्ने; आवश्यक परे admin approval पछि account सक्रिय हुने।

**महत्त्वपूर्ण:** WhatsApp बाट OTP पठाउन WhatsApp Business Platform वा आधिकारिक BSP provider चाहिन्छ। साधारण WhatsApp personal account बाट automated OTP पठाउने भनेर डिजाइन नगर्नुहोस्। SMS OTP वा email OTP fallback provider interface राख्नुहोस्। Provider र खर्च ग्राहकअनुसार फरक हुन सक्छ।

### 3.3 आधिकारिक QR Display
- प्रत्येक work location मा एक वा धेरै registered display/kiosk device राख्न सकिने।
- Display device admin ले activation code बाट register गर्ने।
- Display ले backend बाट छोटो अवधिको signed dynamic QR token माग्ने।
- QR स्वतः refresh हुने; प्रारम्भिक प्रस्ताव 30 सेकेन्ड, configurable 15–60 सेकेन्ड।
- QR मा कर्मचारीको व्यक्तिगत डेटा नराख्ने।
- QR मा केवल opaque, short-lived token वा signed reference राख्ने।
- QR को फोटो/स्क्रिनसट अरूलाई पठाए पनि expiry र location validation का कारण पुनःप्रयोग कठिन हुनुपर्ने।
- Display को status, last heartbeat, assigned location र last token issuance admin ले हेर्न सक्ने।

### 3.4 कर्मचारी हाजिरी प्रक्रिया
1. कर्मचारी आफ्नो dashboard/app खोल्छ।
2. प्रणालीले आवश्यक camera र location permission माग्छ।
3. कर्मचारीले आधिकारिक QR scan गर्छ।
4. कर्मचारीले “आएको (IN)” वा “गएको (OUT)” छनोट गर्छ।
5. प्रणालीले GPS location, accuracy, geofence, QR validity, account status, device/risk checks जाँच्छ।
6. Backend ले server timestamp सहित attendance event दर्ता गर्छ।
7. सफल/असफल नतिजा स्पष्ट देखाउँछ।
8. कर्मचारीले सो दिनको attendance timeline हेर्न सक्छ।

हाजिरी पुष्टि हुनुअघि स्पष्ट confirmation देखाउन सकिन्छ: “तपाईं अहिले कार्यालय आएको हाजिरी गर्दै हुनुहुन्छ?” / “तपाईं अहिले कार्यालयबाट गएको हाजिरी गर्दै हुनुहुन्छ?”

### 3.5 शाखा र पसलको फरक समय
- प्रत्येक location मा छुट्टै work schedule।
- कार्यालय र पसलका लागि फरक opening/closing time।
- Shift, break, grace period, late threshold, early departure र overtime policy configurable।
- एक कर्मचारीलाई एकभन्दा बढी location/shift मा assignment गर्न सकिने।
- सप्ताहन्त, सार्वजनिक बिदा, संस्थागत बिदा र विशेष कार्यदिन सेट गर्न सकिने।

### 3.6 Dashboard
कर्मचारी:
- आजको IN/OUT स्थिति
- महिनाको उपस्थित दिन
- ढिलो आएको/चाँडो गएको विवरण
- आफ्नो attendance history
- correction request र status
- लागू shift र work location

Admin:
- आज उपस्थित, अनुपस्थित, ढिलो, बाहिरिएको/नबाहिरिएको
- शाखा/विभाग/पसलअनुसार सारांश
- live attendance feed
- कर्मचारी खोजी र filter
- exception र suspicious attendance alerts
- CSV/Excel/PDF export

### 3.7 Correction र approval
- कर्मचारीले छुटेको punch वा गलत punch का लागि कारणसहित correction request पठाउन सक्ने।
- अधिकृत manager/HR ले approve/reject गर्ने।
- मूल event overwrite नगर्ने; adjustment छुट्टै record र audit trail सहित राख्ने।
- कसले, कहिले, किन परिवर्तन स्वीकृत गर्‍यो भन्ने विवरण अनिवार्य।

### 3.8 रिपोर्ट
- दैनिक, साप्ताहिक, मासिक र custom date range
- कर्मचारी, शाखा, विभाग र shift अनुसार
- उपस्थित/अनुपस्थित/बिदा/ढिलो/चाँडो गएको
- पहिलो IN, अन्तिम OUT, कुल काम समय
- अपूर्ण punch र exception
- Excel/CSV export; PDF पछि थप्न सकिने।

## 4. गैर-कार्यात्मक आवश्यकता
- Mobile-first responsive web app; PWA समर्थन।
- Chrome/Edge/Android browser प्राथमिक समर्थन।
- HTTPS अनिवार्य।
- Tenant data isolation।
- Database backup र restore strategy।
- Audit logging।
- WCAG आधारभूत accessibility।
- API rate limiting र brute-force protection।
- Localization-ready; प्रारम्भमा नेपाली र English UI सम्भव।
- नेपालका संस्थाहरूका लागि `Asia/Kathmandu` timezone default।

## 5. MVP मा समावेश
- Tenant onboarding र admin
- शाखा/location/shift व्यवस्थापन
- कर्मचारी CRUD र WhatsApp shareable onboarding link + OTP
- registered QR display
- dynamic QR attendance
- geofence/location checks
- IN/OUT flow
- daily/monthly reports
- correction approval
- audit log
- CSV export

## 6. MVP बाहिर (पछि)
- Payroll calculation/integration
- Leave management को पूर्ण workflow
- Biometric/facial recognition
- Native Android/iOS apps
- Advanced workforce scheduling
- Accounting/HRIS integrations
- Automated WhatsApp notifications, provider approval पछि।
