export default function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag
      className={`rounded-2xl bg-white/95 backdrop-blur-sm shadow-soft border border-beige/90 transition-all duration-300 hover:shadow-elevated hover:border-gold/50 ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  )
}
