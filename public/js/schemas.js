/* Form definitions. Field names match the server column whitelists exactly. */

export const caseFields = [
  { type: 'section', label: 'Case Identification' },
  { name: 'case_number', label: 'Case Number', type: 'text', span: 2 },
  { name: 'case_name', label: 'Case Name / Style', type: 'text', span: 6,
    placeholder: 'Rodriguez v. Kellerman Freight Lines' },
  { name: 'case_type', label: 'Case Type', type: 'select', lookup: 'case_type', span: 4 },
  { name: 'status', label: 'Status', type: 'select', lookup: 'case_status', span: 3 },
  { name: 'date_opened', label: 'Date Opened', type: 'date', span: 3 },
  { name: 'date_of_loss', label: 'Date of Loss', type: 'date', span: 3 },
  { name: 'date_closed', label: 'Date Closed', type: 'date', span: 3 },

  { type: 'section', label: 'Statute of Limitations' },
  { name: 'sol_date', label: 'SOL Date', type: 'date', span: 3 },
  { name: 'sol_satisfied', label: 'SOL satisfied (suit filed / tolled)', type: 'checkbox', span: 4 },
  { name: 'sol_notes', label: 'SOL Notes', type: 'text', span: 5,
    placeholder: 'Tolling agreements, notice requirements, minority tolling…' },

  { type: 'section', label: 'Incident' },
  { name: 'incident_location', label: 'Location of Incident', type: 'text', span: 6 },
  { name: 'incident_county', label: 'County', type: 'text', span: 3 },
  { name: 'incident_state', label: 'State', type: 'text', span: 3 },
  { name: 'police_report_number', label: 'Police / Incident Report No.', type: 'text', span: 4 },
  { name: 'liability_status', label: 'Liability', type: 'select', lookup: 'liability_status', span: 4 },
  { name: 'comparative_fault_pct', label: 'Comparative Fault %', type: 'percent', span: 4 },
  { name: 'incident_description', label: 'Description of Incident', type: 'textarea', span: 12, rows: 4 },

  { type: 'section', label: 'Litigation' },
  { name: 'in_litigation', label: 'Case is in litigation', type: 'checkbox', span: 3 },
  { name: 'court', label: 'Court', type: 'text', span: 5 },
  { name: 'docket_number', label: 'Docket / Case No.', type: 'text', span: 4 },
  { name: 'judge', label: 'Judge', type: 'text', span: 4 },
  { name: 'date_filed', label: 'Date Filed', type: 'date', span: 4 },
  { name: 'trial_date', label: 'Trial Date', type: 'date', span: 4 },

  { type: 'section', label: 'Assignment & Fee' },
  { name: 'attorney', label: 'Responsible Attorney', type: 'select', staff: true, span: 4 },
  { name: 'paralegal', label: 'Paralegal / Case Manager', type: 'select', staff: true, span: 4 },
  { name: 'referral_source', label: 'Referral Source', type: 'select', lookup: 'referral_source', span: 4 },
  { name: 'fee_percentage', label: 'Attorney Fee %', type: 'percent', span: 3 },
  { name: 'settlement_amount', label: 'Settlement Amount', type: 'money', span: 3 },
  { name: 'settlement_date', label: 'Settlement Date', type: 'date', span: 3 },

  { type: 'section', label: 'Case Summary' },
  { name: 'summary', label: 'Summary', type: 'textarea', span: 12, rows: 4,
    placeholder: 'Posture, strengths, weaknesses, strategy…' },
];

/** Trimmed field set for the "New Case" modal. */
export const newCaseFields = [
  { name: 'case_name', label: 'Case Name / Style', type: 'text', span: 8,
    placeholder: 'Client v. Defendant' },
  { name: 'case_type', label: 'Case Type', type: 'select', lookup: 'case_type', span: 4 },
  { name: 'status', label: 'Status', type: 'select', lookup: 'case_status', span: 4 },
  { name: 'date_of_loss', label: 'Date of Loss', type: 'date', span: 4 },
  { name: 'sol_date', label: 'SOL Date', type: 'date', span: 4 },
  { name: 'attorney', label: 'Responsible Attorney', type: 'select', staff: true, span: 6 },
  { name: 'paralegal', label: 'Paralegal / Case Manager', type: 'select', staff: true, span: 6 },
  { name: 'referral_source', label: 'Referral Source', type: 'select', lookup: 'referral_source', span: 6 },
  { name: 'fee_percentage', label: 'Attorney Fee %', type: 'percent', span: 6 },
  { name: 'incident_description', label: 'Description of Incident', type: 'textarea', span: 12, rows: 3 },
];

