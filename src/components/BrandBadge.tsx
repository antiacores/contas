import { useState } from 'react'

const LOGO_DEV_TOKEN = import.meta.env.VITE_LOGO_DEV_TOKEN

interface BrandBadgeProps {
  name: string
  logo?: string | null // qué pedir a logo.dev: el dominio de la marca o `name/<nombre>`
  size?: number
}

// Logo de un banco o servicio. Si no hay logo, muestra las iniciales en tono
// neutro: los colores de marca romperían la calma de la pantalla.
export function BrandBadge({ name, logo, size = 40 }: BrandBadgeProps) {
  const [failedLogo, setFailedLogo] = useState<string | null>(null)
  const showLogo = logo && LOGO_DEV_TOKEN && failedLogo !== logo

  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sunken text-[13px] font-semibold text-soft"
    >
      {showLogo ? (
        <img
          key={logo}
          // Sin `fallback=404`, logo.dev inventa una imagen con la inicial cuando no tiene el logo.
          src={`https://img.logo.dev/${logo}?token=${LOGO_DEV_TOKEN}&fallback=404`}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedLogo(logo)}
        />
      ) : (
        name.trim().slice(0, 2).toUpperCase()
      )}
    </span>
  )
}
