'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

export function PersonaSelectionSkeleton() {
  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Text skeleton with pulse animation */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-64 animate-pulse" />
      </div>
      
      {/* Website preview card skeleton */}
      <Card className="bg-muted/50 border-0 dark:bg-[#30302e] w-full py-0 overflow-hidden">
        <CardContent className="flex gap-6 p-0">
          {/* Screenshot skeleton with shimmer effect */}
          <div className="w-[480px] h-[270px] m-4 bg-muted dark:bg-[#1a1a1a] rounded-lg overflow-hidden relative">
            <Skeleton className="w-full h-full" />
            <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          </div>
          
          {/* Text content skeleton */}
          <div className="flex flex-col justify-center py-4 pr-6 flex-1 min-w-0 space-y-4">
            <Skeleton className="h-8 w-3/4 animate-pulse" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-full animate-pulse delay-75" />
              <Skeleton className="h-4 w-5/6 animate-pulse delay-150" />
              <Skeleton className="h-4 w-4/5 animate-pulse delay-300" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Review text skeleton */}
      <div className="space-y-2">
        <Skeleton className="h-5 w-96 animate-pulse" />
      </div>

      {/* Persona badges skeleton - staggered animation */}
      <div className="space-y-3">
        {/* First row */}
        <div className="flex flex-wrap gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={`row1-${i}`}
              className={cn(
                "animate-in fade-in slide-in-from-bottom-2 fill-mode-both",
                `duration-500`
              )}
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <Skeleton className="h-9 w-32 rounded-lg" />
            </div>
          ))}
        </div>

        {/* Second row */}
        <div className="flex flex-wrap gap-3">
          {[5, 6, 7, 8].map((i) => (
            <div
              key={`row2-${i}`}
              className={cn(
                "animate-in fade-in slide-in-from-bottom-2 fill-mode-both",
                `duration-500`
              )}
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <Skeleton className="h-9 w-32 rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      <Separator className="bg-border animate-in fade-in duration-700 delay-700" />

      {/* Continue button skeleton */}
      <div className="flex items-center gap-4 animate-in fade-in slide-in-from-bottom-2 duration-500 delay-700">
        <Skeleton className="h-10 w-32 rounded-md" />
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-4 w-4 rounded-full animate-spin" />
          <Skeleton className="h-4 w-32 animate-pulse" />
        </div>
      </div>

      {/* AI generating indicator */}
      <div className="flex items-center justify-center gap-2 text-muted-foreground animate-in fade-in duration-500">
        <div className="flex gap-1">
          <span className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: '0ms' }} />
          <span className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: '150ms' }} />
          <span className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: '300ms' }} />
        </div>
        <span className="text-sm animate-pulse">AI is analyzing your requirements...</span>
      </div>
    </div>
  )
}