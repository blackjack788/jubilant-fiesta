/**
 * Column whitelists for every case sub-resource. The generic CRUD routes in
 * index.js will only ever read or write columns named here, so a client can
 * never set id, case_id or created_at directly.
 */

export const CASE_COLUMNS = [
  'case_number', 'case_name', 'case_type', 'status', 'date_opened', 'date_of_loss',
  'date_closed', 'sol_date', 'sol_satisfied', 'sol_notes', 'incident_description',
  'incident_location', 'incident_county', 'incident_state', 'police_report_number',
  'liability_status', 'comparative_fault_pct', 'in_litigation', 'court', 'docket_number',
  'judge', 'date_filed', 'trial_date', 'attorney', 'paralegal', 'referral_source',
  'fee_percentage', 'settlement_amount', 'settlement_date', 'summary',
];

export const RESOURCES = {
  parties: {
    table: 'parties',
    order: 'is_primary DESC, role, last_name, company_name',
    columns: [
      'role', 'party_kind', 'is_primary', 'prefix', 'first_name', 'middle_name',
      'last_name', 'suffix', 'company_name', 'dob', 'ssn_last4', 'gender',
      'marital_status', 'address1', 'address2', 'city', 'state', 'zip',
      'phone_mobile', 'phone_home', 'phone_work', 'fax', 'email', 'occupation',
      'employer', 'drivers_license', 'dl_state', 'represented_by', 'notes',
    ],
  },
  insurance: {
    table: 'insurance',
    order: 'coverage_type, carrier_name',
    columns: [
      'coverage_type', 'carrier_name', 'insured_name', 'policy_number', 'claim_number',
      'adjuster_name', 'adjuster_phone', 'adjuster_ext', 'adjuster_email', 'adjuster_fax',
      'limit_per_person', 'limit_per_occurrence', 'deductible', 'limits_verified',
      'date_verified', 'status', 'amount_paid', 'address1', 'city', 'state', 'zip', 'notes',
    ],
  },
  providers: {
    table: 'providers',
    order: 'first_treatment, provider_name',
    columns: [
      'provider_name', 'provider_type', 'patient_name', 'first_treatment', 'last_treatment',
      'visit_count', 'billed_amount', 'paid_amount', 'adjusted_amount', 'records_requested',
      'records_received', 'bills_requested', 'bills_received', 'address1', 'city', 'state',
      'zip', 'phone', 'fax', 'diagnosis', 'treatment_summary', 'notes',
    ],
  },
  damages: {
    table: 'damages',
    order: 'damage_type, date_incurred',
    columns: ['damage_type', 'description', 'amount', 'date_incurred', 'verified', 'notes'],
  },
  liens: {
    table: 'liens',
    order: 'lien_type, lienholder',
    columns: [
      'lien_type', 'lienholder', 'account_number', 'amount_asserted', 'amount_negotiated',
      'amount_final', 'status', 'contact_name', 'contact_phone', 'contact_email',
      'date_asserted', 'date_resolved', 'notes',
    ],
  },
  expenses: {
    table: 'expenses',
    order: 'expense_date DESC, id DESC',
    columns: [
      'expense_date', 'category', 'payee', 'description', 'amount', 'reimbursable',
      'check_number',
    ],
  },
  negotiations: {
    table: 'negotiations',
    order: 'entry_date DESC, id DESC',
    columns: ['entry_date', 'entry_type', 'amount', 'carrier', 'made_by', 'response', 'notes'],
  },
  notes: {
    table: 'notes',
    order: 'pinned DESC, note_date DESC, id DESC',
    columns: ['note_date', 'category', 'author', 'subject', 'body', 'pinned'],
  },
  documents: {
    table: 'documents',
    order: 'doc_date DESC, id DESC',
    columns: [
      'title', 'doc_type', 'doc_date', 'received_date', 'from_party', 'direction',
      'description', 'uploaded_by',
    ],
  },
  deadlines: {
    table: 'deadlines',
    order: 'completed, due_date, id',
    columns: [
      'title', 'deadline_type', 'due_date', 'due_time', 'assigned_to', 'priority',
      'completed', 'completed_date', 'notes',
    ],
  },
};

