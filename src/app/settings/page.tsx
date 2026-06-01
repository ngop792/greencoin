'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Save, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getUserBalance } from '@/utils/apiClient'

type UserSettings = {
  name: string
  email: string
  avatarUrl: string
  walletAddress?: string
  xuBalance?: string
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<UserSettings>({
    name: '',
    email: '',
    avatarUrl: '',
    walletAddress: undefined,
    xuBalance: undefined,
  })
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [loadingUser, setLoadingUser] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const email = localStorage.getItem('userEmail')
    if (!email) {
      router.push('/login')
      return
    }

    const fetchUser = async () => {
      try {
        const res = await fetch(`/api/users?email=${encodeURIComponent(email)}`)
        if (!res.ok) {
          if (res.status === 404) {
            localStorage.removeItem('userEmail')
            router.push('/login')
            return
          }

          const payload = await res.json().catch(() => ({}))
          throw new Error(payload.error || 'Không thể tải thông tin người dùng')
        }

        const data = await res.json()
        setSettings({
          name: data.user.name || '',
          email: data.user.email || '',
          avatarUrl: data.user.avatarUrl || '',
          walletAddress: data.user.walletAddress || undefined,
        })

        const balance = await getUserBalance(data.user.id)
        setSettings(prev => ({ ...prev, xuBalance: String(balance ?? 0) }))
      } catch (err: any) {
        console.error('Fetch user failed:', err)
        setError(err?.message || 'Lỗi khi tải dữ liệu người dùng')
      } finally {
        setLoadingUser(false)
      }
    }

    fetchUser()
  }, [router])

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }

    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)

    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [file])

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setSettings(prev => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleAvatarChange = (inputFile: File | null) => {
    setError('')
    if (!inputFile) {
      setFile(null)
      return
    }

    if (!inputFile.type.startsWith('image/')) {
      setError('Vui lòng chọn file ảnh hợp lệ')
      return
    }

    if (inputFile.size > 2 * 1024 * 1024) {
      setError('Kích thước ảnh tối đa 2MB')
      return
    }

    setFile(inputFile)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    try {
      let avatarUrl = settings.avatarUrl

      if (file) {
        const formData = new FormData()
        formData.append('avatar', file)

        const uploadRes = await fetch('/api/avatar', {
          method: 'POST',
          body: formData,
        })

        const uploadJson = await uploadRes.json()
        if (!uploadRes.ok) {
          throw new Error(uploadJson.error || 'Tải ảnh avatar thất bại')
        }

        avatarUrl = uploadJson.url
      }

      const patchRes = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: settings.email,
          name: settings.name || 'Anonymous',
          avatarUrl,
        }),
      })

      const patchJson = await patchRes.json()
      if (!patchRes.ok) {
        throw new Error(patchJson.error || 'Cập nhật hồ sơ thất bại')
      }

      setSettings(prev => ({ ...prev, avatarUrl }))
      setFile(null)
      setMessage('Thông tin hồ sơ đã được cập nhật thành công')
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra')
      console.error('Update profile error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (loadingUser) {
    return (
      <div className="p-8 max-w-3xl mx-auto text-center">
        <p className="text-gray-600">Đang tải thông tin tài khoản...</p>
      </div>
    )
  }

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row items-center gap-6">
        <div className="relative">
          <div className="h-28 w-28 rounded-full overflow-hidden border border-gray-200 bg-gray-100">
            <img
              src={preview || settings.avatarUrl || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22128%22 height=%22128%22 viewBox=%220 0 128 128%22%3E%3Crect width=%22128%22 height=%22128%22 fill=%22%23e5e7eb%22/%3E%3Ccircle cx=%2264%22 cy=%2248%22 r=%2228%22 fill=%22%239ca3af%22/%3E%3Cpath d=%22M32 104c0-22.091 17.909-40 40-40s40 17.909 40 40%22 fill=%22%239ca3af%22/%3E%3C/svg%3E'}
              alt="Avatar"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
        <div>
          <h1 className="text-3xl font-semibold text-gray-800">Cài đặt tài khoản</h1>
          <p className="text-gray-600 mt-2">Thay đổi ảnh đại diện và tên hiển thị của bạn ở đây.</p>
        </div>
      </div>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Địa chỉ ví Blockchain</p>
          <p className="mt-2 font-mono break-all text-gray-900">{settings.walletAddress || 'Đang tải địa chỉ ví...'}</p>
        </div>
        <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Số dư xu</p>
          <p className="mt-2 text-2xl font-semibold text-green-600">{settings.xuBalance ?? '...'}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 bg-white rounded-3xl p-8 shadow-lg">
        {message && <div className="rounded-xl bg-green-50 border border-green-200 p-4 text-green-700">{message}</div>}
        {error && <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-red-700">{error}</div>}

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Tên hiển thị</label>
            <input
              type="text"
              id="name"
              name="name"
              value={settings.name}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-green-500 focus:border-green-500"
              placeholder="Nhập tên hiển thị"
            />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={settings.email}
              readOnly
              className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-gray-50 cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label htmlFor="avatar" className="block text-sm font-medium text-gray-700 mb-1">Đổi ảnh đại diện</label>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="h-20 w-20 rounded-full overflow-hidden border border-gray-200 bg-gray-100">
              <img
                src={preview || settings.avatarUrl || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22128%22 height=%22128%22 viewBox=%220 0 128 128%22%3E%3Crect width=%22128%22 height=%22128%22 fill=%22%23e5e7eb%22/%3E%3Ccircle cx=%2264%22 cy=%2248%22 r=%2228%22 fill=%22%239ca3af%22/%3E%3Cpath d=%22M32 104c0-22.091 17.909-40 40-40s40 17.909 40 40%22 fill=%22%239ca3af%22/%3E%3C/svg%3E'}
                alt="Preview avatar"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex-1">
              <label className="inline-flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                <Upload className="h-4 w-4 text-green-600" />
                Chọn ảnh mới
              </label>
              <input
                type="file"
                id="avatar"
                accept="image/*"
                onChange={(e) => handleAvatarChange(e.target.files?.[0] || null)}
                className="mt-2 w-full text-sm text-gray-600"
              />
              <p className="mt-2 text-sm text-gray-500">Ảnh tối đa 2MB. Hỗ trợ jpg/png.</p>
            </div>
          </div>
        </div>

        <Button type="submit" className="w-full bg-green-500 hover:bg-green-600 text-white" disabled={loading}>
          <Save className="w-4 h-4 mr-2" />
          {loading ? 'Đang lưu...' : 'Lưu thay đổi'}
        </Button>
      </form>
    </div>
  )
}