export const partyFields = [
  { type: 'section', label: 'Role' },
  { name: 'role', label: 'Role in Case', type: 'select', lookup: 'party_role', span: 4 },
  { name: 'party_kind', label: 'Person or Company', type: 'select',
    options: ['Person', 'Company'], span: 4 },
  { name: 'is_primary', label: 'Primary contact for this case', type: 'checkbox', span: 4 },

  { type: 'section', label: 'Name' },
  { name: 'prefix', label: 'Prefix', type: 'text', span: 2, placeholder: 'Mr./Ms./Dr.' },
  { name: 'first_name', label: 'First Name', type: 'text', span: 3 },
  { name: 'middle_name', label: 'Middle', type: 'text', span: 2 },
  { name: 'last_name', label: 'Last Name', type: 'text', span: 3 },
  { name: 'suffix', label: 'Suffix', type: 'text', span: 2, placeholder: 'Jr./III' },
  { name: 'company_name', label: 'Company / Organization', type: 'text', span: 12 },

  { type: 'section', label: 'Contact' },
  { name: 'phone_mobile', label: 'Mobile Phone', type: 'tel', span: 3 },
  { name: 'phone_home', label: 'Home Phone', type: 'tel', span: 3 },
  { name: 'phone_work', label: 'Work Phone', type: 'tel', span: 3 },
  { name: 'fax', label: 'Fax', type: 'tel', span: 3 },
  { name: 'email', label: 'Email', type: 'email', span: 6 },
  { name: 'address1', label: 'Address', type: 'text', span: 6 },
  { name: 'address2', label: 'Address 2', type: 'text', span: 4 },
  { name: 'city', label: 'City', type: 'text', span: 4 },
  { name: 'state', label: 'State', type: 'text', span: 2 },
  { name: 'zip', label: 'ZIP', type: 'text', span: 2 },

  { type: 'section', label: 'Personal Details' },
  { name: 'dob', label: 'Date of Birth', type: 'date', span: 3 },
  { name: 'ssn_last4', label: 'SSN (last 4)', type: 'text', span: 2, placeholder: '####' },
  { name: 'gender', label: 'Gender', type: 'text', span: 3 },
  { name: 'marital_status', label: 'Marital Status', type: 'text', span: 4 },
  { name: 'occupation', label: 'Occupation', type: 'text', span: 4 },
  { name: 'employer', label: 'Employer', type: 'text', span: 4 },
  { name: 'drivers_license', label: "Driver's License", type: 'text', span: 3 },
  { name: 'dl_state', label: 'DL State', type: 'text', span: 1 },
  { name: 'represented_by', label: 'Represented By (counsel)', type: 'text', span: 6 },

  { type: 'section', label: 'Notes' },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 3 },
];

