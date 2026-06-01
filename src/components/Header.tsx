// @ts-nocheck
"use client"
import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { usePathname, useRouter } from 'next/navigation'
import { Button } from "@/components/ui/button"
import { Menu, Leaf, Search, Bell, User, ChevronDown, LogIn } from "lucide-react"
import { getUserByEmail, getUnreadNotifications, markNotificationAsRead, getUserBalance } from '@/utils/apiClient'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { useMediaQuery } from "@/hooks/useMediaQuery"

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const [loggedIn, setLoggedIn] = useState(false)
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const pathname = usePathname()
  const router = useRouter()
  const isMobile = useMediaQuery("(max-width: 768px)")

  const [notifications, setNotifications] = useState<Array<any>>([])
  const [userInfo, setUserInfo] = useState<any | null>(null)
  const [balance, setBalance] = useState<number>(0)
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)

  useEffect(() => {
    const email = localStorage.getItem('userEmail')
    if (email) {
      setUserEmail(email)
      setLoggedIn(true)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const fetchNotificationsAndBalance = async () => {
      if (!userEmail) return
      const user = await getUserByEmail(userEmail)
      if (!user) return
      setUserInfo(user)
      const userNotifications = await getUnreadNotifications(user.id)
      setNotifications((userNotifications || []).map((notification: any) => ({ ...notification, isRead: false })))
      const userBalance = await getUserBalance(user.id)
      setBalance(typeof userBalance === 'number' ? userBalance : 0)
    }

    if (loggedIn) fetchNotificationsAndBalance()
  }, [loggedIn, userEmail])

  const handleNotificationClick = async (notificationId: number | string) => {
    const previousNotifications = notifications
    const normalizedId = String(notificationId)

    setNotifications((prev) => prev.filter((notification: any) => String(notification.id) !== normalizedId))

    try {
      await markNotificationAsRead(Number(notificationId))
    } catch (err) {
      console.error('Error marking notification as read', err)
      setNotifications(previousNotifications)
    }
  }

  const markAllNotificationsRead = async () => {
    if (notifications.length === 0) {
      return
    }

    const previousNotifications = notifications
    setNotifications([])

    try {
      await Promise.all(
        previousNotifications.map((notification: any) =>
          markNotificationAsRead(notification.id)
        )
      )
    } catch (err) {
      console.error('Error marking all notifications as read', err)
      setNotifications(previousNotifications)
    }
  }

  const handleNotificationOpenChange = (open: boolean) => {
    setIsNotificationsOpen(open)
  }

  const getUserInfo = async () => {
    if (!userEmail) {
      router.push('/login')
      return
    }
    try {
      const user = await getUserByEmail(userEmail)
      setUserInfo(user)
    } catch (err) {
      console.error('Error fetching user info', err)
    }
  }

  const login = () => {
    router.push('/login')
  }

  const logout = () => {
    localStorage.removeItem('userEmail')
    setUserEmail(null)
    setLoggedIn(false)
    router.push('/login')
  }

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center">
          <Button variant="ghost" size="icon" className="mr-2 md:mr-4" onClick={onMenuClick}>
            <Menu className="h-6 w-6" />
          </Button>
          <Link href="/" className="flex items-center">
            <Leaf className="h-6 w-6 md:h-8 md:w-8 text-green-500 mr-1 md:mr-2" />
            <div className="flex flex-col">
              <span className="font-bold text-base md:text-lg text-gray-800">GreenCoin</span>
              <span className="text-[8px] md:text-[10px] text-gray-500 -mt-1">Sustainable Energy Token</span>
            </div>
          </Link>
        </div>
        {!isMobile && (
          <div className="flex-1 max-w-xl mx-4">
            <div className="relative">
              <input
                type="text"
                placeholder="Tìm kiếm..."
                className="w-full px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-green-500"
              />
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            </div>
          </div>
        )}
        <div className="flex items-center">
          {isMobile && (
            <Button variant="ghost" size="icon" className="mr-2">
              <Search className="h-5 w-5" />
            </Button>
          )}
          <DropdownMenu onOpenChange={handleNotificationOpenChange}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="mr-2 relative">
                <Bell className="h-5 w-5" />
                {notifications.length > 0 && (
                  <Badge className="absolute -top-1 -right-1 px-1 min-w-[1.2rem] h-5">
                    {notifications.length}
                  </Badge>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-2">
              <div className="flex items-center justify-between px-3 pb-2 border-b border-gray-200 mb-2">
                <span className="text-sm font-semibold text-gray-900">Thông báo</span>
                {notifications.length > 0 ? (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-green-600 hover:text-green-700"
                  >
                    Đánh dấu tất cả
                  </button>
                ) : null}
              </div>
              {notifications.length > 0 ? (
                notifications.map((notification: any) => (
                  <div
                    key={notification.id}
                    className="rounded-xl p-3 mb-2 border border-gray-200 bg-white shadow-sm transition-colors hover:bg-green-50"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-medium text-gray-900">{notification.type}</div>
                        <div className="text-sm text-gray-600">{notification.message}</div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          handleNotificationClick(notification.id)
                        }}
                        className="rounded-full bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700 transition"
                      >
                        Đánh dấu đã đọc
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl p-4 text-sm text-gray-600">Không có thông báo mới</div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="mr-2 md:mr-4 flex items-center bg-gray-100 rounded-full px-2 md:px-3 py-1">
            <Leaf className="h-4 w-4 md:h-5 md:w-5 mr-1 text-green-500" />
            <span className="font-semibold text-sm md:text-base text-gray-800">
              {balance.toFixed(2)}
            </span>
          </div>
          {!loggedIn ? (
            <Button onClick={login} className="bg-green-600 hover:bg-green-700 text-white text-sm md:text-base">
              Đăng nhập 
              <LogIn className="ml-1 md:ml-2 h-4 w-4 md:h-5 md:w-5" />
            </Button>
          ) : (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="flex items-center gap-2">
                  {userInfo?.avatarUrl ? (
                    <img
                      src={userInfo.avatarUrl}
                      alt="Avatar"
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                  <ChevronDown className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={getUserInfo}>
                  {userInfo ? userInfo.name : "Lấy thông tin người dùng"}
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Link href="/settings">Profile</Link>
                </DropdownMenuItem>
                <DropdownMenuItem>Settings</DropdownMenuItem>
                <DropdownMenuItem onClick={logout}>Đăng xuất</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </header>
  )
}