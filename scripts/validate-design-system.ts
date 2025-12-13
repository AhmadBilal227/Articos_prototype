#!/usr/bin/env node

import { readFileSync, readdirSync, statSync } from 'fs'
import { join } from 'path'
import { DESIGN_SYSTEM_RULES } from '../lib/design-system'

interface ValidationError {
  file: string
  line: number
  column: number
  error: string
  suggestion?: string
}

const errors: ValidationError[] = []

// Patterns to check
const forbiddenPatterns = [
  // Arbitrary values
  {
    pattern: /className="[^"]*\b(?:p|m|gap|w|h|text|bg|border)-\[[\d.]+(?:px|rem|em|%)?\][^"]*"/g,
    error: 'Arbitrary values are not allowed. Use design system tokens.',
    suggestion: 'Use predefined spacing/sizing classes from the design system.'
  },
  // Hardcoded colors
  {
    pattern: /className="[^"]*\b(?:bg|text|border|ring)-(?:red|blue|green|yellow|gray|slate|zinc|emerald|teal|cyan|sky|indigo|violet|purple|fuchsia|pink|rose|orange|amber|lime|stone)-(?:\d{2,3}|50)\b[^"]*"/g,
    error: 'Hardcoded Tailwind colors are not allowed.',
    suggestion: 'Use semantic color variables like bg-primary, text-muted-foreground, etc.'
  },
  // Inline styles
  {
    pattern: /style\s*=\s*{/g,
    error: 'Inline styles are not allowed.',
    suggestion: 'Use Tailwind classes or component variants instead.'
  },
  // Direct HTML elements for UI components
  {
    pattern: /<button\s+(?!type="submit")[^>]*>/g,
    error: 'Use Button component instead of HTML button.',
    suggestion: 'Import { Button } from "@/components/ui/button"'
  },
  {
    pattern: /<input\s+(?!type="hidden")[^>]*>/g,
    error: 'Use Input component instead of HTML input.',
    suggestion: 'Import { Input } from "@/components/ui/input"'
  },
  {
    pattern: /<select[^>]*>/g,
    error: 'Use Select component instead of HTML select.',
    suggestion: 'Import { Select } from "@/components/ui/select"'
  },
  // Non-standard border radius
  {
    pattern: /rounded-\[[\d.]+(?:px|rem|em|%)?\]/g,
    error: 'Custom border radius values are not allowed.',
    suggestion: 'Use predefined radius classes: rounded-sm, rounded-md, rounded-lg, etc.'
  },
  // Custom shadows
  {
    pattern: /shadow-(?:sm|md|lg|xl|2xl|inner|none)/g,
    error: 'Custom shadows should be avoided. Components have built-in shadows.',
    suggestion: 'Let components handle their own shadows or use the Card component.'
  }
]

// Files to skip
const skipPatterns = [
  /node_modules/,
  /\.next/,
  /\.git/,
  /design-system\.ts$/,
  /validate-design-system\.ts$/,
  /globals\.css$/,
  /tailwind\.config/,
  /CLAUDE\.md$/,
  /DESIGN-SYSTEM\.md$/
]

function shouldSkipFile(filePath: string): boolean {
  return skipPatterns.some(pattern => pattern.test(filePath))
}

function validateFile(filePath: string) {
  if (shouldSkipFile(filePath)) return

  try {
    const content = readFileSync(filePath, 'utf-8')
    const lines = content.split('\n')

    // Check each forbidden pattern
    forbiddenPatterns.forEach(({ pattern, error, suggestion }) => {
      let match
      const regex = new RegExp(pattern.source, pattern.flags)
      
      while ((match = regex.exec(content)) !== null) {
        const position = getLineAndColumn(content, match.index)
        errors.push({
          file: filePath,
          line: position.line,
          column: position.column,
          error,
          suggestion
        })
      }
    })

    // Check for missing component imports when using HTML elements
    const hasButtonImport = content.includes('@/components/ui/button')
    const hasInputImport = content.includes('@/components/ui/input')
    const hasCardImport = content.includes('@/components/ui/card')

    // Simple checks for component usage without imports
    if (content.includes('<Button') && !hasButtonImport && !content.includes('components/ui/button')) {
      errors.push({
        file: filePath,
        line: 1,
        column: 1,
        error: 'Button component used without import',
        suggestion: 'Add: import { Button } from "@/components/ui/button"'
      })
    }

    // Check for className with template literals (less reliable with regex, but catches common cases)
    const templateLiteralPattern = /className=\{`[^`]*\$\{[^}]+\}[^`]*`\}/g
    let templateMatch
    while ((templateMatch = templateLiteralPattern.exec(content)) !== null) {
      const position = getLineAndColumn(content, templateMatch.index)
      errors.push({
        file: filePath,
        line: position.line,
        column: position.column,
        error: 'Avoid template literals in className. Use cn() utility instead.',
        suggestion: 'Use: className={cn("base-classes", conditionalClass && "conditional-classes")}'
      })
    }

  } catch (error) {
    // Skip files that can't be read
  }
}

function getLineAndColumn(content: string, index: number): { line: number; column: number } {
  const lines = content.substring(0, index).split('\n')
  return {
    line: lines.length,
    column: lines[lines.length - 1].length + 1
  }
}

function scanDirectory(dir: string) {
  try {
    const files = readdirSync(dir)
    
    files.forEach(file => {
      const filePath = join(dir, file)
      const stat = statSync(filePath)
      
      if (stat.isDirectory() && !shouldSkipFile(filePath)) {
        scanDirectory(filePath)
      } else if (stat.isFile() && (filePath.endsWith('.tsx') || filePath.endsWith('.ts') || filePath.endsWith('.jsx') || filePath.endsWith('.js'))) {
        validateFile(filePath)
      }
    })
  } catch (error) {
    // Skip directories that can't be accessed
  }
}

// Main execution
console.log('🔍 Validating design system usage...\n')

const projectRoot = process.cwd()
scanDirectory(join(projectRoot, 'app'))
scanDirectory(join(projectRoot, 'components'))
scanDirectory(join(projectRoot, 'lib'))

if (errors.length === 0) {
  console.log('✅ All files follow the design system guidelines!')
} else {
  console.log(`❌ Found ${errors.length} design system violations:\n`)
  
  errors.forEach((error, index) => {
    console.log(`${index + 1}. ${error.file}:${error.line}:${error.column}`)
    console.log(`   Error: ${error.error}`)
    if (error.suggestion) {
      console.log(`   Suggestion: ${error.suggestion}`)
    }
    console.log('')
  })
  
  process.exit(1)
}

export { validateFile, ValidationError }