export const insuranceFields = [
  { type: 'section', label: 'Coverage' },
  { name: 'coverage_type', label: 'Coverage Type', type: 'select', lookup: 'coverage_type', span: 4 },
  { name: 'carrier_name', label: 'Carrier', type: 'text', span: 5 },
  { name: 'status', label: 'Claim Status', type: 'select', lookup: 'insurance_status', span: 3 },
  { name: 'insured_name', label: 'Named Insured', type: 'text', span: 4 },
  { name: 'policy_number', label: 'Policy Number', type: 'text', span: 4 },
  { name: 'claim_number', label: 'Claim Number', type: 'text', span: 4 },

  { type: 'section', label: 'Limits' },
  { name: 'limit_per_person', label: 'Limit — Per Person', type: 'money', span: 3 },
  { name: 'limit_per_occurrence', label: 'Limit — Per Occurrence', type: 'money', span: 3 },
  { name: 'deductible', label: 'Deductible', type: 'money', span: 2 },
  { name: 'amount_paid', label: 'Amount Paid / Tendered', type: 'money', span: 2 },
  { name: 'limits_verified', label: 'Limits verified', type: 'checkbox', span: 2 },
  { name: 'date_verified', label: 'Date Verified', type: 'date', span: 3 },

  { type: 'section', label: 'Adjuster' },
  { name: 'adjuster_name', label: 'Adjuster', type: 'text', span: 4 },
  { name: 'adjuster_phone', label: 'Phone', type: 'tel', span: 3 },
  { name: 'adjuster_ext', label: 'Ext.', type: 'text', span: 2 },
  { name: 'adjuster_fax', label: 'Fax', type: 'tel', span: 3 },
  { name: 'adjuster_email', label: 'Email', type: 'email', span: 6 },

  { type: 'section', label: 'Carrier Address' },
  { name: 'address1', label: 'Address', type: 'text', span: 6 },
  { name: 'city', label: 'City', type: 'text', span: 3 },
  { name: 'state', label: 'State', type: 'text', span: 1 },
  { name: 'zip', label: 'ZIP', type: 'text', span: 2 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 3 },
];

export const providerFields = [
  { type: 'section', label: 'Provider' },
  { name: 'provider_name', label: 'Provider Name', type: 'text', span: 6 },
  { name: 'provider_type', label: 'Type', type: 'select', lookup: 'provider_type', span: 3 },
  { name: 'patient_name', label: 'Patient', type: 'text', span: 3 },

  { type: 'section', label: 'Treatment' },
  { name: 'first_treatment', label: 'First Treatment', type: 'date', span: 3 },
  { name: 'last_treatment', label: 'Last Treatment', type: 'date', span: 3 },
  { name: 'visit_count', label: 'Visits', type: 'number', span: 2 },
  { name: 'diagnosis', label: 'Diagnosis', type: 'text', span: 4 },
  { name: 'treatment_summary', label: 'Treatment Summary', type: 'textarea', span: 12, rows: 3 },

  { type: 'section', label: 'Billing' },
  { name: 'billed_amount', label: 'Billed', type: 'money', span: 3 },
  { name: 'paid_amount', label: 'Paid', type: 'money', span: 3 },
  { name: 'adjusted_amount', label: 'Adjusted / Written Off', type: 'money', span: 3 },

  { type: 'section', label: 'Records & Bills Requested' },
  { name: 'records_requested', label: 'Records Requested', type: 'date', span: 3 },
  { name: 'records_received', label: 'Records Received', type: 'date', span: 3 },
  { name: 'bills_requested', label: 'Bills Requested', type: 'date', span: 3 },
  { name: 'bills_received', label: 'Bills Received', type: 'date', span: 3 },

  { type: 'section', label: 'Contact' },
  { name: 'address1', label: 'Address', type: 'text', span: 5 },
  { name: 'city', label: 'City', type: 'text', span: 3 },
  { name: 'state', label: 'State', type: 'text', span: 1 },
  { name: 'zip', label: 'ZIP', type: 'text', span: 3 },
  { name: 'phone', label: 'Phone', type: 'tel', span: 3 },
  { name: 'fax', label: 'Fax', type: 'tel', span: 3 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 2 },
];

export const damageFields = [
  { name: 'damage_type', label: 'Damage Type', type: 'select', lookup: 'damage_type', span: 5 },
  { name: 'amount', label: 'Amount', type: 'money', span: 3 },
  { name: 'date_incurred', label: 'Date Incurred', type: 'date', span: 4 },
  { name: 'description', label: 'Description', type: 'text', span: 9 },
  { name: 'verified', label: 'Verified / documented', type: 'checkbox', span: 3 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 2 },
];

