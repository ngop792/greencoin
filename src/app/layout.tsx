import { Inter } from 'next/font/google'
import "./globals.css"
import AppShell from "@/components/AppShell"
import 'leaflet/dist/leaflet.css'

const inter = Inter({ subsets: ['latin'] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
