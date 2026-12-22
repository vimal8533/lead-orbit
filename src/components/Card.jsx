export default function Card({ children, className = "", as: Component = "article", ...props }) {
  return (
    <Component
      className={`bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-5 ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
