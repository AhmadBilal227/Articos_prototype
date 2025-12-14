'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import type { ResearchContext } from '@/lib/agents/types'

interface ContextWizardProps {
  isOpen: boolean
  researchType: string
  onComplete: (context: Partial<ResearchContext>) => void
  onClose: () => void
}

interface WizardStep {
  id: string
  title: string
  description?: string
  field: keyof ResearchContext
  type: 'text' | 'select' | 'multiselect'
  placeholder?: string
  suggestions?: string[]
  required?: boolean
}

export function ContextWizard({ isOpen, researchType, onComplete, onClose }: ContextWizardProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [context, setContext] = useState<Partial<ResearchContext>>({
    researchType: researchType as any,
    researchGoals: [],
    keyQuestions: [],
    constraints: []
  })

  const steps: WizardStep[] = [
    {
      id: 'subject',
      title: "What's your research subject?",
      description: "What product, feature, or experience are you researching?",
      field: 'researchSubject',
      type: 'text',
      placeholder: 'e.g., mobile checkout flow, user onboarding',
      suggestions: ['User onboarding', 'Checkout process', 'Search functionality', 'Navigation menu'],
      required: true
    },
    {
      id: 'audience',
      title: "Who's your target audience?",
      description: "Who are the users you want to understand?",
      field: 'targetAudience',
      type: 'text',
      placeholder: 'e.g., small business owners, students',
      suggestions: ['Consumers', 'Business users', 'Developers', 'Students', 'Healthcare professionals'],
      required: true
    },
    {
      id: 'goals',
      title: 'What do you want to learn?',
      description: 'Select your main research objectives',
      field: 'researchGoals',
      type: 'multiselect',
      suggestions: [
        'Understand user pain points',
        'Identify improvement opportunities', 
        'Validate product-market fit',
        'Measure user satisfaction',
        'Discover unmet needs',
        'Test usability',
        'Analyze competitor approaches'
      ]
    },
    {
      id: 'questions',
      title: 'Any specific questions?',
      description: 'What key questions need answers? (Optional)',
      field: 'keyQuestions',
      type: 'multiselect',
      placeholder: 'Add a question and press Enter',
      suggestions: [
        'What prevents users from completing their goals?',
        'How do users currently solve this problem?',
        'What features are most valuable?',
        'Where do users get confused?'
      ]
    }
  ]

  const currentStepData = steps[currentStep]
  const progress = ((currentStep + 1) / steps.length) * 100

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      // Complete the wizard
      onComplete({
        ...context,
        isContextComplete: true
      })
    }
  }

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const updateContext = (field: keyof ResearchContext, value: any) => {
    setContext(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const isCurrentStepValid = () => {
    const value = context[currentStepData.field]
    if (currentStepData.required) {
      if (Array.isArray(value)) {
        return value.length > 0
      }
      return !!value
    }
    return true
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[500px] p-0">
        <div className="p-6 pb-0">
          <DialogHeader>
            <DialogTitle>Research Setup</DialogTitle>
            <DialogDescription>
              Let's gather some context to help you get the best insights
            </DialogDescription>
          </DialogHeader>
          
          <Progress value={progress} className="mt-4" />
        </div>

        <div className="p-6">
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium">{currentStepData.title}</h3>
              {currentStepData.description && (
                <p className="text-sm text-muted-foreground mt-1">
                  {currentStepData.description}
                </p>
              )}
            </div>

            {/* Text input */}
            {currentStepData.type === 'text' && (
              <div className="space-y-3">
                <Input
                  placeholder={currentStepData.placeholder}
                  value={(context[currentStepData.field] as string) || ''}
                  onChange={(e) => updateContext(currentStepData.field, e.target.value)}
                  className="w-full"
                />
                
                {currentStepData.suggestions && (
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">Popular choices:</p>
                    <div className="flex flex-wrap gap-2">
                      {currentStepData.suggestions.map((suggestion) => (
                        <Button
                          key={suggestion}
                          variant="outline"
                          size="sm"
                          onClick={() => updateContext(currentStepData.field, suggestion)}
                          className="text-xs"
                        >
                          {suggestion}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Multi-select */}
            {currentStepData.type === 'multiselect' && (
              <div className="space-y-3">
                <div className="space-y-2">
                  {currentStepData.suggestions?.map((option) => {
                    const values = (context[currentStepData.field] as string[]) || []
                    const isChecked = values.includes(option)
                    
                    return (
                      <div key={option} className="flex items-start space-x-3 py-2">
                        <Checkbox
                          id={option}
                          checked={isChecked}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              updateContext(currentStepData.field, [...values, option])
                            } else {
                              updateContext(currentStepData.field, values.filter(v => v !== option))
                            }
                          }}
                        />
                        <Label 
                          htmlFor={option} 
                          className="text-sm font-normal cursor-pointer"
                        >
                          {option}
                        </Label>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="p-6 pt-0 flex flex-row justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            disabled={currentStep === 0}
          >
            Back
          </Button>
          
          <Button
            onClick={handleNext}
            disabled={!isCurrentStepValid()}
          >
            {currentStep === steps.length - 1 ? 'Start Research' : 'Next'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}