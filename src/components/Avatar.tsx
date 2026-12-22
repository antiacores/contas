import { useAuth } from '../lib/auth/useAuth'

// Foto de Google si la persona entró así; si no, su inicial.
export function Avatar({ size = 40 }: { size?: number }) {
  const { user } = useAuth()
  const metadata = user?.user_metadata ?? {}
  const photo = metadata.avatar_url ?? metadata.picture
  const name: string = metadata.full_name ?? metadata.name ?? user?.email ?? ''
  const style = { width: size, height: size }

  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        style={style}
        className="shrink-0 rounded-full object-cover"
        referrerPolicy="no-referrer"
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      style={style}
      className="flex shrink-0 items-center justify-center rounded-full bg-line text-sm font-semibold text-soft"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
