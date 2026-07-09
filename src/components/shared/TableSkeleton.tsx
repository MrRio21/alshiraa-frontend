const WIDTHS = [72, 85, 68, 90, 75, 82, 65, 88]

export function TableSkeleton({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i} className="table-row">
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j} className="table-cell">
              <div
                className="h-4 bg-slate-100 rounded-lg animate-pulse"
                style={{
                  width: `${WIDTHS[(i + j) % WIDTHS.length]}%`,
                  animationDelay: `${i * 50}ms`,
                }}
              />
            </td>
          ))}
          <td className="table-cell w-12">
            <div className="h-7 w-7 bg-slate-100 rounded-lg animate-pulse mx-auto" />
          </td>
        </tr>
      ))}
    </>
  )
}
