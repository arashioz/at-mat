import type { ReactNode } from 'react';

export type AdminRecordColumn<Item> = {
  label: string;
  value: (item: Item) => ReactNode;
};

export function AdminRecords<Item extends { _id: string; name: string }>({ items, columns, label, onSelect, selectedId }: {
  items: readonly Item[];
  columns: readonly AdminRecordColumn<Item>[];
  label: string;
  onSelect?: (item: Item) => void;
  selectedId?: string;
}) {
  const renderName = (item: Item) => onSelect
    ? <button type="button" className="admin-record-name" aria-pressed={selectedId === item._id} onClick={() => onSelect(item)}>{item.name}</button>
    : item.name;
  return (
    <div className="admin-records">
      <div className="admin-table-wrap" tabIndex={0} role="region" aria-label={label}>
        <table className="admin-table">
          <thead>
            <tr>
              <th scope="col">نام</th>
              {columns.map(column => <th scope="col" key={column.label}>{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {items.map(item => (
              <tr key={item._id}>
                <th scope="row">{renderName(item)}</th>
                {columns.map(column => <td key={column.label}>{column.value(item)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="admin-records-list" role="list" aria-label={label}>
        {items.map(item => (
          <li key={item._id}>
            <strong>{renderName(item)}</strong>
            <dl>
              {columns.map(column => (
                <div key={column.label}>
                  <dt>{column.label}</dt>
                  <dd>{column.value(item)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
