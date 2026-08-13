import { api } from './api.js';
import { toast, recordEditor } from './ui.js';
import { newCaseFields } from './schemas.js';
import { today } from './util.js';

/** Open the "new case" modal; navigates to the new case on success. */
export function openNewCase() {
  recordEditor({
    title: 'Open a New Case',
    fields: newCaseFields,
    record: { status: 'Intake', fee_percentage: 33.33, date_opened: today() },
    async onSave(data) {
      if (!data.case_name) throw new Error('Case name is required.');
      const created = await api.createCase(data);
      toast(`Case ${created.case_number} opened.`);
      location.hash = `#/cases/${created.id}`;
    },
  });
}
