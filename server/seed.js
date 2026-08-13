/**
 * Seeds code tables, staff and a set of demo cases.
 *
 *   npm run seed     — fills code tables + staff, adds demo cases only if there are none
 *   npm run reset    — wipes all case data first, then reseeds
 */
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, get, run, insertRow } from './db.js';
import { DEFAULT_LOOKUPS, RESOURCES, CASE_COLUMNS } from './resources.js';

const FORCE = process.argv.includes('--force');

/* ---------- date helpers: everything is relative to today ---------- */
const iso = (d) => d.toISOString().slice(0, 10);
const shift = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return iso(d);
};

/* ---------- code tables ---------- */
export function seedLookups() {
  const stmt = db.prepare(
    `INSERT OR IGNORE INTO lookup_values (category, value, sort_order) VALUES (?, ?, ?)`,
  );
  for (const [category, values] of Object.entries(DEFAULT_LOOKUPS)) {
    values.forEach((value, i) => stmt.run(category, value, i));
  }
}

const STAFF = [
  { name: 'Dana Whitcomb', initials: 'DW', email: 'dwhitcomb@example-law.com', phone: '(407) 555-0110', role: 'Attorney' },
  { name: 'Marcus Reyes', initials: 'MR', email: 'mreyes@example-law.com', phone: '(407) 555-0111', role: 'Attorney' },
  { name: 'Priya Raman', initials: 'PR', email: 'praman@example-law.com', phone: '(407) 555-0112', role: 'Paralegal' },
  { name: 'Tonya Brooks', initials: 'TB', email: 'tbrooks@example-law.com', phone: '(407) 555-0113', role: 'Paralegal' },
  { name: 'Evan Cho', initials: 'EC', email: 'echo@example-law.com', phone: '(407) 555-0114', role: 'Case Manager' },
  { name: 'Sheila Mott', initials: 'SM', email: 'smott@example-law.com', phone: '(407) 555-0115', role: 'Intake Specialist' },
];

export function seedStaff() {
  const stmt = db.prepare(
    `INSERT INTO users (name, initials, email, phone, role) VALUES (?, ?, ?, ?, ?)`,
  );
  for (const u of STAFF) {
    if (!get('SELECT id FROM users WHERE name = ?', [u.name])) {
      stmt.run(u.name, u.initials, u.email, u.phone, u.role);
    }
  }
}

/* ---------- demo cases ---------- */

