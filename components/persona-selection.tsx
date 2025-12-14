'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Persona {
  role: string
  relevance?: string
  preSelected?: boolean
}

interface PersonaSelectionProps {
  personas: Persona[]
  onContinue: (selectedPersonas: string[]) => void
  websiteUrl?: string
  websiteDescription?: string
  screenshotUrl?: string
}

export function PersonaSelection({ 
  personas, 
  onContinue,
  websiteUrl,
  websiteDescription,
  screenshotUrl
}: PersonaSelectionProps) {
  const [selectedPersonas, setSelectedPersonas] = useState<Set<string>>(
    new Set(personas.filter(p => p.preSelected).map(p => p.role))
  )
  const [isProcessing, setIsProcessing] = useState(false)

  const togglePersona = (role: string) => {
    const newSelected = new Set(selectedPersonas)
    if (newSelected.has(role)) {
      newSelected.delete(role)
    } else {
      newSelected.add(role)
    }
    setSelectedPersonas(newSelected)
  }

  const handleContinue = () => {
    setIsProcessing(true)
    onContinue(Array.from(selectedPersonas))
  }

  // Split personas into rows for display
  const firstRowCount = Math.ceil(personas.length / 2)
  const firstRow = personas.slice(0, firstRowCount)
  const secondRow = personas.slice(firstRowCount)

  return (
    <div className="space-y-6">
      {/* Website preview card if URL provided */}
      {websiteUrl && (
        <>
          <p className="text-base text-foreground">
            Does the articos website screenshot looks correct?
          </p>
          
          <Card className="bg-muted/50 border-0 dark:bg-[#30302e]">
            <CardContent className="flex gap-9 p-0">
              <div className="w-[315px] h-[221px] m-3 bg-muted dark:bg-[#1a1a1a] rounded-lg overflow-hidden flex items-center justify-center">
                {screenshotUrl ? (
                  <img
                    src={screenshotUrl}
                    alt="Website screenshot"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      // Fallback to placeholder on error
                      e.currentTarget.style.display = 'none'
                      e.currentTarget.nextElementSibling?.classList.remove('hidden')
                    }}
                  />
                ) : null}
                <div className={`w-full h-full flex flex-col items-center justify-center text-muted-foreground p-4 ${screenshotUrl ? "hidden" : ""}`}>
                  <div className="w-16 h-16 mb-4 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                    <svg className="w-8 h-8 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-sm text-center">Website screenshot</span>
                </div>
              </div>
              
              <div className="flex flex-col justify-center pr-6">
                <h2 className="text-2xl font-bold mb-4">{websiteUrl}</h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {websiteDescription || 'Analyzing website...'}
                </p>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <p className="text-base text-foreground">
        Please review the audience roles identified and proceed to persona generation.
      </p>

      {/* Persona selection */}
      <div className="space-y-3">
        {/* First row */}
        <div className="flex flex-wrap gap-3">
          {firstRow.map((persona) => {
            const isSelected = selectedPersonas.has(persona.role)
            return (
              <Badge
                key={persona.role}
                variant="outline"
                className={cn(
                  "h-9 px-3 py-2 rounded-lg cursor-pointer transition-colors",
                  isSelected 
                    ? "bg-primary/10 border-primary text-primary hover:bg-primary/20" 
                    : "bg-muted border-muted-foreground/20 hover:bg-muted/80"
                )}
                onClick={() => togglePersona(persona.role)}
              >
                <div className="flex items-center gap-1.5">
                  {isSelected && <Check className="w-3.5 h-3.5" />}
                  <span className="text-xs font-normal">{persona.role}</span>
                </div>
              </Badge>
            )
          })}
        </div>

        {/* Second row */}
        {secondRow.length > 0 && (
          <div className="flex flex-wrap gap-3">
            {secondRow.map((persona) => {
              const isSelected = selectedPersonas.has(persona.role)
              return (
                <Badge
                  key={persona.role}
                  variant="outline"
                  className={cn(
                    "h-9 px-3 py-2 rounded-lg cursor-pointer transition-colors",
                    isSelected 
                      ? "bg-primary/10 border-primary text-primary hover:bg-primary/20" 
                      : "bg-muted border-muted-foreground/20 hover:bg-muted/80"
                  )}
                  onClick={() => togglePersona(persona.role)}
                >
                  <div className="flex items-center gap-1.5">
                    {isSelected && <Check className="w-3.5 h-3.5" />}
                    <span className="text-xs font-normal">{persona.role}</span>
                  </div>
                </Badge>
              )
            })}
          </div>
        )}
      </div>

      <Separator className="bg-border" />

      {/* Action buttons */}
      <div className="flex items-center gap-4">
        <Button 
          onClick={handleContinue}
          disabled={selectedPersonas.size === 0 || isProcessing}
          className="min-w-32"
        >
          {isProcessing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            'Continue'
          )}
        </Button>
        
        {isProcessing && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-xs">Awaiting User Response</span>
          </div>
        )}
      </div>
    </div>
  )
}