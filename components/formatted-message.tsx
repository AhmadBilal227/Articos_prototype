"use client"

import { memo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

interface FormattedMessageProps {
  content: string
  className?: string
}

export const FormattedMessage = memo(function FormattedMessage({ content, className }: FormattedMessageProps) {
  return (
    <div className={cn("articos-message prose prose-sm max-w-none dark:prose-invert", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
        // Headings
        h1: ({ children }) => (
          <h1 className="text-2xl font-semibold mt-6 mb-4 text-[#f7f7ed] dark:text-foreground">
            {children}
          </h1>
        ),
        h2: ({ children }) => (
          <h2 className="text-xl font-semibold mt-5 mb-3 text-[#f7f7ed] dark:text-foreground">
            {children}
          </h2>
        ),
        h3: ({ children }) => (
          <h3 className="text-lg font-semibold mt-4 mb-2 text-[#f7f7ed] dark:text-foreground">
            {children}
          </h3>
        ),
        
        // Paragraphs
        p: ({ children }) => (
          <p className="text-base leading-6 mb-4 text-[#f7f7ed] dark:text-foreground">
            {children}
          </p>
        ),
        
        // Lists
        ul: ({ children }) => (
          <ul className="list-disc pl-6 mb-4 space-y-2 text-[#f7f7ed] dark:text-foreground">
            {children}
          </ul>
        ),
        ol: ({ children }) => (
          <ol className="list-decimal pl-6 mb-4 space-y-2 text-[#f7f7ed] dark:text-foreground">
            {children}
          </ol>
        ),
        li: ({ children }) => (
          <li className="text-base leading-6 text-[#f7f7ed] dark:text-foreground">
            {children}
          </li>
        ),
        
        // Code blocks
        code: ({ inline, children }) => {
          if (inline) {
            return (
              <code className="px-1.5 py-0.5 rounded-md bg-[#1a1a19] text-[#9b9991] text-sm font-mono">
                {children}
              </code>
            )
          }
          return (
            <code className="block p-4 rounded-lg bg-[#1a1a19] text-[#9b9991] text-sm font-mono overflow-x-auto mb-4">
              {children}
            </code>
          )
        },
        pre: ({ children }) => <>{children}</>,
        
        // Links
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline"
          >
            {children}
          </a>
        ),
        
        // Blockquotes
        blockquote: ({ children }) => (
          <blockquote className="border-l-4 border-[#4e4e49] pl-4 italic my-4 text-[#9b9991]">
            {children}
          </blockquote>
        ),
        
        // Tables
        table: ({ children }) => (
          <div className="overflow-x-auto mb-4">
            <table className="min-w-full border-collapse">
              {children}
            </table>
          </div>
        ),
        th: ({ children }) => (
          <th className="border border-[#4e4e49] px-4 py-2 text-left font-semibold bg-[#30302e] text-[#f7f7ed]">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="border border-[#4e4e49] px-4 py-2 text-[#f7f7ed]">
            {children}
          </td>
        ),
        
        // Horizontal rules
        hr: () => <hr className="my-6 border-[#4e4e49]" />,
        
        // Strong and emphasis
        strong: ({ children }) => (
          <strong className="font-semibold text-[#f7f7ed]">{children}</strong>
        ),
        em: ({ children }) => (
          <em className="italic">{children}</em>
        ),
      }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
})