"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { ChevronDown, Star, Pencil, Trash2 } from "lucide-react"
import { useState, useEffect, useRef } from "react"

interface StudyHeaderProps {
  title?: string
  onTitleChange?: (newTitle: string) => void
  onStar?: () => void
  onRename?: () => void
  onDelete?: () => void
  onShare?: () => void
  isGeneratingTitle?: boolean
  isNewStudy?: boolean
}

export function StudyHeader({ 
  title, 
  onTitleChange,
  onStar, 
  onRename, 
  onDelete,
  onShare,
  isGeneratingTitle = false,
  isNewStudy = false
}: StudyHeaderProps) {
  const [displayTitle, setDisplayTitle] = useState("New Study")
  const [isEditing, setIsEditing] = useState(false)
  const [editValue, setEditValue] = useState("")
  const [isAnimating, setIsAnimating] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Handle title changes with animation
  useEffect(() => {
    // If it's a new study and no custom title, always show "New Study"
    if (isNewStudy && !title) {
      setDisplayTitle("New Study")
      return
    }
    
    // If we have a title and it's not a new study, show the title
    if (title && !isNewStudy && title !== displayTitle && !isGeneratingTitle && !isEditing) {
      setIsAnimating(true)
      
      // Fade out, update title, then fade in
      setTimeout(() => {
        setDisplayTitle(title)
        setTimeout(() => {
          setIsAnimating(false)
        }, 150)
      }, 150)
    } else if (title && !isNewStudy && !isGeneratingTitle && !isEditing) {
      setDisplayTitle(title)
    }
  }, [title, displayTitle, isGeneratingTitle, isEditing, isNewStudy])

  // Focus input when editing starts
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [isEditing])

  const handleTitleClick = () => {
    setIsEditing(true)
    setEditValue(displayTitle)
  }

  const handleEditSubmit = () => {
    if (editValue.trim() && editValue !== displayTitle) {
      setDisplayTitle(editValue.trim())
      onTitleChange?.(editValue.trim())
    }
    setIsEditing(false)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleEditSubmit()
    } else if (e.key === 'Escape') {
      setEditValue(displayTitle)
      setIsEditing(false)
    }
  }

  const handleRename = () => {
    setIsEditing(true)
    setEditValue(displayTitle)
    onRename?.()
  }

  return (
    <header className="flex w-full h-12 items-center justify-between px-6 py-0">
      <div className="relative w-[280px] h-7">
        {isEditing ? (
          <Input
            ref={inputRef}
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={handleEditSubmit}
            onKeyDown={handleKeyPress}
            className="w-[278px] h-7 bg-[#141413] border-none rounded-md text-[#c2c0b6] font-semibold text-[13px] tracking-[0.13px] leading-5 px-[7px] focus:ring-0 focus:ring-offset-0"
          />
        ) : (
          <>
            <div className="absolute left-0 w-[278px] bg-[#141413] rounded-md top-0 h-7" />
            <div className="absolute left-[247px] w-[31px] bg-black rounded-[0px_6px_6px_0px] top-0 h-7" />
            <div className="absolute top-0 left-[245px] w-px h-7 bg-[#40403d]" />
            
            <div
              onClick={handleTitleClick}
              className="absolute top-[3px] left-[7px] w-[238px] h-5 flex items-center text-left cursor-pointer"
            >
              <span 
                className={`
                  font-semibold text-[#c2c0b6] text-[13px] tracking-[0.13px] leading-5 truncate
                  transition-opacity duration-150
                  ${isAnimating ? 'opacity-30' : 'opacity-100'}
                  ${isGeneratingTitle ? 'animate-pulse opacity-60' : ''}
                  hover:text-[#e7e5da] cursor-text
                `}
              >
                {isGeneratingTitle ? 'Generating study title...' : displayTitle}
              </span>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger className="absolute top-[7px] left-[254px] w-[15px] h-[15px] p-0 cursor-pointer hover:bg-transparent flex items-center justify-center rounded-sm focus:outline-none focus:ring-1 focus:ring-ring border-none bg-transparent">
                <ChevronDown className="w-[15px] h-[15px] text-[#c2c0b6]" />
              </DropdownMenuTrigger>
              
              <DropdownMenuContent 
                className="w-40 bg-[#30302e] border-[#64645e] rounded-lg p-1"
                align="end"
                sideOffset={4}
                alignOffset={0}
              >
                <DropdownMenuItem 
                  onSelect={() => {
                    onStar?.()
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-[#c2c0b6] hover:bg-[#3a3a38] cursor-pointer transition-colors rounded-md"
                >
                  <Star className="w-4 h-4" />
                  <span>Star</span>
                </DropdownMenuItem>
                
                <DropdownMenuItem 
                  onSelect={() => {
                    handleRename()
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-[#c2c0b6] hover:bg-[#3a3a38] cursor-pointer transition-colors rounded-md"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Rename</span>
                </DropdownMenuItem>
                
                <DropdownMenuSeparator className="bg-[#64645e] my-1" />
                
                <DropdownMenuItem 
                  onSelect={() => {
                    onDelete?.()
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-[#fe8181] hover:bg-[#3a3a38] cursor-pointer transition-colors rounded-md"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
      </div>

      {onShare && (
        <Button
          variant="outline"
          onClick={onShare}
          className="h-8 px-3.5 py-1.5 rounded-md border-[0.7px] border-[#5d5d57] bg-transparent hover:bg-[#30302e]"
        >
          <span className="font-normal text-[#c2c0b6] text-sm">
            Share
          </span>
        </Button>
      )}
    </header>
  )
}