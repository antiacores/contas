import { useState } from 'react'

const LOGO_DEV_TOKEN = import.meta.env.VITE_LOGO_DEV_TOKEN

interface BrandBadgeProps {
  name: string
  domain?: string | null // dominio de la marca, para pedir su logo a logo.dev
  size?: number
}

// Logo de un banco o servicio. Si no hay logo, muestra las iniciales en tono
// neutro: los colores de marca romperían la calma de la pantalla.
export function BrandBadge({ name, domain, size = 40 }: BrandBadgeProps) {
  const [failed, setFailed] = useState(false)
  const showLogo = domain && LOGO_DEV_TOKEN && !failed

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sunken text-[13px] font-semibold text-soft"
    >
      {showLogo ? (
        <img
          src={`https://img.logo.dev/${domain}?token=${LOGO_DEV_TOKEN}`}
          alt=""
          className="size-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        name.trim().slice(0, 2).toUpperCase()
      )}
    </span>
  )
}
