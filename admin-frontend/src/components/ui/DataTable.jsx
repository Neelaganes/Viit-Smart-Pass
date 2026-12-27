export default function DataTable({
  ariaLabel,
  className = 'min-w-[640px]',
  children,
}) {
  return (
    <div className="overflow-x-auto">
      <table aria-label={ariaLabel} className={`w-full ${className} text-left text-sm`}>
        {children}
      </table>
    </div>
  )
}
