export function ChartLegend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <ul className="student-dashboard-class-legend">
      {items.map(item => (
        <li key={item.label}><i style={{ background: item.color }} />{item.label}</li>
      ))}
    </ul>
  )
}
