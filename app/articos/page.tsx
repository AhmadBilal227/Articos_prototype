"use client"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { LayoutGrid, MessageSquare, Plus, MessageCircle, Layout, Paperclip, ArrowRight } from "lucide-react"
import { useRouter } from "next/navigation"

const cardData = [
  {
    icon: MessageCircle,
    title: "Conduct an Interview",
    description:
      "Uncover insights through user interviews. Articos facilitates seamless scheduling, recording, and analysis, helping you understand user motivations and pain points.",
  },
  {
    icon: Layout,
    title: "Test a Landing Page",
    description:
      "Discover if your landing page resonates with users. Articos records user interactions and feedback, revealing areas for improvement in design and messaging.",
  },
]

export default function ArticosPage() {
  const router = useRouter()
  
  const handleCardClick = (index: number) => {
    if (index === 0) {
      router.push("/articos/interview")
    } else if (index === 1) {
      // Go directly to chat for landing page test
      router.push("/articos/chat?message=" + encodeURIComponent("Test a Landing Page"))
    }
  }
  return (
    <div className="flex min-h-screen bg-[#262624] dark:bg-background">
      {/* Sidebar */}
      <aside className="flex w-[49px] flex-col items-center gap-2.5 border-r-[0.7px] border-[#40403d] bg-[#252522] px-1.5 py-4 dark:border-border dark:bg-card">
        <nav className="flex w-full flex-col items-center gap-6">
          <Button
            variant="ghost"
            size="icon"
            className="h-[22px] w-[22px] p-0 hover:bg-transparent"
          >
            <LayoutGrid className="h-[22px] w-[22px] text-white dark:text-foreground" />
          </Button>

          <div className="flex w-full flex-col items-center gap-4">
            <Button
              size="icon"
              className="h-[22px] w-[22px] rounded-full bg-primary p-0.5 hover:bg-primary/90"
            >
              <Plus className="h-[18px] w-[18px] text-primary-foreground" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-[18px] w-[18px] p-0 hover:bg-transparent"
            >
              <MessageSquare className="h-[18px] w-[18px] text-white dark:text-foreground" />
            </Button>
          </div>
        </nav>

        <div className="mt-auto">
          <Avatar className="h-9 w-9 rounded-[18px] bg-[#c2bfb6] dark:bg-muted">
            <AvatarFallback className="bg-[#c2bfb6] text-base font-semibold text-[#262624] dark:bg-muted dark:text-muted-foreground">
              SG
            </AvatarFallback>
          </Avatar>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex flex-1 flex-col items-center justify-center px-4">
        <div className="flex w-full max-w-[800px] flex-col items-center gap-16">
          <header className="flex flex-col items-center gap-8">
            <h1 className="text-center text-[32px] font-semibold leading-10 tracking-[0] text-[#9b9991] dark:text-muted-foreground">
              How can Articos help you today?
            </h1>
          </header>

          <div className="flex w-full flex-wrap items-start justify-center gap-[23px]">
            {cardData.map((card, index) => (
              <Card
                key={index}
                onClick={() => handleCardClick(index)}
                className="w-[365px] cursor-pointer rounded-[18px] border-[0.7px] border-[#4e4e49] bg-[#30302e] p-0 transition-colors hover:border-[#6e6e69] dark:border-border dark:bg-card dark:hover:border-muted-foreground"
              >
                <CardContent className="p-5">
                  <div className="flex flex-col items-start gap-2">
                    <div className="flex h-12 w-12 items-center justify-center">
                      <card.icon className="h-12 w-12 text-white dark:text-foreground" strokeWidth={1.5} />
                    </div>
                    <div className="flex w-full flex-col items-start gap-1">
                      <h2 className="text-2xl font-semibold leading-10 tracking-[0] text-[#f7f7ed] dark:text-foreground">
                        {card.title}
                      </h2>
                      <p className="text-sm font-normal leading-[22px] tracking-[0] text-[#9b9991] dark:text-muted-foreground">
                        {card.description}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Disabled Chat Input Area */}
        <footer className="fixed bottom-0 left-[49px] right-0 w-full">
          <div className="flex flex-col items-center gap-1 pb-4">
            <Card className="w-full max-w-[753px] rounded-[18px] border-[0.7px] border-[#40403d] bg-[#30302e] p-0 opacity-50 dark:border-border dark:bg-card">
              <CardContent className="!p-0 flex h-[101px] flex-col items-center justify-center gap-2.5">
                <div className="relative flex w-full flex-col items-start gap-[19px] px-[15px] py-3.5">
                  <input
                    type="text"
                    placeholder="Select a research method to start chatting..."
                    disabled
                    className="mt-[-1.00px] w-full cursor-not-allowed bg-transparent text-base font-normal leading-5 tracking-[0.16px] text-[#9b9991] placeholder:text-[#9b9991] focus:outline-none dark:text-muted-foreground dark:placeholder:text-muted-foreground"
                  />

                  <div className="relative flex w-full items-center justify-between">
                    <Button
                      variant="outline"
                      size="icon"
                      disabled
                      className="h-8 w-8 cursor-not-allowed rounded-[9px] border-[0.5px] border-[#4a4a46] bg-transparent hover:bg-transparent dark:border-border"
                    >
                      <Paperclip className="h-[18px] w-[18px] text-white dark:text-foreground" />
                    </Button>

                    <Button
                      size="icon"
                      disabled
                      className="h-8 w-8 cursor-not-allowed rounded-[7px] bg-primary p-1.5 hover:bg-primary/90"
                    >
                      <ArrowRight className="h-5 w-5 text-primary-foreground" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <p className="relative flex items-center justify-center text-center text-[13px] font-normal leading-5 tracking-[0.13px] text-[#9b9991] dark:text-muted-foreground">
              Articos AI can make mistakes. Please double check results.
            </p>
          </div>
        </footer>
      </main>
    </div>
  )
}