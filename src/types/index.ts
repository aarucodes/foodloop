/** Minutes since 00:00 on simulated day 0. Keeps every demo run deterministic. */
export type SimTime = number

export type Source = 'restaurant' | 'instamart'
export type Category = 'cooked' | 'bakery' | 'dairy' | 'produce' | 'packaged'
export type Diet = 'veg' | 'egg' | 'nonveg'
export type Storage = 'hot' | 'ambient' | 'chilled'
/** Keys of the illustrations in components/FoodArt.tsx. */
export type FoodImage =
  | 'lemon-rice' | 'veg-biryani' | 'chicken-biryani' | 'idli-vada' | 'curd-rice' | 'sambar-rice'
  | 'croissant' | 'sourdough' | 'pav' | 'bread' | 'bananas' | 'spinach' | 'salad'
  | 'milk' | 'yoghurt' | 'paneer' | 'eggs' | 'meal'

export interface GeoPoint {
  lat: number
  lng: number
}

export interface Outlet {
  id: string
  name: string
  source: Source
  kind: string
  area: string
  location: GeoPoint
  /** Real-world demand relative to the engine's forecast. Hidden from the engine on purpose. */
  footfall: number
}

export interface Ngo {
  id: string
  name: string
  serves: string
  area: string
  location: GeoPoint
  vegOnly: boolean
  coldStorage: boolean
  capacityKg: number
  /** 0–1: how short of tonight's meal target the NGO is. */
  need: number
  accepting: boolean
}

export interface Student {
  name: string
  hostel: string
  location: GeoPoint
}

export type LotStatus = 'draft' | 'listed' | 'closed' | 'withdrawn' | 'expired'

export interface SurplusLot {
  id: string
  outletId: string
  source: Source
  title: string
  image: FoodImage
  category: Category
  diet: Diet
  allergens: string[]
  storage: Storage
  unit: string
  unitKg: number
  initialQty: number
  remaining: number
  mrp: number
  floorPrice: number
  price: number | null
  createdAt: SimTime
  expiresAt: SimTime
  status: LotStatus
  autoDonate: boolean
  /** NGOs that already declined, so re-routing never loops. */
  declinedBy: string[]
  /** Fractional simulated demand carried between clock steps. */
  demandCarry: number
}

export interface InventoryBatch {
  id: string
  outletId: string
  sku: string
  title: string
  image: FoodImage
  category: Category
  diet: Diet
  allergens: string[]
  storage: Storage
  unit: string
  unitKg: number
  /** May be fractional internally as regular sales accrue; display with Math.floor. */
  qty: number
  dailyVelocity: number
  mrp: number
  floorPrice: number
  expiresAt: SimTime
}

export type Fulfilment = 'pickup' | 'hostel-drop'
export type OrderStatus = 'placed' | 'ready' | 'collected' | 'cancelled' | 'missed'

export interface OrderLine {
  lotId: string
  title: string
  qty: number
  price: number
  mrp: number
  kg: number
}

export interface Order {
  id: string
  code: string
  buyer: 'you' | 'simulated'
  outletId: string
  source: Source
  lines: OrderLine[]
  fulfilment: Fulfilment
  fee: number
  status: OrderStatus
  placedAt: SimTime
  collectBy: SimTime
}

export type DonationStatus =
  | 'offered' | 'accepted' | 'collected' | 'distributed' | 'declined' | 'rejected' | 'expired'

export interface Donation {
  id: string
  lotId: string
  outletId: string
  source: Source
  ngoId: string
  title: string
  image: FoodImage
  diet: Diet
  storage: Storage
  allergens: string[]
  unit: string
  qty: number
  kg: number
  expiresAt: SimTime
  offeredAt: SimTime
  status: DonationStatus
  peopleServed: number | null
}

export type LossReason = 'expired unsold' | 'order not collected' | 'donation not collected' | 'donation not served in time' | 'failed safety check'

export interface Loss {
  id: string
  at: SimTime
  source: Source
  title: string
  kg: number
  reason: LossReason
}

export interface Activity {
  id: string
  at: SimTime
  kind: 'sale' | 'donation' | 'listing' | 'loss'
  text: string
}

export interface Notice {
  id: number
  tone: 'good' | 'warn'
  text: string
}

export interface AppState {
  now: SimTime
  seq: number
  student: Student
  outlets: Outlet[]
  ngos: Ngo[]
  lots: SurplusLot[]
  batches: InventoryBatch[]
  orders: Order[]
  donations: Donation[]
  losses: Loss[]
  activity: Activity[]
  cart: Record<string, number>
  notice: Notice | null
}

/** One day of history, in kg. */
export interface DayImpact {
  label: string
  students: number
  ngos: number
  lost: number
}
