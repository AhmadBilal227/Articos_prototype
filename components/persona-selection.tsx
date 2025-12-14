'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PersonaAttribute {
  id: string
  name: string
  description?: string
  selected?: boolean
  isCore?: boolean
  category?: string
  importance?: string
}

interface Persona {
  role: string
  description?: string
  summary?: string
  relevance?: string
  preSelected?: boolean
  selected?: boolean
  attributes?: PersonaAttribute[]
  studyRelevance?: string
  researchFocus?: string[]
}

interface PersonaSelectionProps {
  personas: Persona[]
  onContinue: (selectedPersonas: string[]) => void
  onPersonaToggle?: (role: string) => void
  onAttributeToggle?: (role: string, attributeId: string) => void
  websiteUrl?: string
  websiteDescription?: string
  screenshotUrl?: string
}

// Core attributes that are always included
const CORE_ATTRIBUTES = ['age', 'income', 'name', 'story']

// Key attributes that are pre-selected by default
const DEFAULT_ATTRIBUTES = [
  'demographics',
  'personality', 
  'day-in-life',
  'goals',
  'needs',
  'pains'
]

export function PersonaSelection({ 
  personas, 
  onContinue,
  onPersonaToggle,
  onAttributeToggle,
  websiteUrl,
  websiteDescription,
  screenshotUrl
}: PersonaSelectionProps) {
  // Initialize based on persona.selected or preSelected
  const [selectedPersonas, setSelectedPersonas] = useState<Set<string>>(
    new Set(personas.filter(p => p.selected || p.preSelected).map(p => p.role))
  )
  
  // Track attribute selections locally
  const [attributeSelections, setAttributeSelections] = useState<Record<string, boolean>>({})
  const [isProcessing, setIsProcessing] = useState(false)
  const [animatedText, setAnimatedText] = useState('')
  const [isImageLoading, setIsImageLoading] = useState(true)
  const [showPersonaSection, setShowPersonaSection] = useState(false)
  const fullText = "Please review the audience roles identified and proceed to persona generation."
  
  // Sync selected personas with store state when personas change
  useEffect(() => {
    setSelectedPersonas(new Set(personas.filter(p => p.selected || p.preSelected).map(p => p.role)))
  }, [personas])

  // Animation sequence: Show website first, then persona section
  useEffect(() => {
    if (websiteUrl) {
      // Delay showing persona section until website card has animated
      const timer = setTimeout(() => {
        setShowPersonaSection(true)
      }, 800) // Wait for website card animation
      
      return () => clearTimeout(timer)
    } else {
      setShowPersonaSection(true)
    }
  }, [websiteUrl])

  // Typewriter effect for the text
  useEffect(() => {
    if (!showPersonaSection) return
    
    let index = 0
    const interval = setInterval(() => {
      if (index <= fullText.length) {
        setAnimatedText(fullText.slice(0, index))
        index++
      } else {
        clearInterval(interval)
      }
    }, 20) // 20ms per character
    
    return () => clearInterval(interval)
  }, [showPersonaSection])

  const togglePersona = (role: string) => {
    const newSelected = new Set(selectedPersonas)
    if (newSelected.has(role)) {
      newSelected.delete(role)
    } else {
      newSelected.add(role)
    }
    setSelectedPersonas(newSelected)
    
    // Call the store action to persist the selection
    onPersonaToggle?.(role)
  }

  const toggleAttribute = (attributeId: string) => {
    const currentValue = attributeSelections[attributeId] || false
    setAttributeSelections(prev => ({
      ...prev,
      [attributeId]: !currentValue
    }))
    
    // Call the store action to persist attribute selection for all selected personas
    Array.from(selectedPersonas).forEach(role => {
      const persona = personas.find(p => p.role === role)
      if (persona?.attributes?.some(a => a.id === attributeId)) {
        onAttributeToggle?.(role, attributeId)
      }
    })
  }

  const handleContinue = () => {
    setIsProcessing(true)
    onContinue(Array.from(selectedPersonas))
  }

  // Split personas into rows for display
  const firstRowCount = Math.ceil(personas.length / 2)
  const firstRow = personas.slice(0, firstRowCount)
  const secondRow = personas.slice(firstRowCount)

  // Get all unique attributes from selected personas
  const getAttributesForSelectedPersonas = () => {
    const attributeMap = new Map<string, PersonaAttribute>()
    
    // Helper to format attribute names
    const formatAttributeName = (id: string) => {
      return id.split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ')
    }
    
    // First, add core attributes (always included, not toggleable)
    CORE_ATTRIBUTES.forEach(attrId => {
      attributeMap.set(attrId, {
        id: attrId,
        name: formatAttributeName(attrId),
        selected: true,
        isCore: true
      })
    })
    
    // Then add other attributes from selected personas
    Array.from(selectedPersonas).forEach(role => {
      const persona = personas.find(p => p.role === role)
      if (persona?.attributes) {
        persona.attributes.forEach(attr => {
          if (!CORE_ATTRIBUTES.includes(attr.id) && !attributeMap.has(attr.id)) {
            attributeMap.set(attr.id, {
              ...attr,
              name: attr.name || formatAttributeName(attr.id),
              selected: attr.selected !== false && DEFAULT_ATTRIBUTES.includes(attr.id)
            })
          }
        })
      }
    })
    
    return Array.from(attributeMap.values())
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500" data-persona-selection>
      {/* Website preview card if URL provided */}
      {websiteUrl && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
          <p className="text-base text-foreground mb-4">
            Does the articos website screenshot looks correct?
          </p>
          
          <Card className="bg-muted/50 border-0 dark:bg-[#30302e] w-full py-0">
            <CardContent className="flex gap-6 p-0">
              <div className="w-[480px] h-[270px] m-4 bg-muted dark:bg-[#1a1a1a] rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 relative">
                {/* Blur placeholder background */}
                <div className="absolute inset-0 bg-gradient-to-br from-muted to-muted/80 dark:from-[#2a2a2a] dark:to-[#1a1a1a]" />
                
                {screenshotUrl && screenshotUrl !== '' ? (
                  <>
                    {/* Low quality placeholder while loading */}
                    <div className={`absolute inset-0 ${!isImageLoading ? 'opacity-0' : 'opacity-100'} transition-opacity duration-300`}>
                      <div className="w-full h-full bg-muted dark:bg-[#1a1a1a] animate-pulse" />
                    </div>
                    
                    <img
                      src={screenshotUrl}
                      alt="Website screenshot"
                      className={`relative w-full h-full object-cover transition-opacity duration-300 ${isImageLoading ? 'opacity-0' : 'opacity-100'}`}
                      loading="eager"
                      fetchPriority="high"
                      onError={(e) => {
                        // Fallback to placeholder on error
                        console.error('Screenshot failed to load:', screenshotUrl)
                        setIsImageLoading(false)
                        e.currentTarget.style.display = 'none'
                        // Show the placeholder div
                        const placeholder = e.currentTarget.parentElement?.querySelector('.screenshot-placeholder')
                        if (placeholder) {
                          placeholder.classList.remove('hidden')
                        }
                      }}
                      onLoad={() => {
                        setIsImageLoading(false)
                      }}
                    />
                    
                    {/* Animated loading overlay */}
                    {isImageLoading && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="text-center">
                          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground/60 mx-auto mb-2" />
                          <span className="text-xs text-muted-foreground/60">Loading preview...</span>
                        </div>
                      </div>
                    )}
                  </>
                ) : null}
                
                {/* Placeholder when no URL or on error */}
                <div className={`screenshot-placeholder absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-4 ${screenshotUrl && screenshotUrl !== '' ? "hidden" : ""}`}>
                  <div className="w-16 h-16 mb-4 rounded-lg bg-muted-foreground/10 flex items-center justify-center">
                    <svg className="w-8 h-8 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <span className="text-sm text-center">Website screenshot</span>
                </div>
              </div>
              
              <div className="flex flex-col justify-center py-4 pr-6 flex-1 min-w-0">
                <h2 className="text-2xl font-bold mb-4 truncate">{websiteUrl}</h2>
                <div className="text-sm text-muted-foreground leading-relaxed space-y-1">
                  {websiteDescription ? (
                    websiteDescription.split('\n').map((line, index) => (
                      <p key={index} className="break-words">{line}</p>
                    ))
                  ) : (
                    'Analyzing website...'
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Show persona section with animation delay */}
      {showPersonaSection && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <p className="text-base text-foreground">
            <span className="typewriter-text">{animatedText}</span>
            <span className="animate-pulse">|</span>
          </p>

          {/* Persona selection */}
          <div className="space-y-3">
            {/* First row */}
            <div className="flex flex-wrap gap-3">
              {firstRow.map((persona, index) => {
                const isSelected = selectedPersonas.has(persona.role)
                return (
                  <Badge
                    key={persona.role}
                    variant="outline"
                    className={cn(
                      "h-auto px-3 py-2 rounded-lg cursor-pointer transition-colors",
                      "animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both",
                      isSelected 
                        ? "bg-primary/10 border-primary text-primary hover:bg-primary/20" 
                        : "bg-muted border-muted-foreground/20 hover:bg-muted/80"
                    )}
                    style={{ animationDelay: `${index * 100}ms` }}
                    onClick={() => togglePersona(persona.role)}
                  >
                    <div className="flex flex-col items-start gap-0.5">
                      <div className="flex items-center gap-1.5">
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span className="text-xs font-medium">{persona.role}</span>
                      </div>
                      {(persona.description || persona.summary) && (
                        <span className="text-[10px] text-muted-foreground ml-5 leading-tight">
                          {persona.summary ? (
                            // Show first sentence of summary
                            persona.summary.split('. ')[0] + '.'
                          ) : (
                            // Show description parts
                            persona.description.split(/[,()]/)
                              .filter(part => part.trim())
                              .slice(0, 2)
                              .join(' • ')
                          )}
                        </span>
                      )}
                    </div>
                  </Badge>
                )
              })}
            </div>

            {/* Second row */}
            {secondRow.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {secondRow.map((persona, index) => {
                  const isSelected = selectedPersonas.has(persona.role)
                  return (
                    <Badge
                      key={persona.role}
                      variant="outline"
                      className={cn(
                        "h-auto px-3 py-2 rounded-lg cursor-pointer transition-colors",
                        "animate-in fade-in slide-in-from-bottom-2 duration-500 fill-mode-both",
                        isSelected 
                          ? "bg-primary/10 border-primary text-primary hover:bg-primary/20" 
                          : "bg-muted border-muted-foreground/20 hover:bg-muted/80"
                      )}
                      style={{ animationDelay: `${(index + firstRowCount) * 100}ms` }}
                      onClick={() => togglePersona(persona.role)}
                    >
                      <div className="flex flex-col items-start gap-0.5">
                        <div className="flex items-center gap-1.5">
                          {isSelected && <Check className="w-3.5 h-3.5" />}
                          <span className="text-xs font-medium">{persona.role}</span>
                        </div>
                        {(persona.description || persona.summary) && (
                          <span className="text-[10px] text-muted-foreground ml-5 leading-tight">
                            {persona.summary ? (
                              // Show first sentence of summary
                              persona.summary.split('. ')[0] + '.'
                            ) : (
                              // Show description parts
                              persona.description.split(/[,()]/)
                                .filter(part => part.trim())
                                .slice(0, 2)
                                .join(' • ')
                            )}
                          </span>
                        )}
                      </div>
                    </Badge>
                  )
                })}
              </div>
            )}
          </div>

          {/* Simple Attribute Toggle Buttons */}
          {selectedPersonas.size > 0 && (
            <div className="space-y-4 animate-in fade-in duration-500" style={{ animationDelay: '300ms' }}>
              <div className="text-sm font-medium text-foreground">
                Select persona attributes to include
              </div>
              
              <div className="flex flex-wrap gap-2">
                {getAttributesForSelectedPersonas()
                  .filter(attr => !attr.isCore) // Hide core attributes completely
                  .map((attr) => {
                  
                  // Check if this attribute is selected (either from initial state or local selection)
                  const isSelected = attributeSelections[attr.id] !== undefined 
                    ? attributeSelections[attr.id] 
                    : attr.selected
                  
                  return (
                    <Badge
                      key={attr.id}
                      variant="outline"
                      className={cn(
                        "h-8 px-3 py-1.5 rounded-md cursor-pointer transition-all",
                        isSelected
                          ? "bg-primary/10 border-primary text-primary hover:bg-primary/20"
                          : "bg-background border-muted-foreground/20 hover:bg-muted/50",
                        attr.importance === 'high' && "font-semibold"
                      )}
                      onClick={() => toggleAttribute(attr.id)}
                      title={attr.description}
                    >
                      <div className="flex items-center gap-1.5">
                        {isSelected && <Check className="w-3 h-3" />}
                        <span className="text-xs">{attr.name}</span>
                        {attr.importance === 'high' && (
                          <span className="text-[10px] opacity-60">●</span>
                        )}
                      </div>
                    </Badge>
                  )
                })}
              </div>
              
              <p className="text-xs text-muted-foreground">
                Core attributes (age, income, name, story) are automatically included. {getAttributesForSelectedPersonas().filter(a => !a.isCore).some(a => a.importance === 'high') && 'Attributes marked with ● are high importance.'} Select additional context-specific attributes below.
              </p>
            </div>
          )}
        </div>
      )}

      {showPersonaSection && (
        <>
          <Separator className="bg-border" />

          {/* Action buttons */}
          <div className="flex items-center gap-4 animate-in fade-in duration-500" style={{ animationDelay: '400ms' }}>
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
        </>
      )}
    </div>
  )
}