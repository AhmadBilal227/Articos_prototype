"use client"

import { useChatStore } from '@/lib/stores/chat-store'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export default function TestChatPage() {
  const store = useChatStore()
  
  return (
    <div className="p-8 space-y-4">
      <h1 className="text-2xl font-bold">Chat Store Test Page</h1>
      
      <Card className="p-4 space-y-2">
        <h2 className="text-lg font-semibold">Current State</h2>
        <pre className="text-xs overflow-auto bg-muted p-2 rounded">
          {JSON.stringify({
            currentSessionId: store.currentSessionId,
            messagesCount: store.getCurrentMessages().length,
            isLoading: store.isLoading,
            showPersonaSelection: store.showPersonaSelection,
            showUrlInput: store.showUrlInput,
            personas: store.personas.length,
            error: store.error,
          }, null, 2)}
        </pre>
      </Card>
      
      <div className="flex gap-2">
        <Button 
          onClick={() => {
            const sessionId = store.createSession('Test a Landing Page', 'landing-page')
            console.log('Created session:', sessionId)
          }}
        >
          Create Session
        </Button>
        
        <Button 
          onClick={() => {
            store.addMessage({
              text: 'Test message',
              isUser: true
            })
          }}
        >
          Add Message
        </Button>
        
        <Button 
          onClick={() => {
            store.setShowPersonaSelection(true)
            store.setPersonas([
              { role: 'Developer', preSelected: true },
              { role: 'Designer', preSelected: false },
              { role: 'Product Manager', preSelected: true }
            ])
          }}
        >
          Show Personas
        </Button>
        
        <Button 
          onClick={() => {
            store.setShowUrlInput(true)
          }}
        >
          Show URL Input
        </Button>
        
        <Button 
          variant="destructive"
          onClick={() => {
            store.reset()
          }}
        >
          Reset Store
        </Button>
      </div>
      
      <Card className="p-4 space-y-2">
        <h2 className="text-lg font-semibold">Messages</h2>
        <div className="space-y-2 max-h-96 overflow-auto">
          {store.getCurrentMessages().map(msg => (
            <div 
              key={msg.id} 
              className={`p-2 rounded ${msg.isUser ? 'bg-blue-100' : 'bg-gray-100'}`}
            >
              <span className="text-xs text-muted-foreground">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </span>
              <p className="text-sm">{msg.text}</p>
              {msg.isLoading && <span className="text-xs">Loading...</span>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}