// Trazo del logotipo en SVG: usa el color del texto, así funciona en claro y oscuro.
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="105 104 316 316"
      fill="none"
      stroke="currentColor"
      strokeWidth="26"
      strokeMiterlimit="10"
      aria-hidden="true"
    >
      <path d="M262 171 A100 100 0 0 1 344 200 L371 172 A140 140 0 1 0 371 352 L344 324 A100 100 0 0 1 262 353" />
    </svg>
  )
}
