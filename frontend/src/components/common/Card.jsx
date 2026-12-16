export default function Card({ as: Tag = 'div', className = '', children, ...rest }) {
  return (
    <Tag className={`rounded-2xl bg-white shadow-soft border border-beige ${className}`} {...rest}>
      {children}
    </Tag>
  )
}
