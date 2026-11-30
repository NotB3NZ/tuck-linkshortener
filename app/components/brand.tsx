export function Brand() {
  return <a className="brand" href="/" aria-label="Tuck home">
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="10" fill="currentColor" />
      <path d="M11 9v10a5 5 0 0 0 5 5h5v-5h-5V9h-5Z" fill="white" />
      <path d="M16 9h7l-7 7V9Z" fill="#FFBBB0" />
    </svg>
    <span>tuck<span className="brand-period">.</span></span>
  </a>;
}