const CASES = [
  {
    case: {
      case_number: '2025-0042', case_name: 'Rodriguez v. Kellerman Freight Lines',
      case_type: 'Trucking / Commercial Vehicle', status: 'Litigation',
      date_opened: shift(-540), date_of_loss: shift(-610), sol_date: shift(-610 + 1460),
      incident_description:
        'Client was stopped at a red light on SR-436 when a Kellerman tractor-trailer failed to slow and rear-ended her vehicle at approximately 40 mph, pushing it into the intersection. Driver was cited for careless driving. ECM data preserved by spoliation letter.',
      incident_location: 'SR-436 at Howell Branch Rd', incident_county: 'Seminole',
      incident_state: 'FL', police_report_number: 'FHP-2024-118872',
      liability_status: 'Disputed', comparative_fault_pct: 0, in_litigation: 1,
      court: 'Circuit Court, 18th Judicial Circuit', docket_number: '2025-CA-004417',
      judge: 'Hon. Ellen Vasquez', date_filed: shift(-210), trial_date: shift(155),
      attorney: 'Dana Whitcomb', paralegal: 'Priya Raman',
      referral_source: 'Former Client', fee_percentage: 40,
      summary:
        'Cervical fusion case with strong liability facts but disputed causation due to a 2019 prior neck injury. Carrier tendered $100k of a $1M policy; suit filed. Defense IME scheduled.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Marisol', middle_name: 'A', last_name: 'Rodriguez',
        dob: '1985-03-22', ssn_last4: '4417', gender: 'Female', marital_status: 'Married',
        address1: '2214 Larkspur Ln', city: 'Casselberry', state: 'FL', zip: '32707',
        phone_mobile: '(407) 555-0182', email: 'marisol.rodriguez@example.com',
        occupation: 'Dental Hygienist', employer: 'Bright Smile Dental',
        drivers_license: 'R263-441-85-322-0', dl_state: 'FL',
        notes: 'Prefers text. Spanish is first language; husband Luis often interprets.' },
      { role: 'Spouse', first_name: 'Luis', last_name: 'Rodriguez', dob: '1983-07-14',
        address1: '2214 Larkspur Ln', city: 'Casselberry', state: 'FL', zip: '32707',
        phone_mobile: '(407) 555-0183', notes: 'Loss of consortium claim pled.' },
      { role: 'Defendant', first_name: 'Dale', last_name: 'Prescott', dob: '1971-01-09',
        address1: '8817 Rutledge Ave', city: 'Ocala', state: 'FL', zip: '34474',
        occupation: 'CDL Driver', employer: 'Kellerman Freight Lines',
        represented_by: 'Hollis & Grant LLP',
        notes: 'Cited for careless driving. Logbook shows 11.5 hrs on duty at time of crash.' },
      { role: 'Co-Defendant', party_kind: 'Company', company_name: 'Kellerman Freight Lines, Inc.',
        address1: '400 Industrial Pkwy', city: 'Jacksonville', state: 'FL', zip: '32218',
        phone_work: '(904) 555-0140', represented_by: 'Hollis & Grant LLP',
        notes: 'Vicarious liability + negligent hiring/retention count.' },
      { role: 'Defense Attorney', prefix: 'Ms.', first_name: 'Gwen', last_name: 'Hollis',
        company_name: 'Hollis & Grant LLP', address1: '1 Independent Dr, Suite 2200',
        city: 'Jacksonville', state: 'FL', zip: '32202', phone_work: '(904) 555-0155',
        email: 'ghollis@example-defense.com' },
      { role: 'Witness', first_name: 'Anthony', last_name: 'Beaulieu',
        phone_mobile: '(407) 555-0199',
        notes: 'Independent witness in vehicle behind. Confirms no brake lights before impact.' },
      { role: 'Investigating Officer', first_name: 'Trooper R.', last_name: 'Nesmith',
        company_name: 'Florida Highway Patrol', phone_work: '(407) 555-0100' },
    ],
    insurance: [
      { coverage_type: 'BI Liability', carrier_name: 'Continental Casualty Group',
        insured_name: 'Kellerman Freight Lines, Inc.', policy_number: 'CFL-8827734-01',
        claim_number: '24-CC-889210', adjuster_name: 'Brian Teasdale',
        adjuster_phone: '(800) 555-0170', adjuster_ext: '4412',
        adjuster_email: 'bteasdale@example-carrier.com', limit_per_person: 1000000,
        limit_per_occurrence: 1000000, limits_verified: 1, date_verified: shift(-500),
        status: 'Tendered', amount_paid: 100000,
        notes: 'Tendered $100k early. Refuses to disclose excess layer; served discovery on coverage.' },
      { coverage_type: 'Umbrella / Excess', carrier_name: 'Continental Casualty Group',
        insured_name: 'Kellerman Freight Lines, Inc.', policy_number: 'CFL-UMB-4410',
        claim_number: '24-CC-889210-X', limit_per_occurrence: 4000000,
        limits_verified: 0, status: 'Investigating',
        notes: 'Existence confirmed through DOT filings; limits not yet verified.' },
      { coverage_type: 'Uninsured Motorist (UIM)', carrier_name: 'Sunstate Mutual',
        insured_name: 'Marisol Rodriguez', policy_number: 'SM-4471209',
        claim_number: 'UM-2024-33119', adjuster_name: 'Karen Ipswitch',
        adjuster_phone: '(866) 555-0128', limit_per_person: 250000, limits_verified: 1,
        date_verified: shift(-495), status: 'Open',
        notes: 'Stacked UIM on two vehicles. Consent to settle requested when liability tenders.' },
      { coverage_type: 'PIP / No-Fault', carrier_name: 'Sunstate Mutual',
        insured_name: 'Marisol Rodriguez', policy_number: 'SM-4471209',
        claim_number: 'PIP-2024-33119', limit_per_person: 10000, limits_verified: 1,
        status: 'Exhausted', amount_paid: 10000, notes: 'PIP exhausted 3 months post-crash.' },
    ],
    providers: [
      { provider_name: 'Seminole Regional Medical Center', provider_type: 'Emergency Room',
        patient_name: 'Marisol Rodriguez', first_treatment: shift(-610), last_treatment: shift(-610),
        visit_count: 1, billed_amount: 14280.5, city: 'Sanford', state: 'FL',
        records_requested: shift(-600), records_received: shift(-580),
        bills_requested: shift(-600), bills_received: shift(-575),
        diagnosis: 'Cervical strain, closed head injury, contusions',
        treatment_summary: 'Transported by EMS. CT head negative, cervical CT showed straightening of lordosis.' },
      { provider_name: 'Central Florida Spine & Orthopedics', provider_type: 'Orthopedist',
        patient_name: 'Marisol Rodriguez', first_treatment: shift(-595), last_treatment: shift(-240),
        visit_count: 18, billed_amount: 96450, city: 'Winter Park', state: 'FL',
        phone: '(407) 555-0161', records_requested: shift(-300), records_received: shift(-270),
        bills_requested: shift(-300), bills_received: shift(-268),
        diagnosis: 'C5-6 herniation with radiculopathy',
        treatment_summary: 'Conservative care, two ESIs, then ACDF at C5-6 performed by Dr. Alani.' },
      { provider_name: 'Lakeview Physical Therapy', provider_type: 'Physical Therapy',
        patient_name: 'Marisol Rodriguez', first_treatment: shift(-570), last_treatment: shift(-180),
        visit_count: 42, billed_amount: 18900, city: 'Casselberry', state: 'FL',
        records_requested: shift(-300), records_received: shift(-285),
        treatment_summary: 'Pre- and post-surgical PT. Plateaued with residual ROM deficit.' },
      { provider_name: 'Orlando Advanced Imaging', provider_type: 'Imaging / Radiology',
        patient_name: 'Marisol Rodriguez', first_treatment: shift(-588), last_treatment: shift(-250),
        visit_count: 4, billed_amount: 11200, city: 'Orlando', state: 'FL',
        records_requested: shift(-300), records_received: shift(-280),
        treatment_summary: 'Cervical MRI x2, post-op films.' },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'Total billed to date (all providers)',
        amount: 140830.5, verified: 1 },
      { damage_type: 'Future Medical Care', description: 'Life care plan — adjacent segment disease, probable revision',
        amount: 185000, verified: 0, notes: 'Per Dr. Alani affidavit and LCP draft.' },
      { damage_type: 'Lost Wages', description: '14 weeks out of work post-surgery',
        amount: 21840, date_incurred: shift(-240), verified: 1,
        notes: 'Verified by employer wage-and-hour letter.' },
      { damage_type: 'Loss of Earning Capacity', description: 'Reduced hours — cannot sustain overhead work',
        amount: 96000, verified: 0 },
      { damage_type: 'Property Damage', description: '2019 Honda Accord — total loss',
        amount: 18400, date_incurred: shift(-600), verified: 1, notes: 'Resolved directly with carrier.' },
    ],
    liens: [
      { lien_type: 'Health Insurance / Subrogation', lienholder: 'Meridian Health Plan',
        account_number: 'MH-77120945', amount_asserted: 46120.33, status: 'Negotiating',
        contact_name: 'Rawlings Group', contact_phone: '(800) 555-0144',
        date_asserted: shift(-260), notes: 'Non-ERISA; made-whole doctrine argument sent.' },
      { lien_type: 'Letter of Protection', lienholder: 'Central Florida Spine & Orthopedics',
        amount_asserted: 96450, status: 'Asserted', date_asserted: shift(-590) },
    ],
    expenses: [
      { expense_date: shift(-210), category: 'Filing Fee', payee: 'Clerk of Court, Seminole County',
        description: 'Complaint filing fee', amount: 401 },
      { expense_date: shift(-205), category: 'Service of Process', payee: 'Statewide Process Servers',
        description: 'Service on Prescott and Kellerman R/A', amount: 190 },
      { expense_date: shift(-300), category: 'Medical Records', payee: 'Verisma Records',
        description: 'CFSO records and bills', amount: 148.75 },
      { expense_date: shift(-120), category: 'Deposition / Court Reporter', payee: 'Reliance Reporting',
        description: 'Depo of D. Prescott — transcript and appearance', amount: 1287.4 },
      { expense_date: shift(-60), category: 'Expert Fee', payee: 'Halverson Accident Reconstruction',
        description: 'Retainer — ECM download analysis', amount: 5000 },
    ],
    negotiations: [
      { entry_date: shift(-330), entry_type: 'Policy Limits Demand', amount: 1000000,
        carrier: 'Continental Casualty Group', made_by: 'Dana Whitcomb',
        response: 'Rejected — tendered $100,000', notes: '30-day time-limited demand with full records package.' },
      { entry_date: shift(-300), entry_type: 'Offer', amount: 100000,
        carrier: 'Continental Casualty Group', made_by: 'Brian Teasdale',
        response: 'Rejected', notes: 'Carrier cites prior 2019 neck treatment as causation defense.' },
      { entry_date: shift(-45), entry_type: 'Offer', amount: 385000,
        carrier: 'Continental Casualty Group', made_by: 'Brian Teasdale',
        response: 'Under advisement', notes: 'Post-deposition movement. Client advised; wants seven figures.' },
    ],
    notes: [
      { note_date: shift(-3), category: 'Court / Litigation', author: 'Dana Whitcomb',
        subject: 'Defense IME set', pinned: 1,
        body: 'Defense noticed IME with Dr. Halloran (orthopedics) for next month. Objection to scope filed as to the psychological testing component. Client to be prepped one week prior — reminder set.' },
      { note_date: shift(-12), category: 'Phone Call', author: 'Priya Raman',
        subject: 'Client status call',
        body: 'Called Marisol. Reports increased right-arm numbness over the last 3 weeks. Advised her to return to Dr. Alani and document. Follow-up appointment being scheduled. Confirmed she is still working reduced hours.' },
      { note_date: shift(-45), category: 'Settlement', author: 'Dana Whitcomb',
        subject: 'Offer increased to $385k',
        body: 'Teasdale called following Prescott depo. New offer $385,000. Discussed with client — she understands the causation exposure but wants to push. Countered verbally at $950,000. Mediation likely next step.' },
      { note_date: shift(-120), category: 'Court / Litigation', author: 'Priya Raman',
        subject: 'Prescott deposition summary',
        body: 'Driver admitted he was looking at his dispatch tablet in the seconds before impact and did not see the light change. Also admitted to exceeding 11-hour rule twice that week. Excellent testimony for negligent retention count.' },
      { note_date: shift(-500), category: 'Insurance Contact', author: 'Tonya Brooks',
        subject: 'Limits verified',
        body: 'Received sworn coverage affidavit from Continental confirming $1M/$1M primary. Excess layer acknowledged but limits withheld — added to written discovery.' },
    ],
    deadlines: [
      { title: 'Prep client for defense IME', deadline_type: 'IME / DME', due_date: shift(21),
        assigned_to: 'Priya Raman', priority: 'High' },
      { title: 'Defense IME — Dr. Halloran', deadline_type: 'IME / DME', due_date: shift(28),
        due_time: '09:00', assigned_to: 'Dana Whitcomb', priority: 'High' },
      { title: 'Expert disclosure deadline', deadline_type: 'Discovery Due', due_date: shift(60),
        assigned_to: 'Dana Whitcomb', priority: 'High' },
      { title: 'Mediation — Judge Farrow (ret.)', deadline_type: 'Mediation', due_date: shift(95),
        due_time: '10:00', assigned_to: 'Dana Whitcomb', priority: 'Normal' },
      { title: 'Trial period begins', deadline_type: 'Trial', due_date: shift(155),
        assigned_to: 'Dana Whitcomb', priority: 'High' },
      { title: 'Serve responses to 2nd RFP', deadline_type: 'Discovery Due', due_date: shift(-6),
        assigned_to: 'Priya Raman', priority: 'High', completed: 1, completed_date: shift(-8) },
    ],
    documents: [
      { title: 'Contingency Fee Agreement — signed', doc_type: 'Retainer / Fee Agreement',
        doc_date: shift(-540), direction: 'Internal', uploaded_by: 'Sheila Mott' },
      { title: 'FHP Crash Report 2024-118872', doc_type: 'Police / Crash Report',
        doc_date: shift(-604), received_date: shift(-598), direction: 'Incoming',
        from_party: 'Florida Highway Patrol', uploaded_by: 'Tonya Brooks' },
      { title: 'Policy Limits Demand Package', doc_type: 'Demand Package', doc_date: shift(-330),
        direction: 'Outgoing', from_party: 'Dana Whitcomb', uploaded_by: 'Priya Raman',
        description: '212-page package: records, bills, wage loss, photos, client declaration.' },
      { title: 'Complaint — filed', doc_type: 'Pleadings', doc_date: shift(-210),
        direction: 'Outgoing', uploaded_by: 'Priya Raman' },
      { title: 'Deposition of Dale Prescott', doc_type: 'Deposition Transcript',
        doc_date: shift(-120), direction: 'Incoming', from_party: 'Reliance Reporting',
        uploaded_by: 'Priya Raman' },
    ],
  },

  {
    case: {
      case_number: '2026-0003', case_name: 'Whitfield v. Marlow Properties, LLC',
      case_type: 'Premises Liability', status: 'Treating',
      date_opened: shift(-150), date_of_loss: shift(-172), sol_date: shift(-172 + 1460),
      incident_description:
        'Client fell down an exterior stairwell at the Marlow Court apartments when a corroded handrail separated from the wall. Handrail had been the subject of two prior maintenance tickets.',
      incident_location: 'Marlow Court Apartments, Building C stairwell',
      incident_county: 'Orange', incident_state: 'FL',
      liability_status: 'Clear', in_litigation: 0,
      attorney: 'Marcus Reyes', paralegal: 'Tonya Brooks',
      referral_source: 'Google Search', fee_percentage: 33.33,
      summary:
        'Strong liability — prior notice documented through work orders obtained pre-suit. Client still treating for a comminuted distal radius fracture with ORIF.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Alonzo', last_name: 'Whitfield',
        dob: '1968-11-02', ssn_last4: '8890', gender: 'Male', marital_status: 'Divorced',
        address1: '5511 Marlow Ct, Apt 3C', city: 'Orlando', state: 'FL', zip: '32822',
        phone_mobile: '(321) 555-0134', email: 'a.whitfield@example.com',
        occupation: 'Warehouse Supervisor', employer: 'Gulfstream Logistics' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Marlow Properties, LLC',
        address1: '900 Corporate Blvd, Suite 210', city: 'Maitland', state: 'FL', zip: '32751',
        phone_work: '(407) 555-0177', notes: 'Registered agent: CT Corporation System.' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Redpoint Facilities Management',
        city: 'Orlando', state: 'FL',
        notes: 'Maintenance vendor under contract — separate negligence theory.' },
      { role: 'Witness', first_name: 'Deborah', last_name: 'Lentz', phone_mobile: '(407) 555-0121',
        notes: 'Neighbor. Heard the fall, saw the detached rail. Recorded statement taken.' },
    ],
    insurance: [
      { coverage_type: 'Commercial General Liability', carrier_name: 'Harborline Insurance Co.',
        insured_name: 'Marlow Properties, LLC', policy_number: 'HL-CGL-330219',
        claim_number: 'CL-26-004410', adjuster_name: 'Sandra Piett',
        adjuster_phone: '(888) 555-0166', adjuster_email: 'spiett@example-carrier.com',
        limit_per_occurrence: 2000000, limits_verified: 1, date_verified: shift(-120),
        status: 'Investigating', notes: 'Adjuster acknowledges prior work orders exist.' },
      { coverage_type: 'Health Insurance', carrier_name: 'Statewide Blue',
        insured_name: 'Alonzo Whitfield', policy_number: 'SB-2214788', status: 'Open',
        notes: 'Paying medicals; subrogation notice already received.' },
    ],
    providers: [
      { provider_name: 'Orlando Health ER', provider_type: 'Emergency Room',
        patient_name: 'Alonzo Whitfield', first_treatment: shift(-172), last_treatment: shift(-172),
        visit_count: 1, billed_amount: 9840, city: 'Orlando', state: 'FL',
        records_requested: shift(-160), records_received: shift(-140),
        diagnosis: 'Comminuted distal radius fracture, rib contusions' },
      { provider_name: 'Hand & Upper Extremity Institute', provider_type: 'Orthopedist',
        patient_name: 'Alonzo Whitfield', first_treatment: shift(-165), last_treatment: shift(-14),
        visit_count: 9, billed_amount: 52300, city: 'Winter Park', state: 'FL',
        phone: '(407) 555-0190', records_requested: shift(-30),
        diagnosis: 'S/P ORIF right distal radius',
        treatment_summary: 'ORIF performed. Hardware in place. Ongoing stiffness, possible hardware removal.' },
      { provider_name: 'Momentum Rehab', provider_type: 'Physical Therapy',
        patient_name: 'Alonzo Whitfield', first_treatment: shift(-120), visit_count: 24,
        billed_amount: 9600, city: 'Orlando', state: 'FL', treatment_summary: 'Active — 2x/week.' },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'Billed to date', amount: 71740, verified: 0 },
      { damage_type: 'Lost Wages', description: '9 weeks off work', amount: 13500,
        verified: 0, notes: 'Wage verification letter requested from Gulfstream.' },
    ],
    liens: [
      { lien_type: 'Health Insurance / Subrogation', lienholder: 'Statewide Blue',
        account_number: 'SB-2214788-S', amount_asserted: 31200, status: 'Verifying',
        date_asserted: shift(-90) },
    ],
    expenses: [
      { expense_date: shift(-140), category: 'Medical Records', payee: 'Orlando Health ROI',
        description: 'ER records and bills', amount: 92.5 },
      { expense_date: shift(-100), category: 'Investigation', payee: 'Kestrel Investigations',
        description: 'Site inspection, photographs, prior work-order canvass', amount: 850 },
    ],
    negotiations: [],
    notes: [
      { note_date: shift(-8), category: 'Medical Update', author: 'Tonya Brooks',
        subject: 'Possible hardware removal', pinned: 1,
        body: 'Dr. Farrar is considering hardware removal in the next 60-90 days. Holding the demand until we know whether there is a second surgery — it materially changes the number.' },
      { note_date: shift(-100), category: 'Investigation', author: 'Marcus Reyes',
        subject: 'Prior notice confirmed',
        body: 'Investigator obtained two prior maintenance tickets for the same handrail (11 and 4 months before the fall), both closed without repair. This is the case. Preservation letter sent to Marlow and Redpoint.' },
      { note_date: shift(-150), category: 'Client Meeting', author: 'Sheila Mott',
        subject: 'Intake and sign-up',
        body: 'Met client at his apartment. Signed fee agreement, HIPAA, and authorizations. Photographs of the stairwell taken same day — rail still detached at that time.' },
    ],
    deadlines: [
      { title: 'Follow up on wage verification — Gulfstream', deadline_type: 'Records Follow-up',
        due_date: shift(4), assigned_to: 'Tonya Brooks', priority: 'Normal' },
      { title: 'Request updated records from Hand & Upper Extremity', deadline_type: 'Records Follow-up',
        due_date: shift(11), assigned_to: 'Tonya Brooks', priority: 'Normal' },
      { title: 'Client status call — surgery decision', deadline_type: 'Client Follow-up',
        due_date: shift(30), assigned_to: 'Marcus Reyes', priority: 'Normal' },
    ],
    documents: [
      { title: 'Signed Retainer + HIPAA', doc_type: 'Retainer / Fee Agreement', doc_date: shift(-150),
        direction: 'Internal', uploaded_by: 'Sheila Mott' },
      { title: 'Scene photographs (34)', doc_type: 'Photographs', doc_date: shift(-150),
        direction: 'Internal', uploaded_by: 'Sheila Mott' },
      { title: 'Maintenance work orders — Building C', doc_type: 'Other', doc_date: shift(-100),
        direction: 'Incoming', from_party: 'Kestrel Investigations', uploaded_by: 'Marcus Reyes' },
      { title: 'Letter of Representation to Harborline', doc_type: 'Letter of Representation',
        doc_date: shift(-148), direction: 'Outgoing', uploaded_by: 'Tonya Brooks' },
    ],
  },

  {
    case: {
      case_number: '2026-0007', case_name: 'Nguyen v. Alvarez',
      case_type: 'Auto Negligence', status: 'Negotiation',
      date_opened: shift(-260), date_of_loss: shift(-290), sol_date: shift(-290 + 1460),
      incident_description:
        'Defendant made a left turn across client\'s lane of travel at an uncontrolled intersection. Client struck the passenger side. Defendant cited for failure to yield.',
      incident_location: 'Michigan Ave at Delaney St', incident_county: 'Orange',
      incident_state: 'FL', police_report_number: 'OPD-2025-44921',
      liability_status: 'Clear', in_litigation: 0,
      attorney: 'Marcus Reyes', paralegal: 'Priya Raman',
      referral_source: 'Chiropractor', fee_percentage: 33.33,
      summary: 'Soft-tissue case, clean liability, $50k policy. Demand out; carrier at $22,500.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Thanh', last_name: 'Nguyen', dob: '1994-06-30',
        ssn_last4: '2201', gender: 'Female', address1: '77 Delaney Park Dr', city: 'Orlando',
        state: 'FL', zip: '32806', phone_mobile: '(407) 555-0148',
        email: 'thanh.nguyen@example.com', occupation: 'Graphic Designer' },
      { role: 'Defendant', first_name: 'Hector', last_name: 'Alvarez', dob: '1979-02-18',
        address1: '1290 Grant St', city: 'Orlando', state: 'FL', zip: '32805',
        phone_mobile: '(407) 555-0193' },
    ],
    insurance: [
      { coverage_type: 'BI Liability', carrier_name: 'Palmetto Direct Auto',
        insured_name: 'Hector Alvarez', policy_number: 'PD-99120347', claim_number: 'PDA-25-88120',
        adjuster_name: 'Rick Delgado', adjuster_phone: '(855) 555-0111', adjuster_ext: '220',
        adjuster_email: 'rdelgado@example-carrier.com', limit_per_person: 50000,
        limit_per_occurrence: 100000, limits_verified: 1, date_verified: shift(-250),
        status: 'Liability Accepted' },
      { coverage_type: 'PIP / No-Fault', carrier_name: 'Sunstate Mutual',
        insured_name: 'Thanh Nguyen', policy_number: 'SM-8890123', claim_number: 'PIP-25-77210',
        limit_per_person: 10000, status: 'Exhausted', amount_paid: 10000 },
    ],
    providers: [
      { provider_name: 'Delaney Chiropractic', provider_type: 'Chiropractor',
        patient_name: 'Thanh Nguyen', first_treatment: shift(-288), last_treatment: shift(-140),
        visit_count: 32, billed_amount: 8400, city: 'Orlando', state: 'FL',
        records_requested: shift(-130), records_received: shift(-118),
        bills_requested: shift(-130), bills_received: shift(-118),
        diagnosis: 'Cervical and lumbar sprain/strain' },
      { provider_name: 'Orlando Advanced Imaging', provider_type: 'Imaging / Radiology',
        patient_name: 'Thanh Nguyen', first_treatment: shift(-250), visit_count: 1,
        billed_amount: 2800, records_received: shift(-118),
        diagnosis: 'L4-5 disc bulge without impingement' },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'Chiro + imaging', amount: 11200, verified: 1 },
      { damage_type: 'Out of Pocket', description: 'Copays and medication', amount: 385, verified: 0 },
    ],
    liens: [],
    expenses: [
      { expense_date: shift(-130), category: 'Medical Records', payee: 'Delaney Chiropractic',
        description: 'Records and bills', amount: 45 },
      { expense_date: shift(-255), category: 'Police Report', payee: 'Orlando Police Dept',
        description: 'Crash report', amount: 12 },
    ],
    negotiations: [
      { entry_date: shift(-95), entry_type: 'Demand', amount: 50000, carrier: 'Palmetto Direct Auto',
        made_by: 'Marcus Reyes', response: 'Countered', notes: 'Policy limits demand, 30-day.' },
      { entry_date: shift(-70), entry_type: 'Offer', amount: 14000, carrier: 'Palmetto Direct Auto',
        made_by: 'Rick Delgado', response: 'Rejected' },
      { entry_date: shift(-40), entry_type: 'Counter-Demand', amount: 38500,
        carrier: 'Palmetto Direct Auto', made_by: 'Marcus Reyes', response: 'Countered' },
      { entry_date: shift(-9), entry_type: 'Offer', amount: 22500, carrier: 'Palmetto Direct Auto',
        made_by: 'Rick Delgado', response: 'Pending client decision',
        notes: 'Adjuster signaled room to ~$27k if we can document a gap-free treatment narrative.' },
    ],
    notes: [
      { note_date: shift(-9), category: 'Settlement', author: 'Marcus Reyes',
        subject: 'Offer at $22,500', pinned: 1,
        body: 'Delgado moved to $22,500 and hinted at ~$27k. Main obstacle is a 5-week treatment gap in the middle of the chiro course. Getting a narrative letter from Dr. Reyes-Pinto explaining the gap (client lost transportation). Client wants at least $25k net-positive after fees and costs — running the numbers before we respond.' },
      { note_date: shift(-40), category: 'Phone Call', author: 'Priya Raman',
        subject: 'Client authorized counter at $38.5k',
        body: 'Explained the range on a soft-tissue case with these specials. Client authorized a counter at $38,500 and understands the realistic landing zone is high teens to high twenties.' },
    ],
    deadlines: [
      { title: 'Respond to $22,500 offer', deadline_type: 'Demand Deadline', due_date: shift(2),
        assigned_to: 'Marcus Reyes', priority: 'High' },
      { title: 'Obtain gap narrative letter from Delaney Chiropractic',
        deadline_type: 'Records Follow-up', due_date: shift(6), assigned_to: 'Priya Raman',
        priority: 'High' },
    ],
    documents: [
      { title: 'Demand Letter with exhibits', doc_type: 'Demand Package', doc_date: shift(-95),
        direction: 'Outgoing', uploaded_by: 'Priya Raman' },
      { title: 'OPD Crash Report 2025-44921', doc_type: 'Police / Crash Report',
        doc_date: shift(-288), direction: 'Incoming', uploaded_by: 'Priya Raman' },
    ],
  },

  {
    case: {
      case_number: '2026-0011', case_name: 'Estate of Harmon v. Vireo Health System',
      case_type: 'Wrongful Death', status: 'Litigation',
      date_opened: shift(-400), date_of_loss: shift(-430), sol_date: shift(19),
      sol_notes: 'Two-year wrongful death statute. Presuit notice tolled 90 days — recalculated date below is firm.',
      incident_description:
        'Decedent presented to the emergency department with classic aortic dissection symptoms and was discharged with a GERD diagnosis after a 6-hour wait without imaging. He died 14 hours later.',
      incident_location: 'Vireo Health System — Southbank Campus ED',
      incident_county: 'Duval', incident_state: 'FL',
      liability_status: 'Disputed', in_litigation: 1,
      court: 'Circuit Court, 4th Judicial Circuit', docket_number: '2026-CA-001180',
      judge: 'Hon. Peter Lindqvist', date_filed: shift(-90), trial_date: shift(300),
      attorney: 'Dana Whitcomb', paralegal: 'Priya Raman',
      referral_source: 'Attorney Referral', fee_percentage: 40,
      summary:
        'Medical malpractice wrongful death. Presuit notice completed, corroborating affidavit from board-certified EM physician. Survivors: widow and two minor children.',
    },
    parties: [
      { role: 'Client', is_primary: 1, prefix: 'Mrs.', first_name: 'Yvette', last_name: 'Harmon',
        dob: '1976-09-11', ssn_last4: '3312', gender: 'Female', marital_status: 'Widowed',
        address1: '3320 San Marco Blvd', city: 'Jacksonville', state: 'FL', zip: '32207',
        phone_mobile: '(904) 555-0126', email: 'y.harmon@example.com',
        occupation: 'School Administrator',
        notes: 'Personal representative of the estate. Letters of administration on file.' },
      { role: 'Minor Client', first_name: 'Devon', last_name: 'Harmon', dob: '2012-04-03',
        notes: 'Surviving minor child — statutory survivor.' },
      { role: 'Minor Client', first_name: 'Amara', last_name: 'Harmon', dob: '2015-08-27',
        notes: 'Surviving minor child — statutory survivor. Guardian ad litem may be required at approval.' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Vireo Health System, Inc.',
        address1: '1100 Southbank Dr', city: 'Jacksonville', state: 'FL', zip: '32207',
        represented_by: 'Ballard, Quinn & Fee' },
      { role: 'Defendant', prefix: 'Dr.', first_name: 'Alan', last_name: 'Prewitt',
        occupation: 'Emergency Medicine Physician', employer: 'Southbank Emergency Partners',
        represented_by: 'Ballard, Quinn & Fee', notes: 'Treating ED physician on the discharge.' },
      { role: 'Expert Witness', prefix: 'Dr.', first_name: 'Renata', last_name: 'Solberg',
        occupation: 'Board-certified Emergency Medicine', phone_work: '(312) 555-0177',
        email: 'rsolberg@example-expert.com', notes: 'Standard of care expert. Presuit affidavit author.' },
    ],
    insurance: [
      { coverage_type: 'Other', carrier_name: 'Vireo Self-Insured Trust',
        insured_name: 'Vireo Health System, Inc.', policy_number: 'SIT-2024-VH',
        claim_number: 'VH-CL-77120', adjuster_name: 'Marguerite Ansel',
        adjuster_phone: '(904) 555-0188', limit_per_occurrence: 5000000,
        limits_verified: 1, date_verified: shift(-380), status: 'Liability Denied' },
    ],
    providers: [
      { provider_name: 'Vireo Health System — Southbank ED', provider_type: 'Emergency Room',
        patient_name: 'Clark Harmon (decedent)', first_treatment: shift(-431),
        last_treatment: shift(-431), visit_count: 1, billed_amount: 6210,
        records_requested: shift(-420), records_received: shift(-395),
        diagnosis: 'Discharged as GERD — autopsy confirmed Stanford Type A aortic dissection',
        treatment_summary: 'Six-hour ED stay. No CTA ordered despite tearing chest pain radiating to back and BP differential between arms.' },
    ],
    damages: [
      { damage_type: 'Funeral Expenses', description: 'Burial and services', amount: 14800,
        date_incurred: shift(-425), verified: 1 },
      { damage_type: 'Loss of Earning Capacity',
        description: 'Decedent age 49, economist projection of lost net accumulations',
        amount: 1850000, verified: 0, notes: 'Per report of Dr. Ellison, forensic economist.' },
      { damage_type: 'Past Medical Bills', description: 'ED visit', amount: 6210, verified: 1 },
    ],
    liens: [],
    expenses: [
      { expense_date: shift(-395), category: 'Medical Records', payee: 'Vireo ROI',
        description: 'Complete ED chart and imaging', amount: 210.4 },
      { expense_date: shift(-370), category: 'Expert Fee', payee: 'Dr. Renata Solberg',
        description: 'Presuit review and corroborating affidavit', amount: 7500 },
      { expense_date: shift(-90), category: 'Filing Fee', payee: 'Clerk of Court, Duval County',
        description: 'Complaint filing fee', amount: 401 },
      { expense_date: shift(-30), category: 'Expert Fee', payee: 'Ellison Economic Consulting',
        description: 'Economic loss report', amount: 6200 },
    ],
    negotiations: [
      { entry_date: shift(-330), entry_type: 'Demand', amount: 5000000,
        carrier: 'Vireo Self-Insured Trust', made_by: 'Dana Whitcomb',
        response: 'Rejected — presuit denial', notes: 'Presuit demand with Solberg affidavit.' },
    ],
    notes: [
      { note_date: shift(-2), category: 'Court / Litigation', author: 'Dana Whitcomb',
        subject: 'SOL date — verify tolling calculation', pinned: 1,
        body: 'Statute date on the calendar reflects the two-year wrongful death period plus the 90-day presuit tolling. Suit is already filed so the statute is satisfied as to these defendants, but do NOT clear the flag until Priya double-checks the tolling math against the certified mail receipts and we confirm no additional defendant needs to be added.' },
      { note_date: shift(-90), category: 'Court / Litigation', author: 'Priya Raman',
        subject: 'Complaint filed',
        body: 'Complaint filed in Duval County against Vireo and Dr. Prewitt. Presuit requirements completed and pled. Service issued to both defendants.' },
      { note_date: shift(-300), category: 'Client Meeting', author: 'Dana Whitcomb',
        subject: 'Survivor meeting',
        body: 'Met with Mrs. Harmon and walked through the wrongful death survivor structure, the role of the estate, and what an allocation hearing looks like for the two minor children. She understands the timeline and the emotional weight of a trial.' },
    ],
    deadlines: [
      { title: 'STATUTE OF LIMITATIONS — verify tolling math', deadline_type: 'Statute of Limitations',
        due_date: shift(19), assigned_to: 'Priya Raman', priority: 'High',
        notes: 'Suit filed, but confirm calculation and that no additional defendant remains to be added.' },
      { title: 'Defendants\' responses to complaint due', deadline_type: 'Filing Deadline',
        due_date: shift(9), assigned_to: 'Dana Whitcomb', priority: 'High' },
      { title: 'Depose Dr. Prewitt', deadline_type: 'Deposition', due_date: shift(75),
        assigned_to: 'Dana Whitcomb', priority: 'Normal' },
    ],
    documents: [
      { title: 'Letters of Administration', doc_type: 'Other', doc_date: shift(-390),
        direction: 'Incoming', uploaded_by: 'Priya Raman' },
      { title: 'Presuit Notice of Intent + Solberg Affidavit', doc_type: 'Demand Package',
        doc_date: shift(-330), direction: 'Outgoing', uploaded_by: 'Priya Raman' },
      { title: 'Autopsy Report — Duval ME', doc_type: 'Medical Records', doc_date: shift(-420),
        direction: 'Incoming', from_party: 'Duval County Medical Examiner', uploaded_by: 'Priya Raman' },
      { title: 'Complaint — filed', doc_type: 'Pleadings', doc_date: shift(-90),
        direction: 'Outgoing', uploaded_by: 'Priya Raman' },
    ],
  },

  {
    case: {
      case_number: '2026-0014', case_name: 'Okafor v. Deltona Transit Authority',
      case_type: 'Pedestrian', status: 'Disbursement',
      date_opened: shift(-620), date_of_loss: shift(-650), sol_date: shift(-650 + 1095),
      sol_satisfied: 1,
      incident_description:
        'Client was struck in a marked crosswalk by a transit bus making a right turn on a permissive signal.',
      incident_location: 'Providence Blvd at Elkcam Blvd', incident_county: 'Volusia',
      incident_state: 'FL', liability_status: 'Clear', in_litigation: 0,
      attorney: 'Dana Whitcomb', paralegal: 'Tonya Brooks',
      referral_source: 'Former Client', fee_percentage: 33.33,
      settlement_amount: 675000, settlement_date: shift(-25),
      summary:
        'Settled at mediation for $675,000 against a sovereign-immunity-capped defendant with a claims bill waiver negotiated. In disbursement — Medicare conditional payment resolution pending.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Chidi', last_name: 'Okafor', dob: '1958-12-05',
        ssn_last4: '7745', gender: 'Male', marital_status: 'Married',
        address1: '1440 Elkcam Blvd', city: 'Deltona', state: 'FL', zip: '32725',
        phone_mobile: '(386) 555-0170', email: 'c.okafor@example.com', occupation: 'Retired' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Deltona Transit Authority',
        address1: '200 Transit Way', city: 'Deltona', state: 'FL', zip: '32725',
        represented_by: 'Office of General Counsel' },
    ],
    insurance: [
      { coverage_type: 'Other', carrier_name: 'Florida Municipal Insurance Trust',
        insured_name: 'Deltona Transit Authority', policy_number: 'FMIT-88012',
        claim_number: 'FM-2024-9981', adjuster_name: 'Lyle Bennett',
        adjuster_phone: '(850) 555-0122', limit_per_person: 200000,
        limit_per_occurrence: 300000, limits_verified: 1, status: 'Tendered',
        amount_paid: 675000, notes: 'Sovereign caps waived via negotiated excess settlement.' },
    ],
    providers: [
      { provider_name: 'Halifax Health Trauma Center', provider_type: 'Hospital',
        patient_name: 'Chidi Okafor', first_treatment: shift(-650), last_treatment: shift(-620),
        visit_count: 1, billed_amount: 218400, city: 'Daytona Beach', state: 'FL',
        records_received: shift(-560),
        diagnosis: 'Open tibia-fibula fracture, pelvic ring injury, TBI',
        treatment_summary: '30-day admission including two surgeries and inpatient rehab.' },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'Total billed', amount: 268900, verified: 1 },
      { damage_type: 'Future Medical Care', description: 'Hardware removal and ongoing pain management',
        amount: 45000, verified: 1 },
    ],
    liens: [
      { lien_type: 'Medicare', lienholder: 'CMS / BCRC', account_number: 'MSPRC-4471902',
        amount_asserted: 88420.11, amount_negotiated: 61300, status: 'Negotiating',
        contact_phone: '(855) 555-0100', date_asserted: shift(-200),
        notes: 'Final conditional payment letter requested. Procurement reduction applied in our calculation.' },
      { lien_type: 'Hospital Lien', lienholder: 'Halifax Health', amount_asserted: 218400,
        amount_negotiated: 65000, amount_final: 65000, status: 'Resolved',
        date_asserted: shift(-600), date_resolved: shift(-40),
        notes: 'Reduced to 65k by written agreement.' },
    ],
    expenses: [
      { expense_date: shift(-560), category: 'Medical Records', payee: 'Halifax ROI',
        description: 'Complete admission chart', amount: 486.2 },
      { expense_date: shift(-120), category: 'Mediation Fee', payee: 'Upchurch Mediation',
        description: 'Mediator fee — half share', amount: 1400 },
      { expense_date: shift(-300), category: 'Expert Fee', payee: 'Vantage Life Care Planning',
        description: 'Life care plan', amount: 8500 },
    ],
    negotiations: [
      { entry_date: shift(-300), entry_type: 'Demand', amount: 1500000,
        carrier: 'Florida Municipal Insurance Trust', made_by: 'Dana Whitcomb', response: 'Countered' },
      { entry_date: shift(-120), entry_type: 'Mediation Number', amount: 675000,
        carrier: 'Florida Municipal Insurance Trust', made_by: 'Lyle Bennett',
        response: 'Accepted', notes: 'Settled at mediation. Release executed.' },
    ],
    notes: [
      { note_date: shift(-6), category: 'Settlement', author: 'Tonya Brooks',
        subject: 'Waiting on final Medicare demand', pinned: 1,
        body: 'Cannot cut the client check until CMS issues the final demand letter. Requested again today; BCRC says 30 days. Everything else on the disbursement statement is locked. Client has been told the timeline and understands the delay is on Medicare, not us.' },
      { note_date: shift(-25), category: 'Settlement', author: 'Dana Whitcomb',
        subject: 'Settlement funds received',
        body: 'Settlement check for $675,000 received and deposited into trust. Disbursement statement drafted. Fee at 33.33%, costs of $10,386.20, Halifax resolved at $65,000, Medicare pending.' },
    ],
    deadlines: [
      { title: 'Follow up with BCRC on final demand', deadline_type: 'Task', due_date: shift(1),
        assigned_to: 'Tonya Brooks', priority: 'High' },
      { title: 'Execute disbursement and close file', deadline_type: 'Task', due_date: shift(45),
        assigned_to: 'Tonya Brooks', priority: 'Normal' },
    ],
    documents: [
      { title: 'Mediation Settlement Agreement', doc_type: 'Settlement Agreement',
        doc_date: shift(-120), direction: 'Internal', uploaded_by: 'Dana Whitcomb' },
      { title: 'General Release — executed', doc_type: 'Release', doc_date: shift(-60),
        direction: 'Outgoing', uploaded_by: 'Tonya Brooks' },
      { title: 'Halifax lien reduction agreement', doc_type: 'Lien / Subrogation',
        doc_date: shift(-40), direction: 'Incoming', uploaded_by: 'Tonya Brooks' },
      { title: 'Draft Disbursement Statement', doc_type: 'Disbursement Statement',
        doc_date: shift(-25), direction: 'Internal', uploaded_by: 'Tonya Brooks' },
    ],
  },

  {
    case: {
      case_number: '2026-0019', case_name: 'Barrett v. Sunrise Grocers, Inc.',
      case_type: 'Slip & Fall', status: 'Investigation',
      date_opened: shift(-38), date_of_loss: shift(-52), sol_date: shift(-52 + 1460),
      incident_description:
        'Client slipped on a clear liquid in the produce aisle. No cones or warning signage. Store claims the spill was reported four minutes before the fall.',
      incident_location: 'Sunrise Grocers #218, produce aisle', incident_county: 'Orange',
      incident_state: 'FL', liability_status: 'Under Investigation', in_litigation: 0,
      attorney: 'Marcus Reyes', paralegal: 'Evan Cho',
      referral_source: 'Television', fee_percentage: 33.33,
      summary:
        'Constructive-notice fight. Surveillance preservation letter sent within 48 hours of sign-up; awaiting footage.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Renee', last_name: 'Barrett', dob: '1990-05-19',
        ssn_last4: '6603', gender: 'Female', address1: '881 Kaley St', city: 'Orlando',
        state: 'FL', zip: '32806', phone_mobile: '(407) 555-0156',
        email: 'renee.barrett@example.com', occupation: 'Restaurant Manager' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Sunrise Grocers, Inc.',
        address1: '4400 Commerce Center Dr', city: 'Tampa', state: 'FL', zip: '33619' },
    ],
    insurance: [
      { coverage_type: 'Commercial General Liability', carrier_name: 'Gulf Atlantic Risk',
        insured_name: 'Sunrise Grocers, Inc.', claim_number: 'GA-26-11902',
        adjuster_name: 'Tim Oyelaran', adjuster_phone: '(877) 555-0133',
        adjuster_email: 'toyelaran@example-carrier.com', status: 'Investigating',
        notes: 'Self-insured retention of $250k; adjuster is TPA.' },
    ],
    providers: [
      { provider_name: 'CareNow Urgent Care', provider_type: 'Primary Care',
        patient_name: 'Renee Barrett', first_treatment: shift(-51), last_treatment: shift(-51),
        visit_count: 1, billed_amount: 620, records_requested: shift(-30) },
      { provider_name: 'Kaley Street Chiropractic', provider_type: 'Chiropractor',
        patient_name: 'Renee Barrett', first_treatment: shift(-44), visit_count: 11,
        billed_amount: 2860, records_requested: shift(-10) },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'Billed to date', amount: 3480, verified: 0 },
    ],
    liens: [],
    expenses: [
      { expense_date: shift(-36), category: 'Investigation', payee: 'Kestrel Investigations',
        description: 'Store canvass and incident report retrieval', amount: 450 },
    ],
    negotiations: [],
    notes: [
      { note_date: shift(-5), category: 'Investigation', author: 'Evan Cho',
        subject: 'Surveillance footage still outstanding', pinned: 1,
        body: 'Third request to Gulf Atlantic for the 30 minutes of footage preceding the fall. Preservation letter went out on day 2 of representation, so spoliation is preserved if they lose it. Escalating to the adjuster\'s supervisor this week.' },
      { note_date: shift(-38), category: 'Client Meeting', author: 'Sheila Mott',
        subject: 'Sign-up',
        body: 'Client signed up in office. She has cell phone photos of the spill taken immediately after the fall showing no cones — this is the strongest evidence we have right now.' },
    ],
    deadlines: [
      { title: 'Escalate surveillance request to supervisor', deadline_type: 'Task',
        due_date: shift(3), assigned_to: 'Evan Cho', priority: 'High' },
      { title: 'Order records from Kaley Street Chiropractic', deadline_type: 'Records Follow-up',
        due_date: shift(14), assigned_to: 'Evan Cho', priority: 'Normal' },
    ],
    documents: [
      { title: 'Client cell phone photos (7)', doc_type: 'Photographs', doc_date: shift(-52),
        direction: 'Internal', uploaded_by: 'Sheila Mott' },
      { title: 'Evidence Preservation Letter', doc_type: 'Insurance Correspondence',
        doc_date: shift(-36), direction: 'Outgoing', uploaded_by: 'Evan Cho' },
      { title: 'Store Incident Report', doc_type: 'Other', doc_date: shift(-52),
        received_date: shift(-30), direction: 'Incoming', from_party: 'Sunrise Grocers',
        uploaded_by: 'Evan Cho' },
    ],
  },

  {
    case: {
      case_number: '2026-0023', case_name: 'Castellanos v. Prime Ridge Apartments',
      case_type: 'Dog Bite', status: 'Signed Up',
      date_opened: shift(-11), date_of_loss: shift(-17), sol_date: shift(-17 + 1460),
      incident_description:
        'Client was bitten on the forearm and thigh by a neighbor\'s dog in a common area. The dog had two prior documented complaints with management.',
      incident_location: 'Prime Ridge Apartments, dog park area', incident_county: 'Orange',
      incident_state: 'FL', liability_status: 'Clear', in_litigation: 0,
      attorney: 'Marcus Reyes', paralegal: 'Evan Cho',
      referral_source: 'Family / Friend', fee_percentage: 33.33,
      summary: 'New file. Florida strict liability statute applies to the dog owner; premises theory against management for prior notice.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Elena', last_name: 'Castellanos',
        dob: '1997-01-28', ssn_last4: '1148', gender: 'Female',
        address1: '2020 Prime Ridge Cir, Apt 114', city: 'Orlando', state: 'FL', zip: '32835',
        phone_mobile: '(407) 555-0119', email: 'e.castellanos@example.com',
        occupation: 'Veterinary Technician' },
      { role: 'Defendant', first_name: 'Grant', last_name: 'Weatherly',
        address1: '2020 Prime Ridge Cir, Apt 208', city: 'Orlando', state: 'FL', zip: '32835',
        notes: 'Dog owner. Renters policy suspected.' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Prime Ridge Apartments, LP',
        city: 'Orlando', state: 'FL', notes: 'Prior complaints theory — records requested.' },
    ],
    insurance: [
      { coverage_type: 'Homeowners', carrier_name: 'Unknown — investigating',
        insured_name: 'Grant Weatherly', status: 'Investigating',
        notes: 'Renters policy suspected. Sent statutory request for coverage disclosure.' },
    ],
    providers: [
      { provider_name: 'Orlando Health ER', provider_type: 'Emergency Room',
        patient_name: 'Elena Castellanos', first_treatment: shift(-17), last_treatment: shift(-17),
        visit_count: 1, billed_amount: 4380,
        diagnosis: 'Multiple puncture wounds, forearm laceration requiring 14 sutures',
        treatment_summary: 'Irrigation, sutures, rabies prophylaxis started.' },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'ER visit', amount: 4380, verified: 0 },
    ],
    liens: [],
    expenses: [],
    negotiations: [],
    notes: [
      { note_date: shift(-11), category: 'Client Meeting', author: 'Sheila Mott',
        subject: 'Sign-up and initial workup', pinned: 1,
        body: 'Signed up in office. Client has visible scarring on the forearm — scheduled clinical photographs at 30, 60 and 90 days to document the scar as it matures. She is a vet tech, which the defense will use; her testimony that this dog behaved abnormally actually helps us.' },
    ],
    deadlines: [
      { title: 'Request prior complaint records from Prime Ridge management',
        deadline_type: 'Records Follow-up', due_date: shift(5), assigned_to: 'Evan Cho',
        priority: 'High' },
      { title: 'Animal control records request', deadline_type: 'Records Follow-up',
        due_date: shift(7), assigned_to: 'Evan Cho', priority: 'Normal' },
      { title: '30-day scar photographs', deadline_type: 'Task', due_date: shift(13),
        assigned_to: 'Evan Cho', priority: 'Normal' },
    ],
    documents: [
      { title: 'Signed Retainer + HIPAA', doc_type: 'Retainer / Fee Agreement', doc_date: shift(-11),
        direction: 'Internal', uploaded_by: 'Sheila Mott' },
      { title: 'Initial injury photographs (12)', doc_type: 'Photographs', doc_date: shift(-16),
        direction: 'Internal', uploaded_by: 'Sheila Mott' },
    ],
  },

  {
    case: {
      case_number: '2026-0026', case_name: 'Delgado v. Ridgeway Contracting Group',
      case_type: 'Construction Accident', status: 'Records Collection',
      date_opened: shift(-95), date_of_loss: shift(-118), sol_date: shift(-118 + 1460),
      incident_description:
        'Client, a subcontractor\'s employee, was struck by a falling section of scaffold plank from an elevated deck that lacked toe boards and debris netting.',
      incident_location: 'Ridgeway Tower project, 14th floor', incident_county: 'Hillsborough',
      incident_state: 'FL', liability_status: 'Comparative Fault', comparative_fault_pct: 15,
      in_litigation: 0, attorney: 'Dana Whitcomb', paralegal: 'Priya Raman',
      referral_source: 'Attorney Referral', fee_percentage: 33.33,
      summary:
        'Third-party liability case alongside a workers compensation claim. OSHA citation issued to the general contractor. Comp lien will be significant.',
    },
    parties: [
      { role: 'Client', is_primary: 1, first_name: 'Rafael', last_name: 'Delgado', dob: '1988-10-16',
        ssn_last4: '9924', gender: 'Male', marital_status: 'Married',
        address1: '6612 N Rome Ave', city: 'Tampa', state: 'FL', zip: '33604',
        phone_mobile: '(813) 555-0164', occupation: 'Ironworker', employer: 'Sabal Steel Erectors' },
      { role: 'Defendant', party_kind: 'Company', company_name: 'Ridgeway Contracting Group, Inc.',
        address1: '5000 W Kennedy Blvd', city: 'Tampa', state: 'FL', zip: '33609',
        notes: 'General contractor. OSHA citation 1926.451(h) — falling object protection.' },
      { role: 'Employer', party_kind: 'Company', company_name: 'Sabal Steel Erectors, LLC',
        city: 'Tampa', state: 'FL', notes: 'Client\'s employer — workers comp immunity applies.' },
    ],
    insurance: [
      { coverage_type: 'Commercial General Liability', carrier_name: 'Tri-State Builders Mutual',
        insured_name: 'Ridgeway Contracting Group, Inc.', policy_number: 'TSB-4491023',
        claim_number: 'TS-26-33871', adjuster_name: 'Owen Marchetti',
        adjuster_phone: '(800) 555-0199', limit_per_occurrence: 2000000,
        limits_verified: 1, date_verified: shift(-70), status: 'Investigating' },
      { coverage_type: 'Workers Compensation', carrier_name: 'Summit Comp Carriers',
        insured_name: 'Sabal Steel Erectors, LLC', claim_number: 'WC-26-55210',
        adjuster_name: 'Gail Fontaine', adjuster_phone: '(888) 555-0177', status: 'Open',
        amount_paid: 74200, notes: 'Indemnity and medical being paid. Lien asserted.' },
    ],
    providers: [
      { provider_name: 'Tampa General Hospital', provider_type: 'Hospital',
        patient_name: 'Rafael Delgado', first_treatment: shift(-118), last_treatment: shift(-110),
        visit_count: 1, billed_amount: 96200, records_requested: shift(-80),
        records_received: shift(-55),
        diagnosis: 'Depressed skull fracture, subdural hematoma, left clavicle fracture',
        treatment_summary: 'Craniotomy performed. 8-day admission.' },
      { provider_name: 'Bayshore Neurology', provider_type: 'Neurologist',
        patient_name: 'Rafael Delgado', first_treatment: shift(-90), visit_count: 6,
        billed_amount: 12400, records_requested: shift(-20),
        diagnosis: 'Post-traumatic headache, cognitive deficits',
        treatment_summary: 'Neuropsych testing ordered.' },
    ],
    damages: [
      { damage_type: 'Past Medical Bills', description: 'Billed to date', amount: 108600, verified: 0 },
      { damage_type: 'Lost Wages', description: 'Out of work since date of loss',
        amount: 41200, verified: 0, notes: 'Partially offset by comp indemnity.' },
    ],
    liens: [
      { lien_type: 'Workers Compensation', lienholder: 'Summit Comp Carriers',
        account_number: 'WC-26-55210', amount_asserted: 74200, status: 'Asserted',
        contact_name: 'Gail Fontaine', contact_phone: '(888) 555-0177', date_asserted: shift(-60),
        notes: 'Will grow. Equitable distribution / Manfredo reduction argument to be made.' },
    ],
    expenses: [
      { expense_date: shift(-55), category: 'Medical Records', payee: 'TGH ROI',
        description: 'Admission chart and imaging', amount: 312.8 },
      { expense_date: shift(-75), category: 'Investigation', payee: 'Kestrel Investigations',
        description: 'OSHA file retrieval and site photographs', amount: 1100 },
    ],
    negotiations: [],
    notes: [
      { note_date: shift(-7), category: 'Medical Update', author: 'Priya Raman',
        subject: 'Neuropsych evaluation pending', pinned: 1,
        body: 'Bayshore ordered neuropsych testing — this is the pivot point of the case value. Cannot draft a demand until we have that report and know whether the cognitive deficits are permanent. Testing scheduled but the appointment is six weeks out.' },
      { note_date: shift(-75), category: 'Investigation', author: 'Dana Whitcomb',
        subject: 'OSHA citation obtained',
        body: 'OSHA cited Ridgeway under 1926.451(h) for failing to provide falling object protection. Citation became final and unappealed. This is strong evidence of negligence per se in our jurisdiction.' },
    ],
    deadlines: [
      { title: 'Follow up on neuropsych appointment', deadline_type: 'Client Follow-up',
        due_date: shift(8), assigned_to: 'Priya Raman', priority: 'Normal' },
      { title: 'Request updated comp lien ledger', deadline_type: 'Records Follow-up',
        due_date: shift(20), assigned_to: 'Priya Raman', priority: 'Normal' },
      { title: 'Obtain certified OSHA file', deadline_type: 'Records Follow-up',
        due_date: shift(-2), assigned_to: 'Priya Raman', priority: 'Normal',
        completed: 1, completed_date: shift(-4) },
    ],
    documents: [
      { title: 'OSHA Citation and Notification of Penalty', doc_type: 'Other', doc_date: shift(-80),
        direction: 'Incoming', from_party: 'OSHA', uploaded_by: 'Priya Raman' },
      { title: 'Site photographs (48)', doc_type: 'Photographs', doc_date: shift(-75),
        direction: 'Internal', uploaded_by: 'Priya Raman' },
      { title: 'TGH admission records', doc_type: 'Medical Records', doc_date: shift(-110),
        received_date: shift(-55), direction: 'Incoming', uploaded_by: 'Priya Raman' },
    ],
  },
];

