import { useEffect, useReducer, type ReactNode } from 'react'
import type { AppState } from '../types'
import { createInitialState } from '../services/mockData'
import { FoodLoopContext } from './context'
import { reducer } from './reducer'

/** Bump when AppState changes shape so old saves are ignored. */
const KEY = 'foodloop:v2'

function parse(raw: string | null): AppState | null {
  try {
    const s = raw ? (JSON.parse(raw) as AppState) : null
    return s && typeof s.now === 'number' && Array.isArray(s.lots) ? s : null
  } catch {
    return null
  }
}

function load(): AppState {
  try {
    return parse(localStorage.getItem(KEY)) ?? createInitialState()
  } catch {
    return createInitialState()
  }
}

export function FoodLoopProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, null, load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch {
      // Private mode or full storage: the app still works, it just won't persist.
    }
  }, [state])

  // Keeps two open tabs (say, student and restaurant) in step during a demo.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      const next = e.key === KEY ? parse(e.newValue) : null
      if (next) dispatch({ type: 'hydrate', state: next })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return <FoodLoopContext value={{ state, dispatch }}>{children}</FoodLoopContext>
}
