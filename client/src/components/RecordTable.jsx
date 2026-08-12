import { useEffect, useRef, useState, useCallback } from "react";
import { getRecords, deleteRecord, createRecord, updateRecord, getFields } from "../api";
import RecordFormModal from "./RecordFormModal";

const PAGE_SIZE = 20;

export default function RecordTable({ objectName }) {
  const [fields, setFields] = useState([]);
  const [records, setRecords] = useState([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | 'view' | null
  const [activeRecord, setActiveRecord] = useState(null);
  const scrollContainerRef = useRef(null);

  // Reset everything whenever the selected object changes
  useEffect(() => {
    setRecords([]);
    setOffset(0);
    setHasMore(true);
    getFields(objectName).then(setFields);
  }, [objectName]);

  const loadMore = useCallback(async () => {
    if (loading || !hasMore) return;
    setLoading(true);
    try {
      const data = await getRecords(objectName, offset, PAGE_SIZE);
      setRecords((prev) => [...prev, ...data.records]);
      setOffset((prev) => prev + data.records.length);
      setHasMore(data.hasMore);
    } finally {
      setLoading(false);
    }
  }, [objectName, offset, hasMore, loading]);

  // Initial load when fields (i.e. object) become ready
  useEffect(() => {
    if (fields.length > 0 && records.length === 0 && hasMore) {
      loadMore();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fields]);

  // Infinite scroll: load next 20 when the user scrolls near the bottom
  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 100) {
      loadMore();
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    await deleteRecord(objectName, id);
    setRecords((prev) => prev.filter((r) => r.Id !== id));
  };

  const handleSave = async (payload) => {
    if (modalMode === "create") {
      const created = await createRecord(objectName, payload);
      setRecords((prev) => [{ Id: created.id, ...payload }, ...prev]);
    } else if (modalMode === "edit") {
      await updateRecord(objectName, activeRecord.Id, payload);
      setRecords((prev) =>
        prev.map((r) => (r.Id === activeRecord.Id ? { ...r, ...payload } : r))
      );
    }
    setModalMode(null);
    setActiveRecord(null);
  };

  if (fields.length === 0) return <p>Loading field metadata...</p>;

  const columns = fields.filter((f) => f.name !== "Id" || true); // show Id too

  return (
    <div className="record-table-wrapper">
      <div className="table-header">
        <h2>{objectName} Records</h2>
        <button className="btn btn-primary" onClick={() => setModalMode("create")}>
          + New {objectName}
        </button>
      </div>

      <div className="scroll-container" ref={scrollContainerRef} onScroll={handleScroll}>
        <table>
          <thead>
            <tr>
              {columns.map((f) => (
                <th key={f.name}>{f.label}</th>
              ))}
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec) => (
              <tr key={rec.Id}>
                {columns.map((f) => (
                  <td key={f.name}>{String(rec[f.name] ?? "")}</td>
                ))}
                <td className="actions-cell">
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      setActiveRecord(rec);
                      setModalMode("view");
                    }}
                  >
                    View
                  </button>
                  <button
                    className="btn btn-small"
                    onClick={() => {
                      setActiveRecord(rec);
                      setModalMode("edit");
                    }}
                  >
                    Edit
                  </button>
                  <button className="btn btn-small btn-danger" onClick={() => handleDelete(rec.Id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {loading && <p className="loading-row">Loading more records...</p>}
        {!hasMore && records.length > 0 && <p className="loading-row">No more records.</p>}
        {!loading && records.length === 0 && <p className="loading-row">No records found.</p>}
      </div>

      {(modalMode === "create" || modalMode === "edit") && (
        <RecordFormModal
          objectName={objectName}
          fields={fields}
          record={modalMode === "edit" ? activeRecord : null}
          onClose={() => {
            setModalMode(null);
            setActiveRecord(null);
          }}
          onSave={handleSave}
        />
      )}

      {modalMode === "view" && activeRecord && (
        <div className="modal-overlay" onClick={() => setModalMode(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>View {objectName}</h2>
            {fields.map((f) => (
              <div className="form-row" key={f.name}>
                <label>{f.label}</label>
                <p>{String(activeRecord[f.name] ?? "-")}</p>
              </div>
            ))}
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => setModalMode(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
