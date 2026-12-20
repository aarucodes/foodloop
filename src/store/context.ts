import { createContext, use, type Dispatch } from 'react'
import type { AppState } from '../types'
import type { Action } from './reducer'

export const FoodLoopContext = createContext<{ state: AppState; dispatch: Dispatch<Action> } | null>(null)

export function useFoodLoop() {
  const ctx = use(FoodLoopContext)
  if (!ctx) throw new Error('useFoodLoop must be used inside FoodLoopProvider')
  return ctx
}

export const newLotId = () => `lot-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
