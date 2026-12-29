import { useState, type ReactNode } from 'react';
import { ConfirmDialog, FormFields, Modal, missingRequired, type FieldSpec } from './ui';

/** Generic create / edit dialog with delete-with-confirmation. */
export function RecordEditor<T extends Record<string, unknown>>({ title, fields, initial, onSave, onDelete, onClose, extra, deleteName }: {
  title: string;
  fields: FieldSpec[];
  initial: T;
  onSave: (v: T) => void;
  onDelete?: () => void;
  onClose: () => void;
  extra?: (v: T, set: (k: string, val: unknown) => void) => ReactNode;
  deleteName?: string;
}) {
  const [v, setV] = useState<T>(initial);
  const [err, setErr] = useState('');
  const [confirm, setConfirm] = useState(false);
  const set = (k: string, val: unknown) => setV((p) => ({ ...p, [k]: val }));
  return (
    <Modal title={title} onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const miss = missingRequired(fields, v);
          if (miss.length) {
            setErr('Please fill in: ' + miss.join(', '));
            return;
          }
          onSave(v);
        }}
      >
        <FormFields fields={fields} value={v} onChange={set} />
        {extra && extra(v, set)}
        {err && <p className="error" role="alert">{err}</p>}
        <div className="row between sticky-actions">
          {onDelete ? (
            <button type="button" className="btn danger" onClick={() => setConfirm(true)}>Delete</button>
          ) : <span />}
          <div className="row">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn primary">Save</button>
          </div>
        </div>
      </form>
      {confirm && onDelete && (
        <ConfirmDialog
          title="Delete this record?"
          message={`${deleteName || 'This record'} will be permanently removed from this device. This cannot be undone (unless you have an exported backup).`}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            setConfirm(false);
            onDelete();
          }}
        />
      )}
    </Modal>
  );
}
