# AI Interaction Patterns Analysis for Articos

## Current Implementation Review

### Current Pattern: Inline Chat
- **What we have**: Traditional chat interface with AI asking concise questions
- **Strengths**: 
  - Familiar chat paradigm
  - Full conversation history visible
  - Natural conversational flow
- **Weaknesses**:
  - Can feel like an interrogation
  - Limited visual hierarchy
  - No clear progress indication
  - Suggested responses feel disconnected

## Alternative Interaction Patterns

### 1. Progressive Disclosure Cards
Instead of chat messages, use cards that progressively reveal context gathering:

```
┌─────────────────────────────────────┐
│ Research Setup                  1/4 │
├─────────────────────────────────────┤
│ What are you researching?           │
│                                     │
│ [Input field.....................]  │
│                                     │
│ Popular topics:                     │
│ • User onboarding                   │
│ • Checkout flow                     │
│ • Mobile experience                 │
└─────────────────────────────────────┘
```

**Benefits**:
- Clear progress indication (1/4, 2/4, etc.)
- Better visual hierarchy
- Feels like a guided form, not interrogation
- Can show/hide optional fields

### 2. Modal/Popup Wizard
Multi-step modal that guides through context gathering:

```
┌─────────────────────────────────────────┐
│ Let's set up your research         [X] │
├─────────────────────────────────────────┤
│                                         │
│  Step 1: Research Topic                 │
│  ──────────────────────                 │
│                                         │
│  What product or feature?               │
│  [____________________________]         │
│                                         │
│  [Back]              [Next: Audience →] │
└─────────────────────────────────────────┘
```

**Benefits**:
- Focused attention (modal blocks other UI)
- Clear step-by-step progression
- Easy to go back/forward
- Feels more structured

### 3. Interactive Canvas
Visual workspace where context builds spatially:

```
┌────────────────────────────────────────────────┐
│                 Research Canvas                 │
├────────────────────────────────────────────────┤
│                                                │
│    ┌─────────────┐      ┌─────────────┐      │
│    │  Research   │ ───> │   Target    │      │
│    │   Topic     │      │  Audience   │      │
│    └─────────────┘      └─────────────┘      │
│           │                                    │
│           ▼                                    │
│    ┌─────────────┐      ┌─────────────┐      │
│    │    Goals    │      │ Questions   │      │
│    │             │      │  to Answer  │      │
│    └─────────────┘      └─────────────┘      │
│                                                │
└────────────────────────────────────────────────┘
```

**Benefits**:
- Visual representation of research structure
- See all context at once
- Drag and drop to reorganize
- More engaging than text

### 4. Smart Quick Actions
Instead of open questions, provide smart action buttons:

```
┌─────────────────────────────────────────────┐
│ What would you like to research?            │
├─────────────────────────────────────────────┤
│                                             │
│  Quick Start:                               │
│  ┌──────────────┐ ┌──────────────┐        │
│  │ 🔍 Discovery │ │ ✓ Validate   │        │
│  │   Research   │ │   Problem    │        │
│  └──────────────┘ └──────────────┘        │
│                                             │
│  ┌──────────────┐ ┌──────────────┐        │
│  │ 💡 Solution  │ │ 🌐 Analyze   │        │
│  │  Validation  │ │  Website     │        │
│  └──────────────┘ └──────────────┘        │
│                                             │
│  Or describe your research:                 │
│  [Type here........................]       │
└─────────────────────────────────────────────┘
```

**Benefits**:
- Reduces cognitive load
- Faster to get started
- Still allows custom input
- Visual and intuitive

## Recommendation: Hybrid Approach

### Phase 1: Smart Entry (Current Implementation)
Keep the current use case selection cards but enhance them

### Phase 2: Context Wizard (New)
Replace inline chat questions with a modal wizard:

```tsx
// When user selects a use case
const handleUseCaseSelect = (useCase: string) => {
  setShowContextWizard(true)
  setResearchType(useCase)
}

// Context wizard component
<ContextWizard
  isOpen={showContextWizard}
  researchType={researchType}
  onComplete={(context) => {
    // Start deep research
    startResearch(context)
  }}
/>
```

### Phase 3: Research Progress View
Show research progress in a dedicated UI:

```
┌─────────────────────────────────────────────┐
│ Researching: User onboarding best practices │
├─────────────────────────────────────────────┤
│                                             │
│ ▓▓▓▓▓▓▓▓░░░░░░░ 45% Complete               │
│                                             │
│ ✓ Understanding your requirements           │
│ ✓ Searching academic sources                │
│ ⟳ Analyzing industry examples               │
│ ○ Synthesizing recommendations              │
│                                             │
│ [Pause Research]                            │
└─────────────────────────────────────────────┘
```

## Implementation Priority

1. **Immediate**: Improve current chat with better visual hierarchy
2. **Next Sprint**: Build context wizard for structured input
3. **Future**: Add canvas view for complex research

## Code Example: Context Wizard

```tsx
interface ContextWizardProps {
  isOpen: boolean
  researchType: string
  onComplete: (context: ResearchContext) => void
}

export function ContextWizard({ isOpen, researchType, onComplete }: ContextWizardProps) {
  const [step, setStep] = useState(1)
  const [context, setContext] = useState<Partial<ResearchContext>>({
    researchType: researchType as any
  })

  const steps = [
    {
      title: "What's your research subject?",
      field: 'researchSubject',
      placeholder: 'e.g., mobile checkout flow, user onboarding',
      suggestions: ['User onboarding', 'Checkout process', 'Search functionality']
    },
    {
      title: "Who's your target audience?", 
      field: 'targetAudience',
      placeholder: 'e.g., small business owners, students',
      suggestions: ['Consumers', 'Business users', 'Developers']
    },
    {
      title: "What are your main goals?",
      field: 'researchGoals',
      placeholder: 'What do you want to achieve?',
      multiSelect: true,
      suggestions: [
        'Increase conversion',
        'Reduce drop-off',
        'Improve usability',
        'Validate assumptions'
      ]
    }
  ]

  return (
    <Dialog open={isOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Let's set up your research</DialogTitle>
          <Progress value={(step / steps.length) * 100} />
        </DialogHeader>
        
        <div className="py-6">
          <h3 className="text-lg mb-4">{steps[step - 1].title}</h3>
          {/* Render appropriate input based on step */}
        </div>
        
        <DialogFooter>
          <Button variant="outline" onClick={() => setStep(step - 1)}>
            Back
          </Button>
          <Button onClick={() => {
            if (step === steps.length) {
              onComplete(context as ResearchContext)
            } else {
              setStep(step + 1)
            }
          }}>
            {step === steps.length ? 'Start Research' : 'Next'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
```

## Summary

The current inline chat approach works but can be improved. A wizard-based approach for context gathering followed by a progress view for research would provide:

1. **Better UX**: Clear steps, progress indication
2. **Reduced friction**: Structured input vs open-ended questions  
3. **Professional feel**: More app-like, less chatbot-like
4. **Flexibility**: Can still handle edge cases

This maintains the conversational AI benefits while adding structure where it helps users.