'use client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { getAllRewards, getUserByEmail, getUserBalance, syncRewardFromTransactions } from '@/utils/apiClient'
import { Loader, Award, User, Trophy, Crown } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { useRouter } from 'next/navigation'

type Reward = {
  id: number
  userId: number
  points: number
  level: number
  createdAt: Date
  userName: string | null
  avatarUrl?: string | null
  rank?: number
}

export default function LeaderboardPage() {
  const router = useRouter()
  const [rewards, setRewards] = useState<Reward[]>([])
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<{ id: number; email: string; name: string } | null>(null)
  const [currentUserRank, setCurrentUserRank] = useState<number | null>(null)
  const [currentUserPoints, setCurrentUserPoints] = useState<number | null>(null)

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true)

      const userEmail = localStorage.getItem('userEmail')
      if (!userEmail) {
        toast.error('Bạn cần đăng nhập để xem bảng xếp hạng.')
        router.push('/login')
        return
      }

      try {
        const fetchedUser = await getUserByEmail(userEmail)
        if (!fetchedUser) {
          toast.error('Không tìm thấy người dùng. Vui lòng đăng nhập lại.')
          router.push('/login')
          return
        }

        setUser(fetchedUser)

        let fetchedRewards = await getAllRewards()
        let rankedRewards = [...fetchedRewards]
          .sort((a, b) => b.points - a.points)
          .map((reward, index) => ({ ...reward, rank: index + 1 }))

        let currentUserRow = rankedRewards.find((reward) => reward.userId === fetchedUser.id)
        const balance = await getUserBalance(fetchedUser.id)
        setCurrentUserPoints(balance)

        if (!currentUserRow) {
          await syncRewardFromTransactions(fetchedUser.id)
          fetchedRewards = await getAllRewards()
          rankedRewards = [...fetchedRewards]
            .sort((a, b) => b.points - a.points)
            .map((reward, index) => ({ ...reward, rank: index + 1 }))
          currentUserRow = rankedRewards.find((reward) => reward.userId === fetchedUser.id)
        }

        setRewards(rankedRewards)
        if (currentUserRow) {
          setCurrentUserRank(currentUserRow.rank || null)
          setCurrentUserPoints(currentUserRow.points)
        } else {
          setCurrentUserRank(null)
        }
      } catch (error) {
        console.error('Lỗi khi truy xuất phần thưởng và người dùng:', error)
        toast.error('Không thể tải bảng xếp hạng. Vui lòng thử lại.')
      } finally {
        setLoading(false)
      }
    }

    fetchLeaderboard()
  }, [router])

  return (
    <div className="px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-semibold mb-6 text-gray-800">Bảng xếp hạng</h1>

        {user && (
          <div className="mb-6 rounded-3xl border border-green-200 bg-green-50 p-6">
            <p className="text-sm text-green-700">
              Xin chào, <span className="font-semibold text-gray-900">{user.name}</span>.
            </p>
            <p className="mt-2 text-base text-gray-800">
              Điểm hiện tại: <span className="font-semibold">{currentUserPoints ?? 0}</span>
              <span className="mx-2">·</span>
              {currentUserRank ? (
                <span>
                  Hạng của bạn: <span className="font-semibold">#{currentUserRank}</span>
                </span>
              ) : (
                <span>Bạn chưa có trong bảng xếp hạng, hãy báo cáo để nhận điểm.</span>
              )}
            </p>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <Loader className="animate-spin h-8 w-8 text-gray-600" />
          </div>
        ) : (
          <>
            <div className="bg-white shadow-xl rounded-2xl overflow-hidden mb-6">
              <div className="p-6">
                <p className="text-sm text-gray-600">
                  Bảng xếp hạng được cập nhật tự động dựa trên điểm bạn nhận được từ báo cáo và hoạt động. Hệ thống sẽ lấy tài khoản đang đăng nhập để hiển thị chính xác thứ hạng của bạn.
                </p>
                <div className="mt-4">
                  <Link href="/wallet" className="inline-flex items-center justify-center rounded-full bg-green-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-green-700">
                    Xem dashboard ví của tôi
                  </Link>
                </div>
              </div>
            </div>

            <div className="bg-white shadow-xl rounded-2xl overflow-hidden">
              <div className="bg-gradient-to-r from-green-500 to-green-600 p-6">
                <div className="flex justify-between items-center text-white">
                  <Trophy className="h-10 w-10" />
                  <span className="text-2xl font-bold">Top những người hoạt động nổi bật</span>
                  <Award className="h-10 w-10" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Hạng</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Người dùng</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Điểm</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Cấp độ</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {rewards.map((reward, index) => (
                      <tr
                        key={reward.id}
                        className={`transition-colors duration-150 ease-in-out ${user?.id === reward.userId ? 'bg-indigo-50' : 'hover:bg-gray-50'}`}
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            {index < 3 ? (
                              <Crown className={`h-6 w-6 ${index === 0 ? 'text-yellow-400' : index === 1 ? 'text-gray-400' : 'text-yellow-600'}`} />
                            ) : (
                              <span className="text-sm font-medium text-gray-900">{index + 1}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="flex-shrink-0 h-10 w-10 rounded-full overflow-hidden bg-gray-200">
                              {reward.avatarUrl ? (
                                <img
                                  src={reward.avatarUrl}
                                  alt={reward.userName ?? 'Người dùng'}
                                  className="h-10 w-10 object-cover"
                                />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center text-gray-500">
                                  <User className="h-6 w-6" />
                                </div>
                              )}
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{reward.userName ?? 'Người dùng'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Award className="h-5 w-5 text-indigo-500 mr-2" />
                            <div className="text-sm font-semibold text-gray-900">{reward.points.toLocaleString()}</div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-3 py-1 inline-flex text-sm leading-5 font-semibold rounded-full bg-indigo-100 text-indigo-800">
                            Level {reward.level}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
