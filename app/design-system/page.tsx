"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Field } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Slider } from "@/components/ui/slider"
import { Separator } from "@/components/ui/separator"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Home01Icon, Settings01Icon, User01Icon, AlertCircleIcon, CheckCircleIcon } from "@hugeicons/react"
import { Spinner } from "@/components/ui/spinner"
import { Empty } from "@/components/ui/empty"
import { Kbd } from "@/components/ui/kbd"

export default function DesignSystemShowcase() {
  const [sliderValue, setSliderValue] = useState([50])
  const [switchChecked, setSwitchChecked] = useState(false)

  return (
    <div className="container mx-auto p-4">
      <div className="space-y-8">
        <div>
          <h1 className="text-4xl font-semibold">Design System Showcase</h1>
          <p className="text-muted-foreground mt-2">
            All components and their states in the Maia design system
          </p>
        </div>

        <Separator />

        {/* Buttons Section */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Buttons</h2>
          
          <Card>
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>All available button styles and sizes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button>Default</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="link">Link</Button>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium">Sizes</p>
                <div className="flex items-center gap-2">
                  <Button size="xs">Extra Small</Button>
                  <Button size="sm">Small</Button>
                  <Button>Default</Button>
                  <Button size="lg">Large</Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium">With Icons</p>
                <div className="flex items-center gap-2">
                  <Button size="icon">
                    <Home01Icon className="size-4" />
                  </Button>
                  <Button variant="outline" size="icon-sm">
                    <Settings01Icon className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon-lg">
                    <User01Icon className="size-4" />
                  </Button>
                  <Button>
                    <Home01Icon className="mr-2 size-4" />
                    With Icon
                  </Button>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium">States</p>
                <div className="flex items-center gap-2">
                  <Button disabled>Disabled</Button>
                  <Button disabled>
                    <Spinner className="mr-2" />
                    Loading
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Form Elements */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Form Elements</h2>
          
          <Card>
            <CardHeader>
              <CardTitle>Input Fields</CardTitle>
              <CardDescription>Text inputs and form controls</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" placeholder="email@example.com" />
              </Field>

              <Field>
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" placeholder="Enter password" />
              </Field>

              <Field>
                <Label htmlFor="disabled">Disabled Input</Label>
                <Input id="disabled" disabled placeholder="This is disabled" />
              </Field>

              <Field>
                <Label htmlFor="textarea">Textarea</Label>
                <Textarea id="textarea" placeholder="Type your message here" rows={4} />
              </Field>

              <Field>
                <Label htmlFor="select">Select</Label>
                <Select>
                  <SelectTrigger>
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="option1">Option 1</SelectItem>
                    <SelectItem value="option2">Option 2</SelectItem>
                    <SelectItem value="option3">Option 3</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox id="terms" />
                  <Label htmlFor="terms">Accept terms and conditions</Label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Radio Group</Label>
                <RadioGroup defaultValue="option-one">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="option-one" id="r1" />
                    <Label htmlFor="r1">Option One</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="option-two" id="r2" />
                    <Label htmlFor="r2">Option Two</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="flex items-center space-x-2">
                <Switch 
                  id="airplane-mode" 
                  checked={switchChecked}
                  onCheckedChange={setSwitchChecked}
                />
                <Label htmlFor="airplane-mode">Airplane Mode</Label>
              </div>

              <Field>
                <Label>Slider</Label>
                <Slider
                  value={sliderValue}
                  onValueChange={setSliderValue}
                  max={100}
                  step={1}
                  className="w-full"
                />
                <p className="text-sm text-muted-foreground mt-1">Value: {sliderValue[0]}</p>
              </Field>
            </CardContent>
          </Card>
        </section>

        {/* Feedback Elements */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Feedback</h2>
          
          <Card>
            <CardHeader>
              <CardTitle>Alerts & Badges</CardTitle>
              <CardDescription>User feedback components</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertCircleIcon className="size-4" />
                <AlertTitle>Default Alert</AlertTitle>
                <AlertDescription>
                  This is a default alert message with an icon.
                </AlertDescription>
              </Alert>

              <Alert className="border-destructive/50 text-destructive dark:border-destructive">
                <AlertCircleIcon className="size-4" />
                <AlertTitle>Error Alert</AlertTitle>
                <AlertDescription>
                  Something went wrong! Please try again.
                </AlertDescription>
              </Alert>

              <Alert className="border-green-500/50 text-green-600 dark:border-green-500">
                <CheckCircleIcon className="size-4" />
                <AlertTitle>Success Alert</AlertTitle>
                <AlertDescription>
                  Operation completed successfully!
                </AlertDescription>
              </Alert>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium">Badges</p>
                <div className="flex flex-wrap gap-2">
                  <Badge>Default</Badge>
                  <Badge variant="secondary">Secondary</Badge>
                  <Badge variant="outline">Outline</Badge>
                  <Badge variant="destructive">Destructive</Badge>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium">Progress</p>
                <Progress value={33} className="w-full" />
                <Progress value={66} className="w-full" />
                <Progress value={100} className="w-full" />
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Layout Components */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Layout Components</h2>
          
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Card Component</CardTitle>
                <CardDescription>A container for content</CardDescription>
              </CardHeader>
              <CardContent>
                <p>This is a card component with header and content sections.</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <Avatar>
                    <AvatarImage src="https://github.com/shadcn.png" />
                    <AvatarFallback>SC</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">User Profile</p>
                    <p className="text-sm text-muted-foreground">user@example.com</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Tabs defaultValue="account" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="account">Account</TabsTrigger>
              <TabsTrigger value="password">Password</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            <TabsContent value="account">
              <Card>
                <CardHeader>
                  <CardTitle>Account</CardTitle>
                  <CardDescription>
                    Make changes to your account here.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Field>
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" defaultValue="John Doe" />
                  </Field>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="password">
              <Card>
                <CardHeader>
                  <CardTitle>Password</CardTitle>
                  <CardDescription>
                    Change your password here.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Field>
                    <Label htmlFor="current">Current password</Label>
                    <Input id="current" type="password" />
                  </Field>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="settings">
              <Card>
                <CardHeader>
                  <CardTitle>Settings</CardTitle>
                  <CardDescription>
                    Manage your preferences.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Switch id="notifications" />
                      <Label htmlFor="notifications">Enable notifications</Label>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          <Accordion type="single" collapsible>
            <AccordionItem value="item-1">
              <AccordionTrigger>Is it accessible?</AccordionTrigger>
              <AccordionContent>
                Yes. It adheres to the WAI-ARIA design pattern.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-2">
              <AccordionTrigger>Is it styled?</AccordionTrigger>
              <AccordionContent>
                Yes. It uses the Maia design system with Stone and Amber theme.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="item-3">
              <AccordionTrigger>Is it animated?</AccordionTrigger>
              <AccordionContent>
                Yes. It has smooth transitions and animations.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </section>

        {/* Interactive Components */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Interactive Components</h2>
          
          <div className="flex gap-4">
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">Open Dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Are you sure?</DialogTitle>
                  <DialogDescription>
                    This action cannot be undone. This will permanently delete your
                    account and remove your data from our servers.
                  </DialogDescription>
                </DialogHeader>
                <div className="flex gap-2 mt-4">
                  <Button variant="outline">Cancel</Button>
                  <Button>Continue</Button>
                </div>
              </DialogContent>
            </Dialog>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">Open Menu</Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <User01Icon className="mr-2 size-4" />
                  Profile
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Settings01Icon className="mr-2 size-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive">
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </section>

        {/* Utility Components */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Utility Components</h2>
          
          <Card>
            <CardHeader>
              <CardTitle>Loading & Empty States</CardTitle>
              <CardDescription>Skeleton loaders and empty state components</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <p className="text-sm font-medium">Skeleton Loaders</p>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>

              <Separator />

              <Empty
                icon={<Home01Icon className="size-12" />}
                title="No data found"
                description="There are no items to display at the moment"
              />

              <Separator />

              <div className="space-y-2">
                <p className="text-sm font-medium">Keyboard Shortcuts</p>
                <div className="flex gap-2">
                  <Kbd>⌘</Kbd>
                  <Kbd>K</Kbd>
                  <span className="text-muted-foreground">Open command menu</span>
                </div>
                <div className="flex gap-2">
                  <Kbd>⌘</Kbd>
                  <Kbd>⇧</Kbd>
                  <Kbd>P</Kbd>
                  <span className="text-muted-foreground">Open preferences</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Color Palette */}
        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">Color Palette</h2>
          
          <Card>
            <CardHeader>
              <CardTitle>Design System Colors</CardTitle>
              <CardDescription>All available color variables</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-background border" />
                  <p className="text-sm">background</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-foreground" />
                  <p className="text-sm">foreground</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-primary" />
                  <p className="text-sm">primary</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-secondary" />
                  <p className="text-sm">secondary</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-muted" />
                  <p className="text-sm">muted</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-accent" />
                  <p className="text-sm">accent</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md bg-destructive" />
                  <p className="text-sm">destructive</p>
                </div>
                <div className="space-y-2">
                  <div className="h-16 rounded-md border bg-card" />
                  <p className="text-sm">card</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}