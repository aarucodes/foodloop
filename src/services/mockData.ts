/**
 * SIMULATED DATA. Every outlet, NGO, person, price and quantity here is fictional.
 * Nothing in this file comes from Swiggy, Instamart or a real organisation.
 */
import type { AppState, DayImpact, Donation, InventoryBatch, SurplusLot } from '../types'
import { DAY } from './time'

/** Demo starts at 7:30 PM, when dinner surplus becomes visible. */
export const START: number = 19 * 60 + 30

type LotSeed = Omit<SurplusLot, 'source' | 'remaining' | 'createdAt' | 'autoDonate' | 'declinedBy' | 'demandCarry'> &
  Partial<Pick<SurplusLot, 'remaining' | 'source'>>

const lot = (s: LotSeed): SurplusLot => ({
  source: 'restaurant', remaining: s.initialQty, createdAt: START - 30,
  autoDonate: true, declinedBy: [], demandCarry: 0, ...s,
})

const lots: SurplusLot[] = [
  lot({ id: 'lemon-rice', outletId: 'tiffin', title: 'Lemon rice box', image: 'lemon-rice', category: 'cooked', diet: 'veg', allergens: ['Peanut', 'Mustard'], storage: 'hot', unit: 'box', unitKg: 0.35, initialQty: 42, mrp: 120, floorPrice: 45, price: null, expiresAt: START + 240, status: 'draft' }),
  lot({ id: 'idli', outletId: 'tiffin', title: 'Idli and vada plate', image: 'idli-vada', category: 'cooked', diet: 'veg', allergens: ['Mustard'], storage: 'hot', unit: 'plate', unitKg: 0.3, initialQty: 18, remaining: 13, mrp: 110, floorPrice: 40, price: 55, expiresAt: START + 180, status: 'listed' }),
  lot({ id: 'curd-rice', outletId: 'tiffin', title: 'Curd rice bowl', image: 'curd-rice', category: 'cooked', diet: 'veg', allergens: ['Milk', 'Mustard'], storage: 'chilled', unit: 'bowl', unitKg: 0.35, initialQty: 10, mrp: 100, floorPrice: 40, price: 60, expiresAt: START + 270, status: 'listed' }),
  lot({ id: 'veg-biryani', outletId: 'dum', title: 'Veg dum biryani', image: 'veg-biryani', category: 'cooked', diet: 'veg', allergens: ['Milk', 'Cashew'], storage: 'hot', unit: 'box', unitKg: 0.45, initialQty: 24, remaining: 19, mrp: 220, floorPrice: 80, price: 110, expiresAt: START + 210, status: 'listed' }),
  lot({ id: 'chicken-biryani', outletId: 'dum', title: 'Chicken dum biryani', image: 'chicken-biryani', category: 'cooked', diet: 'nonveg', allergens: ['Milk'], storage: 'hot', unit: 'box', unitKg: 0.5, initialQty: 26, mrp: 280, floorPrice: 110, price: null, expiresAt: START + 225, status: 'draft' }),
  lot({ id: 'croissant', outletId: 'ember', title: 'Butter croissants, pack of 2', image: 'croissant', category: 'bakery', diet: 'egg', allergens: ['Wheat', 'Milk', 'Egg'], storage: 'ambient', unit: 'pack', unitKg: 0.16, initialQty: 14, remaining: 11, mrp: 190, floorPrice: 70, price: 95, expiresAt: START + 300, status: 'listed' }),
  lot({ id: 'sourdough', outletId: 'ember', title: 'Sourdough loaf', image: 'sourdough', category: 'bakery', diet: 'veg', allergens: ['Wheat'], storage: 'ambient', unit: 'loaf', unitKg: 0.5, initialQty: 8, mrp: 240, floorPrice: 90, price: 130, expiresAt: START + 840, status: 'listed' }),
  lot({ id: 'banana', outletId: 'store', source: 'instamart', title: 'Robusta bananas, 6 pcs', image: 'bananas', category: 'produce', diet: 'veg', allergens: [], storage: 'ambient', unit: 'bunch', unitKg: 0.8, initialQty: 16, remaining: 12, mrp: 48, floorPrice: 15, price: 25, expiresAt: START + 1320, status: 'listed' }),
  lot({ id: 'yoghurt', outletId: 'store', source: 'instamart', title: 'Greek yoghurt cup, 100 g', image: 'yoghurt', category: 'dairy', diet: 'veg', allergens: ['Milk'], storage: 'chilled', unit: 'cup', unitKg: 0.1, initialQty: 30, remaining: 22, mrp: 60, floorPrice: 20, price: 30, expiresAt: START + 1600, status: 'listed' }),
]