export const lienFields = [
  { name: 'lien_type', label: 'Lien Type', type: 'select', lookup: 'lien_type', span: 5 },
  { name: 'lienholder', label: 'Lienholder', type: 'text', span: 4 },
  { name: 'status', label: 'Status', type: 'select', lookup: 'lien_status', span: 3 },
  { name: 'account_number', label: 'Account / Claim No.', type: 'text', span: 4 },
  { name: 'amount_asserted', label: 'Amount Asserted', type: 'money', span: 3 },
  { name: 'amount_negotiated', label: 'Negotiated To', type: 'money', span: 2 },
  { name: 'amount_final', label: 'Final Payoff', type: 'money', span: 3 },
  { name: 'date_asserted', label: 'Date Asserted', type: 'date', span: 3 },
  { name: 'date_resolved', label: 'Date Resolved', type: 'date', span: 3 },

  { type: 'section', label: 'Lien Contact' },
  { name: 'contact_name', label: 'Contact Name', type: 'text', span: 4 },
  { name: 'contact_phone', label: 'Phone', type: 'tel', span: 4 },
  { name: 'contact_email', label: 'Email', type: 'email', span: 4 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 2 },
];

export const expenseFields = [
  { name: 'expense_date', label: 'Date', type: 'date', span: 3 },
  { name: 'category', label: 'Category', type: 'select', lookup: 'expense_category', span: 4 },
  { name: 'amount', label: 'Amount', type: 'money', span: 2 },
  { name: 'check_number', label: 'Check No.', type: 'text', span: 3 },
  { name: 'payee', label: 'Payee', type: 'text', span: 5 },
  { name: 'description', label: 'Description', type: 'text', span: 7 },
  { name: 'reimbursable', label: 'Reimbursable from settlement', type: 'checkbox', span: 6 },
];

export const negotiationFields = [
  { name: 'entry_date', label: 'Date', type: 'date', span: 3 },
  { name: 'entry_type', label: 'Type', type: 'select', lookup: 'negotiation_type', span: 4 },
  { name: 'amount', label: 'Amount', type: 'money', span: 3 },
  { name: 'carrier', label: 'Carrier', type: 'text', span: 5 },
  { name: 'made_by', label: 'Made By', type: 'text', span: 4 },
  { name: 'response', label: 'Response / Outcome', type: 'text', span: 5 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 3 },
];

export const noteFields = [
  { name: 'note_date', label: 'Date', type: 'date', span: 3 },
  { name: 'category', label: 'Category', type: 'select', lookup: 'note_category', span: 4 },
  { name: 'author', label: 'Author', type: 'select', staff: true, span: 5 },
  { name: 'subject', label: 'Subject', type: 'text', span: 9 },
  { name: 'pinned', label: 'Pin to top', type: 'checkbox', span: 3 },
  { name: 'body', label: 'Note', type: 'textarea', span: 12, rows: 8 },
];

export const documentFields = [
  { name: 'title', label: 'Title', type: 'text', span: 8 },
  { name: 'doc_type', label: 'Document Type', type: 'select', lookup: 'doc_type', span: 4 },
  { name: 'doc_date', label: 'Document Date', type: 'date', span: 3 },
  { name: 'received_date', label: 'Date Received', type: 'date', span: 3 },
  { name: 'direction', label: 'Direction', type: 'select',
    options: ['Incoming', 'Outgoing', 'Internal'], span: 3 },
  { name: 'uploaded_by', label: 'Filed By', type: 'select', staff: true, span: 3 },
  { name: 'from_party', label: 'From / To', type: 'text', span: 6 },
  { name: 'description', label: 'Description', type: 'textarea', span: 12, rows: 3 },
];

export const deadlineFields = [
  { name: 'title', label: 'Title', type: 'text', span: 8 },
  { name: 'deadline_type', label: 'Type', type: 'select', lookup: 'deadline_type', span: 4 },
  { name: 'due_date', label: 'Due Date', type: 'date', span: 3 },
  { name: 'due_time', label: 'Time', type: 'time', span: 2 },
  { name: 'priority', label: 'Priority', type: 'select',
    options: ['High', 'Normal', 'Low'], span: 3 },
  { name: 'assigned_to', label: 'Assigned To', type: 'select', staff: true, span: 4 },
  { name: 'completed', label: 'Completed', type: 'checkbox', span: 3 },
  { name: 'completed_date', label: 'Date Completed', type: 'date', span: 3 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 12, rows: 3 },
];
