import {
  Baby,
  Banknote,
  Beer,
  Bike,
  BookOpen,
  Brain,
  BriefcaseBusiness,
  Building2,
  Bus,
  CalendarDays,
  CalendarSync,
  Camera,
  Car,
  Church,
  Clapperboard,
  Coffee,
  Coins,
  Cookie,
  CreditCard,
  Droplet,
  Dumbbell,
  Flame,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HandHeart,
  Heart,
  HeartPulse,
  Hotel,
  House,
  KeyRound,
  Landmark,
  Laptop,
  Leaf,
  Lightbulb,
  Music,
  Package,
  Palette,
  PartyPopper,
  PawPrint,
  Percent,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  ReceiptText,
  Scissors,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sofa,
  Sparkles,
  SquareParking,
  Star,
  Stethoscope,
  Store,
  Tag,
  Ticket,
  TrendingUp,
  Trophy,
  Tv,
  Undo2,
  Users,
  Utensils,
  WashingMachine,
  Wifi,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { normalizeText } from '../../lib/text'

export interface CategoryIconOption {
  id: string // lo que se guarda en la base: no cambiarlo
  label: string
  Icon: LucideIcon
  words: string // en singular, sin acentos y separadas por comas; con ellas se sugiere
}

// En el orden en que se muestran para elegir.
export const CATEGORY_ICONS: CategoryIconOption[] = [
  // Comida
  {
    id: 'cart',
    label: 'Carrito',
    Icon: ShoppingCart,
    words: 'supermercado, super, mandado, despensa, abarrote, mercado, walmart, costco, soriana, chedraui',
  },
  {
    id: 'utensils',
    label: 'Cubiertos',
    Icon: Utensils,
    words:
      'comida, restaurante, restaurant, cena, desayuno, almuerzo, alimento, alimentacion, uber eats, rappi, didi food',
  },
  {
    id: 'cookie',
    label: 'Galleta',
    Icon: Cookie,
    words: 'snack, antojo, antojito, botana, dulce, postre, galleta, panaderia, pan, helado',
  },
  { id: 'coffee', label: 'Café', Icon: Coffee, words: 'cafe, cafeteria, starbucks' },
  { id: 'pizza', label: 'Pizza', Icon: Pizza, words: 'pizza, comida rapida, hamburguesa, taco' },
  { id: 'beer', label: 'Bebidas', Icon: Beer, words: 'bar, bebida, alcohol, cerveza, vino, antro, chela' },
  // Transporte y viajes
  { id: 'bus', label: 'Autobús', Icon: Bus, words: 'transporte, camion, autobus, metro, metrobus, pasaje, tren' },
  { id: 'car', label: 'Coche', Icon: Car, words: 'coche, carro, auto, automovil, uber, didi, taxi, cabify, tenencia' },
  { id: 'fuel', label: 'Gasolina', Icon: Fuel, words: 'gasolina, combustible, gasolinera' },
  {
    id: 'parking',
    label: 'Estacionamiento',
    Icon: SquareParking,
    words: 'estacionamiento, parking, caseta, peaje, pension',
  },
  { id: 'bike', label: 'Bicicleta', Icon: Bike, words: 'bicicleta, bici, ecobici, moto, motocicleta' },
  { id: 'plane', label: 'Avión', Icon: Plane, words: 'viaje, vuelo, avion, vacacion, turismo' },
  { id: 'hotel', label: 'Hotel', Icon: Hotel, words: 'hotel, hospedaje, airbnb' },
  // Casa
  { id: 'house', label: 'Casa', Icon: House, words: 'casa, hogar, vivienda' },
  { id: 'key', label: 'Llave', Icon: KeyRound, words: 'renta, alquiler, hipoteca, departamento, depa' },
  { id: 'sofa', label: 'Muebles', Icon: Sofa, words: 'mueble, decoracion' },
  { id: 'lightbulb', label: 'Luz', Icon: Lightbulb, words: 'luz, electricidad, cfe, servicio' },
  { id: 'droplet', label: 'Agua', Icon: Droplet, words: 'agua' },
  { id: 'flame', label: 'Gas', Icon: Flame, words: 'gas, calefaccion' },
  { id: 'wifi', label: 'Internet', Icon: Wifi, words: 'internet, wifi, telmex, izzi, totalplay, megacable' },
  { id: 'smartphone', label: 'Celular', Icon: Smartphone, words: 'celular, telefono, telefonia, recarga, telcel' },
  { id: 'washing-machine', label: 'Lavadora', Icon: WashingMachine, words: 'lavanderia, limpieza, tintoreria' },
  {
    id: 'wrench',
    label: 'Reparaciones',
    Icon: Wrench,
    words: 'reparacion, mantenimiento, herramienta, taller, mecanico, plomero, ferreteria',
  },
  { id: 'leaf', label: 'Planta', Icon: Leaf, words: 'planta, jardin, jardineria, flor' },
  // Salud y cuidado
  { id: 'heart-pulse', label: 'Salud', Icon: HeartPulse, words: 'salud, medico, hospital, laboratorio' },
  { id: 'stethoscope', label: 'Doctor', Icon: Stethoscope, words: 'doctor, doctora, consulta, dentista' },
  { id: 'pill', label: 'Medicinas', Icon: Pill, words: 'medicina, medicamento, farmacia, vitamina, suplemento' },
  { id: 'brain', label: 'Terapia', Icon: Brain, words: 'terapia, psicologo, psicologa, terapeuta' },
  {
    id: 'dumbbell',
    label: 'Gimnasio',
    Icon: Dumbbell,
    words: 'gym, gimnasio, ejercicio, fitness, pilates, yoga, crossfit',
  },
  { id: 'trophy', label: 'Deporte', Icon: Trophy, words: 'deporte, futbol, tenis, padel, premio' },
  {
    id: 'sparkles',
    label: 'Belleza',
    Icon: Sparkles,
    words: 'belleza, maquillaje, skincare, cosmetico, cuidado, manicure, spa, perfume',
  },
  {
    id: 'scissors',
    label: 'Tijeras',
    Icon: Scissors,
    words: 'peluqueria, estetica, barberia, cabello, pelo, corte, salon',
  },
  // Personas y tiempo libre
  { id: 'baby', label: 'Bebé', Icon: Baby, words: 'bebe, hijo, hija, nino, nina, guarderia, panal' },
  {
    id: 'paw',
    label: 'Mascota',
    Icon: PawPrint,
    words: 'mascota, perro, perra, gato, gata, veterinario, veterinaria, croqueta',
  },
  { id: 'users', label: 'Personas', Icon: Users, words: 'familia, amigo, amiga, mama, papa, hermano, hermana' },
  { id: 'heart', label: 'Corazón', Icon: Heart, words: 'pareja, novio, novia, esposo, esposa, amor, boda' },
  { id: 'gift', label: 'Regalo', Icon: Gift, words: 'regalo, cumpleanos, navidad, obsequio' },
  { id: 'donation', label: 'Donativo', Icon: HandHeart, words: 'donativo, donacion, caridad, ayuda, apoyo' },
  { id: 'church', label: 'Iglesia', Icon: Church, words: 'iglesia, diezmo, ofrenda' },
  { id: 'party', label: 'Fiesta', Icon: PartyPopper, words: 'salida, fiesta, evento, celebracion, diversion' },
  { id: 'clapperboard', label: 'Cine', Icon: Clapperboard, words: 'cine, pelicula, entretenimiento, ocio' },
  { id: 'ticket', label: 'Boleto', Icon: Ticket, words: 'boleto, concierto, teatro, museo, loteria' },
  { id: 'music', label: 'Música', Icon: Music, words: 'musica, spotify, instrumento' },
  {
    id: 'gamepad',
    label: 'Videojuegos',
    Icon: Gamepad2,
    words: 'videojuego, juego, gaming, xbox, playstation, nintendo',
  },
  { id: 'camera', label: 'Cámara', Icon: Camera, words: 'fotografia, foto, camara' },
  { id: 'palette', label: 'Arte', Icon: Palette, words: 'arte, manualidad, hobby, hobbie, pasatiempo, papeleria' },
  // Compras y suscripciones
  { id: 'bag', label: 'Bolsa', Icon: ShoppingBag, words: 'compra, shopping, capricho, tienda' },
  { id: 'shirt', label: 'Ropa', Icon: Shirt, words: 'ropa, zapato, calzado, accesorio, shein, zara' },
  { id: 'package', label: 'Paquete', Icon: Package, words: 'amazon, mercado libre, envio, paqueteria, paquete' },
  { id: 'subscription', label: 'Suscripción', Icon: CalendarSync, words: 'suscripcion, membresia, mensualidad' },
  { id: 'tv', label: 'Televisión', Icon: Tv, words: 'streaming, netflix, television, tv, tele, cable' },
  // Estudio y trabajo
  {
    id: 'graduation-cap',
    label: 'Educación',
    Icon: GraduationCap,
    words: 'educacion, escuela, universidad, colegiatura, curso, clase, estudio, beca, colegio',
  },
  { id: 'book', label: 'Libro', Icon: BookOpen, words: 'libro, lectura, libreria' },
  {
    id: 'briefcase',
    label: 'Portafolio',
    Icon: BriefcaseBusiness,
    words: 'trabajo, empleo, oficina, sueldo, salario, honorario',
  },
  {
    id: 'laptop',
    label: 'Computadora',
    Icon: Laptop,
    words: 'freelance, computadora, laptop, tecnologia, electronica, software, proyecto',
  },
  { id: 'store', label: 'Negocio', Icon: Store, words: 'negocio, venta, local, emprendimiento, cliente' },
  { id: 'building', label: 'Edificio', Icon: Building2, words: 'empresa, inmueble, propiedad' },
  // Dinero
  {
    id: 'banknote',
    label: 'Billete',
    Icon: Banknote,
    words: 'nomina, quincena, efectivo, aguinaldo, bono, pago, ingreso, dinero',
  },
  { id: 'calendar', label: 'Calendario', Icon: CalendarDays, words: 'semana, mes, semanal, mensual, domingo' },
  { id: 'coins', label: 'Monedas', Icon: Coins, words: 'propina, cambio, moneda, extra' },
  {
    id: 'trending-up',
    label: 'Inversión',
    Icon: TrendingUp,
    words: 'inversion, rendimiento, bolsa, cetes, dividendo, cripto, accion',
  },
  { id: 'piggy-bank', label: 'Alcancía', Icon: PiggyBank, words: 'ahorro, alcancia, tanda, retiro, afore' },
  { id: 'hand-coins', label: 'Préstamo', Icon: HandCoins, words: 'deuda, prestamo, credito, abono' },
  { id: 'credit-card', label: 'Tarjeta', Icon: CreditCard, words: 'tarjeta, msi, anualidad' },
  { id: 'percent', label: 'Porcentaje', Icon: Percent, words: 'interes, cashback, descuento' },
  { id: 'receipt', label: 'Recibo', Icon: ReceiptText, words: 'comision, recibo, factura, cargo, multa, tramite' },
  { id: 'landmark', label: 'Banco', Icon: Landmark, words: 'banco, impuesto, sat, gobierno, predial, isr, iva' },
  { id: 'shield', label: 'Seguro', Icon: ShieldCheck, words: 'seguro, poliza' },
  { id: 'undo', label: 'Reembolso', Icon: Undo2, words: 'reembolso, devolucion' },
  // Para lo demás
  { id: 'star', label: 'Estrella', Icon: Star, words: 'favorito, especial, meta' },
  { id: 'tag', label: 'Etiqueta', Icon: Tag, words: 'otro, otra, general, vario' },
]

const BY_ID = new Map(CATEGORY_ICONS.map((option) => [option.id, option]))
const BY_WORD = new Map(
  CATEGORY_ICONS.flatMap((option) => option.words.split(', ').map((word) => [word, option] as const)),
)

const findWord = (word: string) =>
  BY_WORD.get(word) ?? BY_WORD.get(word.replace(/s$/, '')) ?? BY_WORD.get(word.replace(/es$/, ''))

// Gana la primera palabra conocida: en "Seguro del coche" lo importante es el seguro.
// Las de dos palabras van antes que las sueltas: "Uber Eats" es comida, no coche.
export function suggestIcon(name: string): CategoryIconOption | undefined {
  const words = normalizeText(name)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  for (const [index, word] of words.entries()) {
    const found = findWord(`${word} ${words[index + 1]}`) ?? findWord(word)
    if (found) return found
  }
  return undefined
}

// El que eligió la persona; si no eligió, el sugerido; y si no hay, una etiqueta.
export function resolveIcon(icon: string | null | undefined, name: string): CategoryIconOption {
  return (icon && BY_ID.get(icon)) || suggestIcon(name) || BY_ID.get('tag')!
}