const batches: InventoryBatch[] = [
  { id: 'b-milk', outletId: 'store', sku: 'DRY-1042', title: 'Toned milk pouch, 500 ml', image: 'milk', category: 'dairy', diet: 'veg', allergens: ['Milk'], storage: 'chilled', unit: 'pouch', unitKg: 0.5, qty: 96, dailyVelocity: 48, mrp: 28, floorPrice: 12, expiresAt: START + 1.4 * DAY },
  { id: 'b-paneer', outletId: 'store', sku: 'DRY-2207', title: 'Fresh paneer, 200 g', image: 'paneer', category: 'dairy', diet: 'veg', allergens: ['Milk'], storage: 'chilled', unit: 'pack', unitKg: 0.2, qty: 40, dailyVelocity: 11, mrp: 95, floorPrice: 45, expiresAt: START + 2 * DAY },
  { id: 'b-spinach', outletId: 'store', sku: 'PRD-0311', title: 'Baby spinach, 150 g', image: 'spinach', category: 'produce', diet: 'veg', allergens: [], storage: 'chilled', unit: 'pack', unitKg: 0.15, qty: 34, dailyVelocity: 14, mrp: 70, floorPrice: 25, expiresAt: START + 1.1 * DAY },
  { id: 'b-salad', outletId: 'store', sku: 'PRD-0420', title: 'Cut salad bowl', image: 'salad', category: 'produce', diet: 'veg', allergens: [], storage: 'chilled', unit: 'bowl', unitKg: 0.25, qty: 18, dailyVelocity: 9, mrp: 110, floorPrice: 45, expiresAt: START + 0.8 * DAY },
  { id: 'b-bread', outletId: 'store', sku: 'BKY-0090', title: 'Whole wheat bread, 400 g', image: 'bread', category: 'packaged', diet: 'veg', allergens: ['Wheat'], storage: 'ambient', unit: 'loaf', unitKg: 0.4, qty: 52, dailyVelocity: 13, mrp: 50, floorPrice: 20, expiresAt: START + 3.5 * DAY },
  { id: 'b-eggs', outletId: 'store', sku: 'EGG-0006', title: 'Eggs, pack of 6', image: 'eggs', category: 'packaged', diet: 'egg', allergens: ['Egg'], storage: 'ambient', unit: 'pack', unitKg: 0.33, qty: 60, dailyVelocity: 22, mrp: 66, floorPrice: 35, expiresAt: START + 6 * DAY },
]

const donations: Donation[] = [
  { id: 'd-dal', lotId: 'seed-dal', outletId: 'tiffin', source: 'restaurant', ngoId: 'second-plate', title: 'Sambar rice, family tray', image: 'sambar-rice', diet: 'veg', storage: 'hot', allergens: ['Mustard'], unit: 'tray', qty: 6, kg: 7.2, expiresAt: START + 200, offeredAt: START - 12, status: 'offered', peopleServed: null },
  { id: 'd-buns', lotId: 'seed-buns', outletId: 'ember', source: 'restaurant', ngoId: 'night-shelter', title: 'Pav buns, pack of 8', image: 'pav', diet: 'veg', storage: 'ambient', allergens: ['Wheat'], unit: 'pack', qty: 10, kg: 4, expiresAt: START + 720, offeredAt: START - 40, status: 'accepted', peopleServed: null },
]

