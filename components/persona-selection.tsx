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

  // No need to split personas anymore with grid layout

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

          {/* Persona selection - Improved grid layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {personas.map((persona, index) => {
              const isSelected = selectedPersonas.has(persona.role)
              const isPreSelected = persona.preSelected
              return (
                <div
                  key={persona.role}
                  className={cn(
                    "group relative p-3 rounded-xl border-2 cursor-pointer transition-all duration-200",
                    "animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both",
                    "hover:shadow-md hover:-translate-y-0.5",
                    isSelected 
                      ? "bg-primary/5 border-primary shadow-sm" 
                      : "bg-card border-border hover:border-muted-foreground/30"
                  )}
                  style={{ animationDelay: `${index * 50}ms` }}
                  onClick={() => togglePersona(persona.role)}
                >
                  {/* Selection indicator */}
                  <div className={cn(
                    "absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center transition-all",
                    isSelected 
                      ? "bg-primary text-primary-foreground scale-100" 
                      : "bg-muted scale-0"
                  )}>
                    <Check className="w-3.5 h-3.5" />
                  </div>

                  {/* Pre-selected badge */}
                  {isPreSelected && !isSelected && (
                    <div className="absolute -top-2 -left-2">
                      <Badge variant="secondary" className="h-5 text-[10px] px-1.5">
                        Recommended
                      </Badge>
                    </div>
                  )}

                  {/* Content */}
                  <div className="space-y-2">
                    <div className="font-medium text-sm leading-tight">
                      {persona.role}
                    </div>
                    
                    {/* Show summary if available, otherwise show description */}
                    {persona.summary ? (
                      <div className="space-y-0.5 text-[11px] text-muted-foreground">
                        {persona.summary.split('. ')
                          .filter(sentence => sentence.trim())
                          .slice(0, 2)
                          .map((sentence, i) => (
                            <div key={i} className="leading-tight">
                              {sentence.trim()}{sentence.trim().endsWith('.') ? '' : '.'}
                            </div>
                          ))}
                      </div>
                    ) : persona.description ? (
                      <div className="space-y-0.5 text-[11px] text-muted-foreground">
                        {persona.description.split(/[,()]/)
                          .filter(part => part.trim())
                          .slice(0, 2)
                          .map((part, i) => (
                            <div key={i} className="leading-tight">
                              {part.trim()}
                            </div>
                          ))}
                      </div>
                    ) : null}

                    {/* Quick stats or indicators */}
                    <div className="flex items-center gap-2 pt-1">
                      <div className={cn(
                        "h-1 flex-1 rounded-full bg-muted overflow-hidden",
                        isSelected && "bg-primary/20"
                      )}>
                        <div 
                          className={cn(
                            "h-full bg-gradient-to-r transition-all duration-300",
                            isSelected 
                              ? "from-primary to-primary/70 w-full" 
                              : "from-muted-foreground/20 to-muted-foreground/10 w-0"
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Attribute Selection Section */}
          {selectedPersonas.size > 0 && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '400ms' }}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-medium text-foreground">
                    Persona Attributes
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Choose which attributes to include in your personas
                  </p>
                </div>
                <Badge variant="secondary" className="text-xs">
                  {getAttributesForSelectedPersonas().filter(a => !a.isCore && (attributeSelections[a.id] ?? a.selected)).length} selected
                </Badge>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                {getAttributesForSelectedPersonas()
                  .filter(attr => !attr.isCore) // Hide core attributes completely
                  .map((attr) => {
                  
                  // Check if this attribute is selected (either from initial state or local selection)
                  const isSelected = attributeSelections[attr.id] !== undefined 
                    ? attributeSelections[attr.id] 
                    : attr.selected
                  
                  return (
                    <button
                      key={attr.id}
                      onClick={() => toggleAttribute(attr.id)}
                      className={cn(
                        "group relative flex items-center justify-between p-2.5 rounded-lg border transition-all",
                        "hover:shadow-sm",
                        isSelected
                          ? "bg-primary/5 border-primary text-foreground"
                          : "bg-card border-border hover:border-muted-foreground/30"
                      )}
                    >
                      <div className="flex items-start gap-2 text-left">
                        <div className={cn(
                          "mt-0.5 w-4 h-4 rounded flex items-center justify-center flex-shrink-0 transition-all",
                          isSelected 
                            ? "bg-primary text-primary-foreground" 
                            : "bg-muted"
                        )}>
                          {isSelected && <Check className="w-2.5 h-2.5" />}
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-medium leading-none">
                              {attr.name}
                            </span>
                            {attr.importance === 'high' && (
                              <Badge variant="secondary" className="h-3.5 px-1 text-[9px]">
                                Key
                              </Badge>
                            )}
                          </div>
                          <span className="text-[10px] text-muted-foreground leading-tight line-clamp-1">
                            {attr.description}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
              
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <p className="text-xs text-muted-foreground">
                  Core attributes (age, income, name, story) are automatically included for all personas
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {showPersonaSection && (
        <>
          <Separator className="bg-border" />

          {/* Action section with summary */}
          <div className="space-y-4">
            {/* Selection summary */}
            {selectedPersonas.size > 0 && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {Array.from(selectedPersonas).slice(0, 3).map((role, i) => (
                      <div
                        key={role}
                        className="w-8 h-8 rounded-full bg-primary/10 border-2 border-background flex items-center justify-center"
                        style={{ zIndex: 3 - i }}
                      >
                        <span className="text-[10px] font-medium text-primary">
                          {role.charAt(0)}
                        </span>
                      </div>
                    ))}
                    {selectedPersonas.size > 3 && (
                      <div className="w-8 h-8 rounded-full bg-muted border-2 border-background flex items-center justify-center">
                        <span className="text-[10px] font-medium text-muted-foreground">
                          +{selectedPersonas.size - 3}
                        </span>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {selectedPersonas.size} persona{selectedPersonas.size !== 1 ? 's' : ''} selected
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ready to generate detailed profiles
                    </p>
                  </div>
                </div>
                <Button 
                  onClick={handleContinue}
                  disabled={isProcessing}
                  size="sm"
                  className="min-w-28"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" />
                      Processing
                    </>
                  ) : (
                    <>
                      Continue
                      <svg className="w-3.5 h-3.5 ml-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* Empty state */}
            {selectedPersonas.size === 0 && (
              <div className="text-center p-6 rounded-lg border-2 border-dashed border-muted-foreground/20">
                <p className="text-sm text-muted-foreground">
                  Select at least one persona to continue
                </p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}