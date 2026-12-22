export default function DataTable({
  columns = [],
  rows = [],
  emptyMessage = "No records found.",
  footer = null,
  className = "",
}) {
  return (
    <div
      className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden ${className}`}
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-4 py-3 font-label text-label-md text-light-on-surface-variant ${col.headerClassName || ""}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={Math.max(columns.length, 1)}
                  className="px-4 py-8 text-center font-body text-body-md text-light-on-surface-variant"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, rowIndex) => (
                <tr
                  key={row.id ?? rowIndex}
                  className="hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 font-body text-body-md text-light-on-surface ${col.cellClassName || ""}`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {footer ? (
        <div className="px-4 py-3 border-t border-light-outline-variant bg-light-surface-container-lowest flex flex-wrap items-center justify-between gap-4">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
