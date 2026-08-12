import { useState } from "react";

export default function RecordFormModal({ objectName, fields, record, onClose, onSave }) {
  const isEdit = Boolean(record);
  const editableFields = fields.filter((f) => f.editable);

  const [formData, setFormData] = useState(() => {
    const initial = {};
    editableFields.forEach((f) => {
      initial[f.name] = record ? record[f.name] ?? "" : "";
    });
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = (name, value) => {
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      // Strip empty strings so we don't send blank values Salesforce might reject
      const payload = {};
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== "") payload[k] = v;
      });
      await onSave(payload);
    } catch (err) {
      setError(err.response?.data?.error?.[0]?.message || err.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>
          {isEdit ? "Edit" : "New"} {objectName}
        </h2>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          {editableFields.map((f) => (
            <div className="form-row" key={f.name}>
              <label>
                {f.label}
                {f.required && <span className="required">*</span>}
              </label>
              {f.type === "textarea" ? (
                <textarea
                  value={formData[f.name]}
                  required={f.required}
                  onChange={(e) => handleChange(f.name, e.target.value)}
                />
              ) : (
                <input
                  type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                  value={formData[f.name]}
                  required={f.required}
                  onChange={(e) => handleChange(f.name, e.target.value)}
                />
              )}
            </div>
          ))}
          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
