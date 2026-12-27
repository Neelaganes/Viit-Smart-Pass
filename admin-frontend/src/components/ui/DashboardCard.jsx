export default function DashboardCard({ as: Element = 'div', className = '', children, ...props }) {
  return (
    <Element className={`dashboard-card ${className}`.trim()} {...props}>
      {children}
    </Element>
  )
}
