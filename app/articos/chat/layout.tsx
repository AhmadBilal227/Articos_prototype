import { ChatErrorBoundary, ChatSuspenseFallback } from '@/components/chat-error-boundary'
import { Suspense } from 'react'

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ChatErrorBoundary>
      <Suspense fallback={<ChatSuspenseFallback />}>
        {children}
      </Suspense>
    </ChatErrorBoundary>
  )
}