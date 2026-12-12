import { useSyncExternalStore } from 'react'
import { engine } from './engine'

export function useEngineSnapshot() {
  return useSyncExternalStore(engine.subscribe, engine.getSnapshot, engine.getSnapshot)
}
