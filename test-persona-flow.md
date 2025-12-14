# Persona Selection Flow Test Checklist

## Test Steps:

1. **Website Preview Animation**
   - [ ] Enter a URL (e.g., articos.com)
   - [ ] Website preview card should animate in first (slide-in-from-bottom-4, duration-700)
   - [ ] Screenshot should load with loading spinner if taking time
   - [ ] Website description should be displayed

2. **Persona Roles Animation**
   - [ ] After website preview (800ms delay), persona section should appear
   - [ ] Typewriter effect should animate the instruction text
   - [ ] Persona badges should animate in one by one (100ms delay between each)
   - [ ] Pre-selected personas should show with primary color and checkmark

3. **Attributes Section**
   - [ ] When personas are selected, attributes section should fade in
   - [ ] Core attributes (Name, Age, Income, Story) should be shown as disabled/locked
   - [ ] Default attributes should be pre-selected with checkmarks
   - [ ] Clicking an attribute should toggle its selection state
   - [ ] Attribute changes should update across all selected personas

4. **Generated Personas**
   - [ ] After clicking Continue, personas should be generated
   - [ ] Each persona should include all selected attributes
   - [ ] Core attributes should always be included
   - [ ] Deselected attributes should not appear in the final personas

## Console Checks:

1. Check browser console for:
   - [ ] No errors related to missing attributes
   - [ ] No warnings about undefined properties
   - [ ] Successful API calls logged

## Changes Made:

1. **Added attributes to personas in orchestrator**
   - Created `addAttributesToPersonas` helper function
   - Applied to all persona responses
   - Includes core and default attributes

2. **Attributes Structure**
   ```typescript
   attributes: [
     { id: 'name', name: 'Name', selected: true, isCore: true },
     { id: 'age', name: 'Age', selected: true, isCore: true },
     { id: 'income', name: 'Income', selected: true, isCore: true },
     { id: 'story', name: 'Story', selected: true, isCore: true },
     { id: 'demographics', name: 'Demographics', selected: true },
     { id: 'personality', name: 'Personality', selected: true },
     { id: 'day-in-life', name: 'Day in Life', selected: true },
     { id: 'goals', name: 'Goals', selected: true },
     { id: 'needs', name: 'Needs', selected: true },
     { id: 'pains', name: 'Pains', selected: true }
   ]
   ```

3. **Data Flow**
   - Orchestrator → API Response → Store → PersonaSelection Component
   - Attributes are now included at the orchestrator level
   - Store already supports attribute toggling
   - PersonaSelection component properly displays and manages attributes