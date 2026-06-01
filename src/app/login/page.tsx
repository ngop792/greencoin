'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { LogIn } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview)
      }
    }
  }, [avatarPreview])

  const handleAvatarFileChange = (file: File | null) => {
    setError('')
    if (!file) {
      setAvatarFile(null)
      setAvatarPreview('')
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn file ảnh hợp lệ')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Kích thước ảnh tối đa 2MB')
      return
    }

    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    try {
      let avatarUrl = ''

      if (mode === 'register' && avatarFile) {
        const uploadData = new FormData()
        uploadData.append('avatar', avatarFile)

        const uploadRes = await fetch('/api/avatar', {
          method: 'POST',
          body: uploadData,
        })

        const uploadJson = await uploadRes.json()
        if (!uploadRes.ok) {
          throw new Error(uploadJson.error || 'Tải avatar thất bại')
        }

        avatarUrl = uploadJson.url
      }

      const cleanedEmail = email.trim()

      if (mode === 'register') {
        const res = await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: cleanedEmail, name: name || 'Anonymous', avatarUrl }),
        })

        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.error || 'Đăng ký thất bại')
        }

        setMessage('Đăng ký thành công. Hãy đăng nhập lại.')
        setMode('login')
        setName('')
        setAvatarFile(null)
        setAvatarPreview('')
        return
      }

      const res = await fetch(`/api/users?email=${encodeURIComponent(cleanedEmail)}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Email chưa đăng ký')
      }

      localStorage.setItem('userEmail', cleanedEmail)
      router.push('/')
    } catch (err: any) {
      setError(err.message || 'Có lỗi xảy ra')
      console.error('Authentication error:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 text-center">
        <div className="mb-4">
          <LogIn className="mx-auto h-12 w-12 text-green-600" />
        </div>
        <div className="flex justify-center gap-2 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setMessage('')
              setError('')
              setAvatarFile(null)
              setAvatarPreview('')
            }}
            className={`px-4 py-2 rounded-full ${mode === 'login' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700'}`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setMessage('')
              setError('')
            }}
            className={`px-4 py-2 rounded-full ${mode === 'register' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-700'}`}
          >
            Đăng ký
          </button>
        </div>

        <h1 className="text-2xl font-semibold text-gray-900 mb-2">
          {mode === 'login' ? 'Đăng nhập' : 'Đăng ký tài khoản'}
        </h1>
        <p className="text-gray-600 mb-6">
          {mode === 'login'
            ? 'Nhập email đã đăng ký để đăng nhập.'
            : 'Tạo tài khoản mới và tải lên avatar để hiển thị đẹp hơn.'}
        </p>

        {message && <p className="text-green-600 text-sm mb-4">{message}</p>}
        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <label className="block">
            <span className="text-sm text-gray-700">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 block w-full px-3 py-2 border rounded-md"
            />
          </label>

          {mode === 'register' && (
            <>
              <label className="block">
                <span className="text-sm text-gray-700">Tên hiển thị</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border rounded-md"
                  placeholder="Nhập tên hiển thị"
                />
              </label>

              <label className="block">
                <span className="text-sm text-gray-700">Upload ảnh avatar</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleAvatarFileChange(e.target.files?.[0] || null)}
                  className="mt-1 block w-full text-sm text-gray-600"
                />
                <p className="mt-2 text-xs text-gray-500">Avatar sẽ được lưu trên server và hiển thị khi đăng nhập.</p>
              </label>

              {avatarPreview && (
                <div className="mt-4 flex items-center gap-3">
                  <img
                    src={avatarPreview}
                    alt="Ảnh đại diện"
                    className="h-16 w-16 rounded-full object-cover border border-gray-200"
                  />
                  <div className="text-sm text-gray-700">
                    <p className="font-medium">Ảnh avatar đã chọn</p>
                    <button
                      type="button"
                      onClick={() => handleAvatarFileChange(null)}
                      className="mt-1 text-green-600 underline"
                    >
                      Xóa ảnh
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          <div>
            <Button type="submit" className="w-full bg-green-600 text-white" disabled={loading}>
              {loading ? 'Đang xử lý...' : mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