/** The lots behind the two seeded donations, already fully allocated. */
const seedDonationLots: SurplusLot[] = [
  lot({ id: 'seed-dal', outletId: 'tiffin', title: 'Sambar rice, family tray', image: 'sambar-rice', category: 'cooked', diet: 'veg', allergens: ['Mustard'], storage: 'hot', unit: 'tray', unitKg: 1.2, initialQty: 6, remaining: 0, mrp: 380, floorPrice: 150, price: 190, expiresAt: START + 200, status: 'closed' }),
  lot({ id: 'seed-buns', outletId: 'ember', title: 'Pav buns, pack of 8', image: 'pav', category: 'bakery', diet: 'veg', allergens: ['Wheat'], storage: 'ambient', unit: 'pack', unitKg: 0.4, initialQty: 10, remaining: 0, mrp: 60, floorPrice: 20, price: 30, expiresAt: START + 720, status: 'closed' }),
]

export function createInitialState(): AppState {
  return structuredClone<AppState>({
    now: START,
    seq: 1,
    student: { name: 'Demo student', hostel: 'Hostel Block B', location: { lat: 12.9345, lng: 77.6115 } },
    outlets: [
      { id: 'tiffin', name: 'Tiffin Lane', source: 'restaurant', kind: 'South Indian', area: '5th Block', location: { lat: 12.9352, lng: 77.6190 }, footfall: 0.75 },
      { id: 'dum', name: 'Dum Theory', source: 'restaurant', kind: 'Biryani', area: '7th Block', location: { lat: 12.9366, lng: 77.6132 }, footfall: 0.9 },
      { id: 'ember', name: 'Ember Bakehouse', source: 'restaurant', kind: 'Bakery', area: '1st Block', location: { lat: 12.9268, lng: 77.6335 }, footfall: 0.6 },
      { id: 'store', name: 'Instamart demo store', source: 'instamart', kind: 'Dark store', area: '4th Block', location: { lat: 12.9340, lng: 77.6290 }, footfall: 0.7 },
    ],
    ngos: [
      { id: 'second-plate', name: 'Second Plate Collective', serves: 'Community kitchen, 120 dinners a night', area: 'Ejipura', location: { lat: 12.9385, lng: 77.6310 }, vegOnly: false, coldStorage: true, capacityKg: 38, need: 0.6, accepting: true },
      { id: 'night-shelter', name: 'Lantern Night Shelter', serves: 'Shelter for 60 adults', area: 'Adugodi', location: { lat: 12.9430, lng: 77.6080 }, vegOnly: true, coldStorage: false, capacityKg: 22, need: 0.9, accepting: true },
      { id: 'little-lamps', name: "Little Lamps Children's Home", serves: 'Home for 35 children', area: 'HSR Layout', location: { lat: 12.9160, lng: 77.6380 }, vegOnly: false, coldStorage: true, capacityKg: 12, need: 0.4, accepting: true },
    ],
    lots: [...lots, ...seedDonationLots],
    batches,
    orders: [
      { id: 'o-seed', code: '3187', buyer: 'simulated', outletId: 'tiffin', source: 'restaurant', lines: [{ lotId: 'idli', title: 'Idli and vada plate', qty: 2, price: 55, mrp: 110, kg: 0.6 }], fulfilment: 'pickup', fee: 0, status: 'placed', placedAt: START - 8, collectBy: START + 180 },
    ],
    donations,
    losses: [],
    activity: [
      { id: 'a2', at: START - 8, kind: 'sale', text: 'A simulated student reserved 2 × Idli and vada plate at Tiffin Lane' },
      { id: 'a1', at: START - 12, kind: 'donation', text: 'Tiffin Lane offered 7.2 kg of sambar rice to Second Plate Collective' },
    ],
    cart: {},
    notice: null,
  })
}

/** Simulated previous 13 days, kg. Today is always computed from live app state. */
export const HISTORY: DayImpact[] = (
  [
    [21, 14, 16], [24, 12, 15], [19, 18, 14], [27, 16, 13], [33, 21, 15], [36, 24, 12], [25, 17, 11],
    [28, 19, 10], [26, 22, 11], [31, 20, 9], [34, 23, 9], [41, 28, 10], [43, 30, 8],
  ] as const
).map(([students, ngos, lost], i) => ({ label: `${13 - i} d ago`, students, ngos, lost }))

/** Simulated money for the same 13 days. */
export const HISTORY_MONEY = { revenue: 58240, savings: 61900 }
