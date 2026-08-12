/**
 * Field configuration per Salesforce standard object.
 *
 * The assignment requires "minimum 5, maximum 10" fields to be shown per
 * object. Salesforce's describe() call returns 40+ fields for these
 * objects, so instead of dumping everything, we curate a sensible subset
 * per object here. The `editable` flag controls whether a field shows up
 * in the create/edit form (Id, and system/calculated fields are read-only).
 */

export const OBJECT_FIELDS = {
  Account: [
    { name: "Id", label: "Account ID", editable: false },
    { name: "Name", label: "Account Name", editable: true, required: true },
    { name: "Industry", label: "Industry", editable: true },
    { name: "Phone", label: "Phone", editable: true },
    { name: "Website", label: "Website", editable: true },
    { name: "BillingCity", label: "Billing City", editable: true },
    { name: "AnnualRevenue", label: "Annual Revenue", editable: true, type: "number" },
    { name: "Type", label: "Type", editable: true },
  ],
  Opportunity: [
    { name: "Id", label: "Opportunity ID", editable: false },
    { name: "Name", label: "Opportunity Name", editable: true, required: true },
    { name: "StageName", label: "Stage", editable: true, required: true },
    { name: "CloseDate", label: "Close Date", editable: true, required: true, type: "date" },
    { name: "Amount", label: "Amount", editable: true, type: "number" },
    { name: "Probability", label: "Probability (%)", editable: true, type: "number" },
    { name: "Type", label: "Type", editable: true },
  ],
  Lead: [
    { name: "Id", label: "Lead ID", editable: false },
    { name: "FirstName", label: "First Name", editable: true },
    { name: "LastName", label: "Last Name", editable: true, required: true },
    { name: "Company", label: "Company", editable: true, required: true },
    { name: "Email", label: "Email", editable: true },
    { name: "Phone", label: "Phone", editable: true },
    { name: "Status", label: "Status", editable: true },
    { name: "LeadSource", label: "Lead Source", editable: true },
  ],
  Contact: [
    { name: "Id", label: "Contact ID", editable: false },
    { name: "FirstName", label: "First Name", editable: true },
    { name: "LastName", label: "Last Name", editable: true, required: true },
    { name: "Email", label: "Email", editable: true },
    { name: "Phone", label: "Phone", editable: true },
    { name: "Title", label: "Title", editable: true },
    { name: "MailingCity", label: "Mailing City", editable: true },
  ],
  Case: [
    { name: "Id", label: "Case ID", editable: false },
    { name: "Subject", label: "Subject", editable: true, required: true },
    { name: "Status", label: "Status", editable: true, required: true },
    { name: "Priority", label: "Priority", editable: true },
    { name: "Origin", label: "Origin", editable: true },
    { name: "Description", label: "Description", editable: true, type: "textarea" },
  ],
};

export const SUPPORTED_OBJECTS = Object.keys(OBJECT_FIELDS);

export function getFieldsFor(objectName) {
  const fields = OBJECT_FIELDS[objectName];
  if (!fields) {
    throw new Error(`Unsupported object: ${objectName}`);
  }
  return fields;
}