export function seedCases() {
  for (const entry of CASES) {
    if (get('SELECT id FROM cases WHERE case_number = ?', [entry.case.case_number])) continue;
    const created = insertRow('cases', CASE_COLUMNS, entry.case);
    for (const [key, cfg] of Object.entries(RESOURCES)) {
      const rows = entry[key] || [];
      for (const row of rows) {
        const cols = [...cfg.columns, 'case_id'];
        insertRow(cfg.table, cols, { ...row, case_id: created.id });
      }
    }
  }
}

function wipe() {
  for (const cfg of Object.values(RESOURCES)) run(`DELETE FROM ${cfg.table}`);
  run('DELETE FROM cases');
}

export function seed({ force = false } = {}) {
  seedLookups();
  seedStaff();
  if (force) wipe();
  const { n } = get('SELECT COUNT(*) AS n FROM cases');
  if (n === 0) seedCases();
  return {
    cases: get('SELECT COUNT(*) AS n FROM cases').n,
    parties: get('SELECT COUNT(*) AS n FROM parties').n,
    lookups: get('SELECT COUNT(*) AS n FROM lookup_values').n,
    staff: get('SELECT COUNT(*) AS n FROM users').n,
  };
}

const invokedDirectly =
  process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const result = seed({ force: FORCE });
  console.log(
    `Seeded: ${result.cases} cases, ${result.parties} parties, ` +
    `${result.staff} staff, ${result.lookups} code-table values.`,
  );
}
