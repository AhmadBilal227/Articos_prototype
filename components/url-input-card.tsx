'use client'

import { useState, useRef, useCallback } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Globe, ImageIcon, Upload, ArrowRight, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface UrlInputCardProps {
  onSubmit: (value: string) => void
  isLoading?: boolean
}

export function UrlInputCard({ onSubmit, isLoading }: UrlInputCardProps) {
  const [url, setUrl] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = () => {
    if (url.trim() && !isLoading) {
      onSubmit(url.trim())
    }
  }

  const handleFileUpload = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      return
    }

    setUploadedFile(file)
    setUploadProgress(0)

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval)
          return 90
        }
        return prev + 10
      })
    }, 200)

    try {
      const reader = new FileReader()
      reader.onloadend = async () => {
        const base64 = reader.result as string
        setUploadProgress(100)
        clearInterval(progressInterval)
        
        // Submit the image
        onSubmit(base64)
        
        // Reset
        setUploadedFile(null)
        setUploadProgress(0)
        setUrl('')
      }
      reader.readAsDataURL(file)
    } catch {
      clearInterval(progressInterval)
      setUploadedFile(null)
      setUploadProgress(0)
    }
  }, [onSubmit])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const file = e.dataTransfer.files[0]
    if (file && file.type.startsWith('image/')) {
      handleFileUpload(file)
    }
  }, [handleFileUpload])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  return (
    <div className="animate-in fade-in slide-in-from-bottom-2 duration-200 w-full" data-url-input>
      <Card className="bg-muted/50 border-0 dark:bg-[#30302e] w-full shadow-sm">
        <CardContent className="p-6">
          <div className="space-y-6">
            {/* Header */}
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-foreground">
                Share your landing page
              </h3>
              <p className="text-sm text-muted-foreground">
                Enter a URL or upload a screenshot to get started
              </p>
            </div>

            {/* URL Input */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Globe className="w-4 h-4" />
                Website URL
              </label>
              <div className="flex gap-2">
                <Input
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSubmit()}
                  disabled={isLoading || uploadedFile !== null}
                  className="flex-1"
                />
                <Button
                  onClick={handleSubmit}
                  disabled={!url.trim() || isLoading || uploadedFile !== null}
                  size="sm"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-muted px-2 text-muted-foreground">Or</span>
              </div>
            </div>

            {/* Screenshot Upload */}
            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Upload Screenshot
              </label>
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={cn(
                  "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                  isDragging
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/20 hover:border-muted-foreground/40",
                  uploadedFile && "pointer-events-none opacity-50"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleFileUpload(file)
                  }}
                  className="hidden"
                  disabled={isLoading || uploadedFile !== null}
                />

                {uploadedFile ? (
                  <div className="space-y-2">
                    <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">
                      Uploading... {uploadProgress}%
                    </p>
                    <div className="w-full max-w-xs mx-auto">
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Drag and drop or{' '}
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="text-primary hover:underline font-medium"
                        disabled={isLoading}
                      >
                        browse
                      </button>{' '}
                      to upload
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      PNG, JPG, GIF up to 10MB
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}