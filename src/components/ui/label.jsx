import * as React from "react"

export const Label = React.forwardRef(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={`text-xs font-semibold uppercase tracking-wider text-muted-foreground select-none ${className || ''}`}
    {...props}
  />
))
Label.displayName = "Label"
export default Label
