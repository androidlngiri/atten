# 06 — Work Schedules, Policies & Reports

## 1. Location-specific schedule
प्रत्येक WorkLocation मा अलग schedule राख्न सकिने। उदाहरण:
- दिपनगर वित्तीय सेवाकेन्द्र: संस्था admin ले निर्धारण गर्ने कार्यालय समय।
- मुर्गिया वित्तीय सेवाकेन्द्र: छुट्टै कार्यालय समय।
- सहकारी पसल: पसलको खुल्ने/बन्द हुने समय र छुट्टै shift।

यी उदाहरण हुन्; वास्तविक समय admin ले सेट गर्नेछ।

## 2. Shift configuration
- Shift name
- Start/end time
- Applicable weekdays
- Break duration/rules
- Grace minutes
- Late threshold
- Early departure threshold
- Overnight shift flag
- Effective date range
- Holidays/exceptions

## 3. Attendance calculation
- Late = पहिलो IN समय निर्धारित start + grace/threshold भन्दा पछाडि।
- Early departure = अन्तिम OUT निर्धारित end भन्दा अगाडि, लागू break/permission अनुसार।
- Worked duration = paired IN/OUT intervals को योग, policy अनुसार break deduction।
- Missing OUT वा Missing IN = incomplete; स्वतः अनुमान नगर्ने।
- Overtime छुट्टै policy र approval बाट मात्र गणना।
- Public holiday र leave integration पछि जोड्न सकिने।

## 4. Reports
Filters:
- Date range
- Branch
- Work location
- Department
- Employee
- Shift
- Status

Outputs:
- Employee attendance register
- Daily summary
- Monthly summary
- Late/early report
- Missing punch report
- Location exception report
- Audit/adjustment report

Export:
- CSV पहिलो चरण।
- XLSX/PDF दोस्रो चरण।
- Export मा tenant, filters, generated time र timezone देखाउने।
- Export permission जाँच र audit log अनिवार्य।