/** Default code tables. Editable at runtime through the lookup_values table. */
export const DEFAULT_LOOKUPS = {
  case_type: [
    'Auto Negligence', 'Trucking / Commercial Vehicle', 'Motorcycle', 'Pedestrian',
    'Bicycle', 'Premises Liability', 'Slip & Fall', 'Dog Bite', 'Products Liability',
    'Medical Malpractice', 'Nursing Home Negligence', 'Construction Accident',
    'Wrongful Death', 'Workers Compensation', 'Rideshare', 'Uninsured Motorist', 'Other',
  ],
  case_status: [
    'Intake', 'Signed Up', 'Investigation', 'Treating', 'Records Collection',
    'Demand Prepared', 'Demand Sent', 'Negotiation', 'Litigation', 'Discovery',
    'Mediation', 'Trial Set', 'Settled', 'Disbursement', 'Closed', 'Declined', 'Referred Out',
  ],
  party_role: [
    'Client', 'Co-Plaintiff', 'Minor Client', 'Guardian', 'Spouse', 'Defendant',
    'Co-Defendant', 'Defense Attorney', 'Defense Firm', 'Adjuster', 'Witness',
    'Expert Witness', 'Investigating Officer', 'Police Department', 'Employer',
    'Medical Provider', 'Lienholder', 'Prior Attorney', 'Emergency Contact', 'Other',
  ],
  coverage_type: [
    'BI Liability', 'Property Damage', 'Uninsured Motorist (UM)',
    'Underinsured Motorist (UIM)', 'PIP / No-Fault', 'MedPay', 'Umbrella / Excess',
    'Health Insurance', 'Workers Compensation', 'Commercial General Liability',
    'Homeowners', 'Dram Shop', 'Other',
  ],
  insurance_status: ['Open', 'Investigating', 'Liability Accepted', 'Liability Denied', 'Tendered', 'Exhausted', 'Closed'],
  provider_type: [
    'Emergency Room', 'Hospital', 'Ambulance / EMS', 'Primary Care', 'Chiropractor',
    'Physical Therapy', 'Orthopedist', 'Neurologist', 'Pain Management', 'Surgery Center',
    'Imaging / Radiology', 'Psychologist / Psychiatrist', 'Dentist', 'Pharmacy',
    'Life Care Planner', 'Other',
  ],
  note_category: [
    'Phone Call', 'Email', 'Client Meeting', 'Voicemail', 'Text Message', 'Status Update',
    'Medical Update', 'Insurance Contact', 'Court / Litigation', 'Investigation',
    'Settlement', 'Internal Memo', 'Task Follow-up',
  ],
  doc_type: [
    'Retainer / Fee Agreement', 'HIPAA Authorization', 'Letter of Representation',
    'Police / Crash Report', 'Medical Records', 'Medical Bills', 'Wage Loss Verification',
    'Photographs', 'Video', 'Property Damage Estimate', 'Demand Package',
    'Insurance Correspondence', 'Client Correspondence', 'Pleadings', 'Discovery',
    'Deposition Transcript', 'Expert Report', 'Lien / Subrogation', 'Settlement Agreement',
    'Release', 'Disbursement Statement', 'Other',
  ],
  deadline_type: [
    'Statute of Limitations', 'Notice of Claim', 'Court Hearing', 'Trial', 'Deposition',
    'Mediation', 'Arbitration', 'Discovery Due', 'IME / DME', 'Records Follow-up',
    'Client Follow-up', 'Demand Deadline', 'Filing Deadline', 'Task',
  ],
  damage_type: [
    'Past Medical Bills', 'Future Medical Care', 'Lost Wages', 'Loss of Earning Capacity',
    'Property Damage', 'Rental / Loss of Use', 'Out of Pocket', 'Household Services',
    'Funeral Expenses', 'Other Economic',
  ],
  lien_type: [
    'Health Insurance / Subrogation', 'Medicare', 'Medicaid', 'ERISA Plan', 'TRICARE / VA',
    'Hospital Lien', 'Provider Balance', 'Letter of Protection', 'Workers Compensation',
    'Child Support', 'Prior Attorney Lien', 'Medical Funding Company', 'Other',
  ],
  lien_status: ['Asserted', 'Verifying', 'Negotiating', 'Reduced', 'Resolved', 'Waived', 'Disputed'],
  expense_category: [
    'Filing Fee', 'Service of Process', 'Medical Records', 'Police Report', 'Expert Fee',
    'Deposition / Court Reporter', 'Investigation', 'Mediation Fee', 'Postage / Courier',
    'Travel', 'Trial Exhibit', 'Other',
  ],
  negotiation_type: [
    'Demand', 'Offer', 'Counter-Demand', 'Counter-Offer', 'Policy Limits Demand',
    'Mediation Number', 'High-Low', 'Final Offer', 'Accepted',
  ],
  liability_status: ['Clear', 'Disputed', 'Comparative Fault', 'Adverse', 'Under Investigation'],
  staff_role: ['Attorney', 'Paralegal', 'Case Manager', 'Intake Specialist', 'Administrator'],
  referral_source: [
    'Former Client', 'Attorney Referral', 'Family / Friend', 'Website', 'Google Search',
    'Social Media', 'Television', 'Billboard', 'Chiropractor', 'Walk-In', 'Other',
  ],
};
