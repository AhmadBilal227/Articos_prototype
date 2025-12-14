'use client'

import { useEffect, useState } from 'react'
import { useChatStore } from '@/lib/stores/chat-store'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useHydratedStore } from '@/lib/hooks/use-hydrated-store'

export default function TestHydrationPage() {
  const [mounted, setMounted] = useState(false)
  const store = useChatStore()
  
  useHydratedStore()
  
  useEffect(() => {
    setMounted(true)
  }, [])
  
  // Prevent hydration mismatches by only showing dynamic content after mounting
  if (!mounted) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Loading...</h1>
      </div>
    )
  }
  
  return (
    <div className="p-8 space-y-4">
      <h1 className="text-2xl font-bold">Hydration Test</h1>
      
      <Card>
        <CardContent className="p-4">
          <p>Current session: {store.currentSessionId || 'none'}</p>
          <p>Messages: {store.getCurrentMessages().length}</p>
          <p>Mounted: {mounted ? 'yes' : 'no'}</p>
        </CardContent>
      </Card>
      
      <Button onClick={() => {
        const id = store.createSession('Test', 'test')
        store.addMessage({ text: 'Test message', isUser: true })
        console.log('Created session:', id)
      }}>
        Create Test Session
      </Button>
      
      <div className="space-y-2">
        {store.getCurrentMessages().map((msg, i) => (
          <div key={msg.id} className={msg.isUser ? "flex justify-end" : "flex justify-start"}>
            <Card className="max-w-md">
              <CardContent className="p-2">
                <p className="text-sm">{msg.text}</p>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>
    </div>
  )
}