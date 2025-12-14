import { useEffect } from 'react'
import { useChatStore } from '@/lib/stores/chat-store'

export function useHydratedStore() {
  useEffect(() => {
    // Rehydrate the store after mounting
    useChatStore.persist.rehydrate()
  }, [])
}