async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    cache: 'no-store',
    ...options,
  })

  const body = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error((body as any)?.error || response.statusText || 'Request failed') as Error & { status?: number }
    error.status = response.status
    throw error
  }

  return body as T
}

export async function getUserByEmail(email: string) {
  try {
    const data = await fetchJson<{ user: any }>(`/api/users?email=${encodeURIComponent(email)}`)
    return data.user
  } catch (error: any) {
    if (error?.status === 404) {
      return null
    }
    throw error
  }
}

export async function getRecentReports(limit: number = 10) {
  const data = await fetchJson<{ reports: any[] }>(`/api/db?action=getRecentReports&limit=${limit}`)
  return data.reports
}

export async function getAllRewards() {
  const data = await fetchJson<{ rewards: any[] }>(`/api/db?action=getAllRewards`)
  return data.rewards
}

export async function getWasteCollectionTasks(limit: number = 20, userId?: number) {
  let url = `/api/db?action=getWasteCollectionTasks&limit=${limit}`
  if (userId !== undefined) {
    url += `&userId=${userId}`
  }
  const data = await fetchJson<{ tasks: any[] }>(url)
  return data.tasks
}

export async function getUnreadNotifications(userId: number) {
  const data = await fetchJson<{ notifications: any[] }>(`/api/db?action=getUnreadNotifications&userId=${userId}`)
  return data.notifications
}

export async function markNotificationAsRead(notificationId: number) {
  return await fetchJson<{ success: boolean }>(`/api/db?action=markNotificationAsRead`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'markNotificationAsRead', notificationId }),
  })
}

export async function getUserBalance(userId: number) {
  const data = await fetchJson<{ balance: number }>(`/api/db?action=getUserBalance&userId=${userId}`)
  return data.balance
}

export async function getRewardBalanceByEmail(email: string) {
  const user = await getUserByEmail(email)
  if (!user?.id) {
    return 0
  }
  return await getUserBalance(user.id)
}

export async function getTokenBalance(email: string) {
  const data = await fetchJson<{ balance: string }>(`/api/transfer?email=${encodeURIComponent(email)}`)
  return data.balance
}

export async function getRewardTransactionHistory(email: string) {
  const user = await getUserByEmail(email)
  if (!user?.id) {
    return []
  }
  return await getRewardTransactions(user.id)
}

export async function transferXu(senderEmail: string, recipientEmail: string, amount: string) {
  const data = await fetchJson<{ result: any }>(`/api/db?action=transferReward`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'transferReward', senderEmail, recipientEmail, amount }),
  })
  return data.result
}

export async function getTokenTransferHistory(email: string) {
  const data = await fetchJson<{ transfers: any[] }>(`/api/transfer?email=${encodeURIComponent(email)}&history=true`)
  return data.transfers
}

export async function transferTokens(senderEmail: string, recipientEmail: string, amount: string) {
  const data = await fetchJson<{ txHash: string; warning?: string }>(`/api/transfer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ senderEmail, recipientEmail, amount }),
  })
  return data
}

export async function getOrCreateReward(userId: number) {
  const data = await fetchJson<{ reward: any }>(`/api/db?action=getOrCreateReward&userId=${userId}`)
  return data.reward
}

export async function getRewardTransactions(userId: number) {
  const data = await fetchJson<{ transactions: any[] }>(`/api/db?action=getRewardTransactions&userId=${userId}`)
  return data.transactions
}

export async function getAvailableRewards(userId: number) {
  const data = await fetchJson<{ rewards: any[] }>(`/api/db?action=getAvailableRewards&userId=${userId}`)
  return data.rewards
}

export async function syncRewardFromTransactions(userId: number) {
  const data = await fetchJson<{ reward: any }>(`/api/db?action=syncRewardFromTransactions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'syncRewardFromTransactions', userId }),
  })
  return data.reward
}

export async function redeemReward(userId: number, rewardId: number) {
  const data = await fetchJson<{ result: any }>(`/api/db?action=redeemReward`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, rewardId }),
  })
  return data.result
}

export async function createTransaction(userId: number, type: string, amount: number, description: string) {
  const data = await fetchJson<{ transaction: any }>(`/api/db?action=createTransaction`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, type, amount, description }),
  })
  return data.transaction
}

export async function updateTaskStatus(reportId: number, newStatus: string, collectorId?: number) {
  const data = await fetchJson<{ task: any }>(`/api/db?action=updateTaskStatus`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportId, newStatus, collectorId }),
  })
  return data.task
}

export async function saveReward(userId: number, amount: number) {
  const data = await fetchJson<{ reward: any }>(`/api/db?action=saveReward`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, amount }),
  })
  return data.reward
}

export async function saveCollectedWaste(reportId: number, collectorId: number, verificationResult: any) {
  const data = await fetchJson<{ collectedWaste: any }>(`/api/db?action=saveCollectedWaste`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportId, collectorId, verificationResult }),
  })
  return data.collectedWaste
}
