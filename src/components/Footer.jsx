export default function Footer({ className = "" }) {
  return (
    <footer
      className={`border-t border-light-outline-variant bg-light-surface-container-lowest ${className}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          LeadOrbit &mdash; Automated Lead Distribution &amp; Provider Management Platform
        </p>
        <p className="font-mono text-mono-sm text-light-on-surface-variant">
          B2B Lead Operations
        </p>
      </div>
    </footer>
  );
}
