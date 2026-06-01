import { NextResponse } from 'next/server'
import {
  getRecentReports,
  getAllRewards,
  getWasteCollectionTasks,
  getUnreadNotifications,
  markNotificationAsRead,
  getUserBalance,
  getOrCreateReward,
  getRewardTransactions,
  getAvailableRewards,
  syncRewardFromTransactions,
  redeemReward,
  createTransaction,
  updateTaskStatus,
  saveReward,
  saveCollectedWaste,
  transferReward,
} from '@/utils/db/actions'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const action = url.searchParams.get('action')

  if (!action) {
    return NextResponse.json({ error: 'Missing action parameter' }, { status: 400 })
  }

  try {
    switch (action) {
      case 'getRecentReports': {
        const limit = Number(url.searchParams.get('limit') || 10)
        const reports = await getRecentReports(limit)
        return NextResponse.json({ reports })
      }
      case 'getAllRewards': {
        const rewards = await getAllRewards()
        return NextResponse.json({ rewards })
      }
      case 'getWasteCollectionTasks': {
        const limit = Number(url.searchParams.get('limit') || 20)
        const userId = url.searchParams.get('userId')
        const tasks = await getWasteCollectionTasks(limit, userId ? Number(userId) : undefined)
        return NextResponse.json({ tasks })
      }
      case 'getUnreadNotifications': {
        const userId = Number(url.searchParams.get('userId'))
        if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
        const notifications = await getUnreadNotifications(userId)
        return NextResponse.json({ notifications })
      }
      case 'getUserBalance': {
        const userId = Number(url.searchParams.get('userId'))
        if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
        const balance = await getUserBalance(userId)
        return NextResponse.json({ balance })
      }
      case 'getOrCreateReward': {
        const userId = Number(url.searchParams.get('userId'))
        if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
        const reward = await getOrCreateReward(userId)
        return NextResponse.json({ reward })
      }
      case 'getRewardTransactions': {
        const userId = Number(url.searchParams.get('userId'))
        if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
        const transactions = await getRewardTransactions(userId)
        return NextResponse.json({ transactions })
      }
      case 'getAvailableRewards': {
        const userId = Number(url.searchParams.get('userId'))
        if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
        const rewards = await getAvailableRewards(userId)
        return NextResponse.json({ rewards })
      }
      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (error) {
    console.error('GET /api/db error:', error)
    return NextResponse.json({ error: 'Unable to complete request' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const action = body.action

    if (!action) {
      return NextResponse.json({ error: 'Missing action in body' }, { status: 400 })
    }

    switch (action) {
      case 'redeemReward': {
        const { userId, rewardId } = body
        if (!userId || rewardId === undefined) {
          return NextResponse.json({ error: 'Missing userId or rewardId' }, { status: 400 })
        }
        const result = await redeemReward(Number(userId), Number(rewardId))
        return NextResponse.json({ result })
      }
      case 'createTransaction': {
        const { userId, type, amount, description } = body
        if (!userId || !type || amount === undefined || !description) {
          return NextResponse.json({ error: 'Missing transaction fields' }, { status: 400 })
        }
        const transaction = await createTransaction(Number(userId), type, Number(amount), description)
        return NextResponse.json({ transaction })
      }
      case 'saveReward': {
        const { userId, amount } = body
        if (!userId || amount === undefined) {
          return NextResponse.json({ error: 'Missing userId or amount' }, { status: 400 })
        }
        const reward = await saveReward(Number(userId), Number(amount))
        return NextResponse.json({ reward })
      }
      case 'transferReward': {
        const { senderEmail, recipientEmail, amount } = body
        if (!senderEmail || !recipientEmail || amount === undefined) {
          return NextResponse.json({ error: 'Missing senderEmail, recipientEmail or amount' }, { status: 400 })
        }
        const result = await transferReward(String(senderEmail), String(recipientEmail), String(amount))
        return NextResponse.json({ result })
      }
      case 'saveCollectedWaste': {
        const { reportId, collectorId, verificationResult } = body
        if (!reportId || !collectorId || verificationResult === undefined) {
          return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
        }
        const collectedWaste = await saveCollectedWaste(Number(reportId), Number(collectorId), verificationResult)
        return NextResponse.json({ collectedWaste })
      }
      case 'syncRewardFromTransactions': {
        const { userId } = body
        if (!userId) {
          return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
        }
        const reward = await syncRewardFromTransactions(Number(userId))
        return NextResponse.json({ reward })
      }
      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (error) {
    console.error('POST /api/db error:', error)
    return NextResponse.json({ error: 'Unable to complete request' }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const action = body.action

    if (!action) {
      return NextResponse.json({ error: 'Missing action in body' }, { status: 400 })
    }

    switch (action) {
      case 'markNotificationAsRead': {
        const { notificationId } = body
        if (!notificationId) {
          return NextResponse.json({ error: 'Missing notificationId' }, { status: 400 })
        }
        await markNotificationAsRead(Number(notificationId))
        return NextResponse.json({ success: true })
      }
      case 'updateTaskStatus': {
        const { reportId, newStatus, collectorId } = body
        if (!reportId || !newStatus) {
          return NextResponse.json({ error: 'Missing reportId or newStatus' }, { status: 400 })
        }
        const task = await updateTaskStatus(Number(reportId), String(newStatus), collectorId ? Number(collectorId) : undefined)
        return NextResponse.json({ task })
      }
      default:
        return NextResponse.json({ error: `Unknown action: ${action}` }, { status: 400 })
    }
  } catch (error) {
    console.error('PATCH /api/db error:', error)
    return NextResponse.json({ error: 'Unable to complete request' }, { status: 500 })
  }
}
