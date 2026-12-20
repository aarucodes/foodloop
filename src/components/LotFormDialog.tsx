import { useState, type FormEvent } from 'react'
import { useFoodLoop, newLotId } from '../store/context'
import type { Category, Diet, FoodImage, Storage } from '../types'
import { Button, Dialog } from './ui'

/** Custom food gets a generic picture for its type. */
const IMAGE: Record<string, FoodImage> = { cooked: 'meal', bakery: 'pav' }

export function LotFormDialog({ outletId, onClose, onCreated }: { outletId: string; onClose: () => void; onCreated: (id: string) => void }) {
  const { dispatch, state } = useFoodLoop()
  const [error, setError] = useState('')

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const text = (k: string) => String(f.get(k) ?? '').trim()
    const num = (k: string) => Number(f.get(k))
    if (!text('title')) return setError('Enter the name of the food.')
    if (num('floorPrice') > num('mrp')) return setError('The lowest price cannot be higher than the regular price.')

    const category = text('category') as Category
    const id = newLotId()
    dispatch({
      type: 'addLot', id,
      lot: {
        outletId, title: text('title'), image: IMAGE[category], category, diet: text('diet') as Diet,
        allergens: text('allergens').split(',').map((a) => a.trim()).filter(Boolean),
        storage: text('storage') as Storage, unit: 'portion', unitKg: num('grams') / 1000,
        initialQty: num('qty'), mrp: num('mrp'), floorPrice: num('floorPrice'),
        expiresAt: state.now + num('hours') * 60,
      },
    })
    onCreated(id)
  }

  return (
    <Dialog title="Log surplus food" onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-4 text-sm">
        <label className="col-span-2 space-y-1"><span className="font-semibold">Food</span><input name="title" required maxLength={50} className="field" placeholder="Paneer butter masala bowl" /></label>
        <label className="space-y-1"><span className="font-semibold">Portions</span><input name="qty" type="number" required min={1} max={500} step={1} defaultValue={20} className="field" /></label>
        <label className="space-y-1"><span className="font-semibold">Grams per portion</span><input name="grams" type="number" required min={20} max={5000} defaultValue={350} className="field" /></label>
        <label className="space-y-1"><span className="font-semibold">Type</span>
          <select name="category" className="field"><option value="cooked">Cooked meal</option><option value="bakery">Bakery</option></select></label>
        <label className="space-y-1"><span className="font-semibold">Diet</span>
          <select name="diet" className="field"><option value="veg">Veg</option><option value="egg">Contains egg</option><option value="nonveg">Non-veg</option></select></label>
        <label className="space-y-1"><span className="font-semibold">Kept</span>
          <select name="storage" className="field"><option value="hot">Hot</option><option value="chilled">Chilled</option><option value="ambient">Room temperature</option></select></label>
        <label className="space-y-1"><span className="font-semibold">Safe for (hours)</span><input name="hours" type="number" required min={0.5} max={48} step={0.5} defaultValue={4} className="field" /></label>
        <label className="space-y-1"><span className="font-semibold">Regular price (₹)</span><input name="mrp" type="number" required min={1} max={5000} step={1} defaultValue={180} className="field" /></label>
        <label className="space-y-1"><span className="font-semibold">Lowest price (₹)</span><input name="floorPrice" type="number" required min={1} max={5000} step={1} defaultValue={70} className="field" /></label>
        <label className="col-span-2 space-y-1"><span className="font-semibold">Allergens, separated by commas</span><input name="allergens" maxLength={100} className="field" placeholder="Milk, Cashew" /></label>
        {error && <p role="alert" className="col-span-2 font-medium text-danger">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save and plan recovery</Button>
        </div>
      </form>
    </Dialog>
  )
}
