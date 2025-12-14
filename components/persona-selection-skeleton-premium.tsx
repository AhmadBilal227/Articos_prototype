'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

export function PersonaSelectionSkeletonPremium() {
  return (
    <div className="space-y-8 w-full">
      {/* Main content with staggered animations */}
      <div className="space-y-6 animate-in fade-in duration-500">
        
        {/* Website preview card - matching actual component */}
        <Card className="bg-muted/50 border-0 dark:bg-[#30302e] w-full py-0 overflow-hidden">
          <CardContent className="flex gap-6 p-0">
            {/* Screenshot skeleton - matching actual dimensions */}
            <div className="w-[480px] h-[270px] m-4 bg-muted dark:bg-[#1a1a1a] rounded-lg overflow-hidden relative flex-shrink-0">
              {/* Subtle loading animation */}
              <div className="absolute inset-0 opacity-10">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-muted-foreground to-transparent animate-shimmer" />
              </div>
              
              {/* Pulsing placeholder icon */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-24 h-24 rounded-2xl bg-muted-foreground/10 flex items-center justify-center animate-pulse">
                  <svg className="w-12 h-12 text-muted-foreground/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                </div>
              </div>
              
            </div>
            
            {/* Text content skeleton - matching actual component */}
            <div className="flex flex-col justify-center py-4 pr-6 flex-1 min-w-0 space-y-4">
              <div className="space-y-3">
                <Skeleton className="h-8 w-3/4 bg-muted-foreground/10" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full bg-muted-foreground/10" />
                  <Skeleton className="h-4 w-5/6 bg-muted-foreground/10" />
                  <Skeleton className="h-4 w-4/5 bg-muted-foreground/10" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Review text - matching actual component */}
        <div className="relative">
          <p className="text-base text-foreground animate-in fade-in duration-500 delay-300">
            <span className="typewriter-text">Please review the audience roles identified and proceed to persona generation.</span>
            <span className="animate-pulse">|</span>
          </p>
        </div>
          
        {/* Persona selection skeleton */}
        <div className="space-y-3 animate-in fade-in duration-500 delay-500">
          {/* First row */}
          <div className="flex flex-wrap gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={`persona-${i}`}
                  className="animate-in fade-in slide-in-from-bottom-2"
                  style={{ 
                    animationDelay: `${i * 100}ms`,
                    animationDuration: '500ms',
                    animationFillMode: 'both'
                  }}
                >
                  <div className="h-9 px-3 py-2 rounded-lg border border-muted-foreground/20 bg-muted hover:bg-muted/80 cursor-pointer transition-colors flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded-full bg-muted-foreground/10 animate-pulse" />
                    <Skeleton className="h-3 w-[60px] bg-muted-foreground/10" />
                  </div>
                </div>
              ))}
            </div>
            
          {/* Second row */}
          <div className="flex flex-wrap gap-3">
            {[4, 5, 6].map((i) => {
              const firstRowCount = 4
              return (
                <div
                  key={`persona-${i}`}
                  className="animate-in fade-in slide-in-from-bottom-2"
                  style={{ 
                    animationDelay: `${(i + firstRowCount) * 100}ms`,
                    animationDuration: '500ms',
                    animationFillMode: 'both'
                  }}
                >
                  <div className="h-9 px-3 py-2 rounded-lg border border-muted-foreground/20 bg-muted hover:bg-muted/80 cursor-pointer transition-colors flex items-center gap-1.5">
                    <div className="w-3.5 h-3.5 rounded-full bg-muted-foreground/10 animate-pulse" />
                    <Skeleton className="h-3 w-[60px] bg-muted-foreground/10" />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <Separator className="bg-border animate-in fade-in duration-500 delay-700" />

        {/* Action buttons skeleton */}
        <div className="flex items-center gap-4 animate-in fade-in duration-500 delay-800">
          <Skeleton className="h-10 w-32 rounded-md bg-muted-foreground/10" />
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <div className="w-4 h-4">
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
            <span className="text-xs">Analyzing personas...</span>
          </div>
        </div>
      </div>
    </div>
  )
}