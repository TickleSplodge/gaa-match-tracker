import * as React from "react"

export const Button = React.forwardRef(({ className, variant = "default", size = "default", ...props }, ref) => {
  const baseStyles = "inline-flex items-center justify-center font-medium rounded-xl text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 select-none-tapping active:scale-95"
  
  const variants = {
    default: "bg-primary text-primary-foreground hover:bg-primary/95 shadow-md shadow-primary/20",
    destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
    outline: "border border-border bg-transparent hover:bg-foreground/5 text-foreground",
    secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
    ghost: "hover:bg-foreground/5 text-foreground",
    link: "text-primary underline-offset-4 hover:underline"
  }
  
  const sizes = {
    default: "h-10 px-4 py-2",
    sm: "h-9 px-3 rounded-lg text-xs",
    lg: "h-11 px-8 rounded-xl",
    icon: "h-9 w-9"
  }

  const combinedClassName = `${baseStyles} ${variants[variant]} ${sizes[size]} ${className || ''}`

  return (
    <button
      ref={ref}
      className={combinedClassName}
      {...props}
    />
  )
})

Button.displayName = "Button"

export default Button
