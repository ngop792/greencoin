import { db } from './dbConfig';
import { Users, Reports, Rewards, CollectedWastes, Notifications, Transactions, TokenTransfers } from './schema';
import { eq, sql, and, desc, ne, or } from 'drizzle-orm';
import { ethers } from 'ethers';
import { SIMPLE_TOKEN_ADDRESS, SIMPLE_TOKEN_ABI } from '@/lib/contractConfig';

if (typeof globalThis.fetch === 'function') {
  const originalFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = (input: RequestInfo, init?: RequestInit) => {
    const safeInit = init ? { ...init } : {}
    safeInit.referrer = ''
    safeInit.referrerPolicy = 'no-referrer'
    return originalFetch(input, safeInit)
  }
}

const BLOCKCHAIN_RPC_URL = process.env.BLOCKCHAIN_RPC_URL || 'http://127.0.0.1:8545';

function normalizeEmail(email: string) {
  return email?.trim().toLowerCase() || ''
}
const ADMIN_PRIVATE_KEY = process.env.BLOCKCHAIN_ADMIN_PRIVATE_KEY || '';
const AUTO_FUND_ADMIN = process.env.AUTO_FUND_ADMIN === 'true';
const AUTO_FUND_AMOUNT = process.env.AUTO_FUND_AMOUNT ? ethers.BigNumber.from(process.env.AUTO_FUND_AMOUNT) : ethers.BigNumber.from(100);

function getBlockchainProvider() {
  return new ethers.providers.StaticJsonRpcProvider(BLOCKCHAIN_RPC_URL, {
    name: 'hardhat',
    chainId: 31337,
  });
}

async function initBlockchainProvider() {
  return getBlockchainProvider();
}

function getTokenContract(signerOrProvider: ethers.Signer | ethers.providers.Provider) {
  return new ethers.Contract(SIMPLE_TOKEN_ADDRESS, SIMPLE_TOKEN_ABI, signerOrProvider);
}

async function getAdminTokenContract() {
  if (!ADMIN_PRIVATE_KEY) return null;
  const provider = await initBlockchainProvider();
  const wallet = new ethers.Wallet(ADMIN_PRIVATE_KEY, provider);
  return getTokenContract(wallet);
}

function sanitizeUser(user: any) {
  if (!user) return null;
  const { walletPrivateKey, ...safeUser } = user;
  return safeUser;
}

export async function createUser(email: string, name: string, avatarUrl?: string) {
  try {
    const normalizedEmail = normalizeEmail(email)
    const wallet = ethers.Wallet.createRandom();

    const [user] = await db
      .insert(Users)
      .values({
        email: normalizedEmail,
        name,
        avatarUrl,
        walletAddress: wallet.address,
        walletPrivateKey: wallet.privateKey,
      })
      .returning()
      .execute();

    const adminTokenContract = await getAdminTokenContract();
    if (adminTokenContract) {
      try {
        await adminTokenContract.transfer(wallet.address, ethers.BigNumber.from(100));
      } catch (error) {
        console.error("Error funding new wallet:", error);
      }
    }

    return sanitizeUser(user);
  } catch (error) {
    console.error("Error creating user:", error);
    return null;
  }
}

export async function getUserByEmail(email: string) {
  try {
    const normalizedEmail = normalizeEmail(email)
    const [user] = await db
      .select()
      .from(Users)
      .where(eq(Users.email, normalizedEmail))
      .execute();
    if (!user) return null;

    if (!user.walletAddress || !user.walletPrivateKey) {
      const wallet = ethers.Wallet.createRandom();
      const [updatedUser] = await db
        .update(Users)
        .set({
          walletAddress: wallet.address,
          walletPrivateKey: wallet.privateKey,
        })
        .where(eq(Users.id, user.id))
        .returning()
        .execute();

      const adminTokenContract = await getAdminTokenContract();
      if (adminTokenContract) {
        try {
          await adminTokenContract.transfer(wallet.address, ethers.BigNumber.from(100));
        } catch (error) {
          console.error("Error funding restored wallet:", error);
        }
      }

      return sanitizeUser(updatedUser);
    }

    return sanitizeUser(user);
  } catch (error) {
    console.error("Error fetching user by email:", error);
    return null;
  }
}

export async function getUserWalletByEmail(email: string) {
  try {
    const normalizedEmail = normalizeEmail(email)
    const [userWallet] = await db
      .select({
        id: Users.id,
        walletAddress: Users.walletAddress,
        walletPrivateKey: Users.walletPrivateKey,
      })
      .from(Users)
      .where(eq(Users.email, normalizedEmail))
      .execute();
    return userWallet;
  } catch (error) {
    console.error("Error fetching user wallet by email:", error);
    return null;
  }
}

export async function getTokenBalanceByEmail(email: string) {
  const normalizedEmail = normalizeEmail(email)

  const [user] = await db
    .select({ walletAddress: Users.walletAddress })
    .from(Users)
    .where(eq(Users.email, normalizedEmail))
    .execute()

  if (!user) {
    throw new Error('User not found')
  }
  if (!user.walletAddress) {
    throw new Error('Wallet address not found for this user')
  }

  const provider = await initBlockchainProvider();
  const contract = getTokenContract(provider)

  try {
    const balance = await contract.balanceOf(user.walletAddress)
    return balance.toString()
  } catch (error: any) {
    console.error('Error fetching token balance:', error)
    const message = error?.message || String(error)
    if (/ECONNREFUSED|missing response|server error|connection refused|noNetwork|could not detect network/i.test(message)) {
      throw new Error(`Blockchain RPC unavailable at ${BLOCKCHAIN_RPC_URL}. Start a local node or set BLOCKCHAIN_RPC_URL.`)
    }
    throw new Error(`Error fetching token balance: ${message}`)
  }
}

export async function getTokenTransferHistory(email: string) {
  try {
    const normalizedEmail = normalizeEmail(email)
    const [user] = await db
      .select({ id: Users.id })
      .from(Users)
      .where(eq(Users.email, normalizedEmail))
      .execute();
    if (!user) return [];

    const outgoing = await db
      .select({
        id: TokenTransfers.id,
        senderId: TokenTransfers.senderId,
        recipientId: TokenTransfers.recipientId,
        amount: TokenTransfers.amount,
        txHash: TokenTransfers.txHash,
        createdAt: TokenTransfers.createdAt,
        otherEmail: Users.email,
      })
      .from(TokenTransfers)
      .leftJoin(Users, eq(TokenTransfers.recipientId, Users.id))
      .where(eq(TokenTransfers.senderId, user.id))
      .orderBy(desc(TokenTransfers.createdAt))
      .execute();

    const incoming = await db
      .select({
        id: TokenTransfers.id,
        senderId: TokenTransfers.senderId,
        recipientId: TokenTransfers.recipientId,
        amount: TokenTransfers.amount,
        txHash: TokenTransfers.txHash,
        createdAt: TokenTransfers.createdAt,
        otherEmail: Users.email,
      })
      .from(TokenTransfers)
      .leftJoin(Users, eq(TokenTransfers.senderId, Users.id))
      .where(eq(TokenTransfers.recipientId, user.id))
      .orderBy(desc(TokenTransfers.createdAt))
      .execute();

    const formatted = [
      ...outgoing.map((item) => ({
        ...item,
        direction: 'out',
      })),
      ...incoming.map((item) => ({
        ...item,
        direction: 'in',
      })),
    ]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return formatted;
  } catch (error) {
    console.error('Error fetching token transfer history:', error);
    return [];
  }
}

export async function transferTokens(senderEmail: string, recipientEmail: string, amount: string) {
  try {
    const normalizedSenderEmail = normalizeEmail(senderEmail)
    const normalizedRecipientEmail = normalizeEmail(recipientEmail)

    const sender = await getUserWalletByEmail(normalizedSenderEmail);
    const [recipient] = await db
      .select({ walletAddress: Users.walletAddress })
      .from(Users)
      .where(eq(Users.email, normalizedRecipientEmail))
      .execute();

    if (!sender || !sender.walletPrivateKey || !sender.walletAddress) {
      throw new Error("Sender wallet not found");
    }
    if (!recipient || !recipient.walletAddress) {
      throw new Error("Recipient wallet not found");
    }
    if (!amount || Number(amount) <= 0) {
      throw new Error("Invalid transfer amount");
    }

    const amountBn = ethers.BigNumber.from(amount);
    const provider = await initBlockchainProvider();
    const senderBalanceContract = getTokenContract(provider);
    const senderBalance = await senderBalanceContract.balanceOf(sender.walletAddress);

    let warning: string | null = null;
    if (senderBalance.lt(amountBn)) {
      const adminTokenContract = await getAdminTokenContract();
      if (AUTO_FUND_ADMIN && adminTokenContract) {
        try {
          const fundTx = await adminTokenContract.transfer(sender.walletAddress, AUTO_FUND_AMOUNT);
          await fundTx.wait();
          warning = `Số dư tài khoản quá thấp. Đã tự cấp thêm ${AUTO_FUND_AMOUNT.toString()} token từ ví admin.`;
        } catch (error) {
          console.error("Error auto-funding sender wallet:", error);
        }
      } else {
        throw new Error("Số dư không đủ. Vui lòng nạp thêm token hoặc giảm số lượng chuyển.");
      }
    }

    const senderWallet = new ethers.Wallet(sender.walletPrivateKey, provider);
    const contract = getTokenContract(senderWallet);
    const tx = await contract.transfer(recipient.walletAddress, amountBn);
    await tx.wait();

    const [senderUser] = await db
      .select({ id: Users.id })
      .from(Users)
      .where(eq(Users.email, normalizedSenderEmail))
      .execute();
    const [recipientUser] = await db
      .select({ id: Users.id })
      .from(Users)
      .where(eq(Users.email, normalizedRecipientEmail))
      .execute();
    if (senderUser && recipientUser) {
      await db.insert(TokenTransfers).values({
        senderId: senderUser.id,
        recipientId: recipientUser.id,
        amount: Number(amount),
        txHash: tx.hash,
      }).execute();
    }

    return { txHash: tx.hash, warning };
  } catch (error) {
    console.error("Error transferring tokens:", error);
    throw error;
  }
}

export async function updateUser(email: string, name?: string, avatarUrl?: string) {
  try {
    const normalizedEmail = normalizeEmail(email)
    const updateValues: Record<string, any> = {};
    if (name !== undefined) updateValues.name = name;
    if (avatarUrl !== undefined) updateValues.avatarUrl = avatarUrl;

    if (Object.keys(updateValues).length === 0) {
      return await getUserByEmail(normalizedEmail);
    }

    const [updatedUser] = await db
      .update(Users)
      .set(updateValues)
      .where(sql`LOWER(${Users.email}) = ${normalizedEmail}`)
      .returning()
      .execute();

    return sanitizeUser(updatedUser);
  } catch (error) {
    console.error("Error updating user:", error);
    return null;
  }
}

export async function createReport(
  userId: number,
  location: string,
  wasteType: string,
  amount: string,
  imageUrl?: string,
  type?: string,
  verificationResult?: any
) {
  try {
    const [report] = await db
      .insert(Reports)
      .values({
        userId,
        location,
        wasteType,
        amount,
        imageUrl,
        verificationResult,
        status: "pending",
      })
      .returning()
      .execute();

    // Ensure the user has a reward row before adding points
    await getOrCreateReward(userId);

    // Award 10 points for reporting waste
    const pointsEarned = 10;
    await updateRewardPoints(userId, pointsEarned);

    // Create a transaction for the earned points
    await createTransaction(userId, 'earned_report', pointsEarned, 'Points earned for reporting waste');

    // Create a notification for the user
    await createNotification(
      userId,
      `You've earned ${pointsEarned} points for reporting waste!`,
      'reward'
    );

    return report;
  } catch (error) {
    console.error("Error creating report:", error);
    return null;
  }
}

export async function getReportsByUserId(userId: number) {
  try {
    const reports = await db.select().from(Reports).where(eq(Reports.userId, userId)).execute();
    return reports;
  } catch (error) {
    console.error("Error fetching reports:", error);
    return [];
  }
}

export async function getOrCreateReward(userId: number) {
  try {
    let [reward] = await db.select().from(Rewards).where(eq(Rewards.userId, userId)).execute();
    if (!reward) {
      [reward] = await db.insert(Rewards).values({
        userId,
        name: 'Default Reward',
        collectionInfo: 'Default Collection Info',
        points: 0,
        level: 1,
        isAvailable: true,
      }).returning().execute();
    }
    return reward;
  } catch (error) {
    console.error("Error getting or creating reward:", error);
    return null;
  }
}

function calculateRewardLevel(points: number) {
  if (points < 100) return 1
  if (points < 250) return 2
  if (points < 500) return 3
  if (points < 800) return 4
  return Math.floor(points / 300) + 1
}

export async function updateRewardPoints(userId: number, pointsToAdd: number) {
  try {
    const reward = await getOrCreateReward(userId)
    if (!reward) {
      throw new Error('Unable to create or fetch reward')
    }

    const newPoints = reward.points + pointsToAdd
    const newLevel = calculateRewardLevel(newPoints)

    const [updatedReward] = await db
      .update(Rewards)
      .set({
        points: newPoints,
        level: newLevel,
        updatedAt: new Date(),
      })
      .where(eq(Rewards.userId, userId))
      .returning()
      .execute();

    return updatedReward;
  } catch (error) {
    console.error("Error updating reward points:", error);
    return null;
  }
}

export async function createCollectedWaste(reportId: number, collectorId: number, notes?: string) {
  try {
    const [collectedWaste] = await db
      .insert(CollectedWastes)
      .values({
        reportId,
        collectorId,
        collectionDate: new Date(),
      })
      .returning()
      .execute();
    return collectedWaste;
  } catch (error) {
    console.error("Error creating collected waste:", error);
    return null;
  }
}

export async function getCollectedWastesByCollector(collectorId: number) {
  try {
    return await db.select().from(CollectedWastes).where(eq(CollectedWastes.collectorId, collectorId)).execute();
  } catch (error) {
    console.error("Error fetching collected wastes:", error);
    return [];
  }
}

export async function createNotification(userId: number, message: string, type: string) {
  try {
    const [notification] = await db
      .insert(Notifications)
      .values({ userId, message, type })
      .returning()
      .execute();
    return notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    return null;
  }
}

export async function getUnreadNotifications(userId: number) {
  try {
    return await db.select().from(Notifications).where(
      and(
        eq(Notifications.userId, userId),
        eq(Notifications.isRead, false)
      )
    ).execute();
  } catch (error) {
    console.error("Error fetching unread notifications:", error);
    return [];
  }
}

export async function markNotificationAsRead(notificationId: number) {
  try {
    await db.update(Notifications).set({ isRead: true }).where(eq(Notifications.id, notificationId)).execute();
  } catch (error) {
    console.error("Error marking notification as read:", error);
  }
}

export async function getPendingReports() {
  try {
    return await db.select().from(Reports).where(eq(Reports.status, "pending")).execute();
  } catch (error) {
    console.error("Error fetching pending reports:", error);
    return [];
  }
}

export async function updateReportStatus(reportId: number, status: string) {
  try {
    const [updatedReport] = await db
      .update(Reports)
      .set({ status })
      .where(eq(Reports.id, reportId))
      .returning()
      .execute();
    return updatedReport;
  } catch (error) {
    console.error("Error updating report status:", error);
    return null;
  }
}

export async function getRecentReports(limit: number = 10) {
  try {
    const reports = await db
      .select()
      .from(Reports)
      .orderBy(desc(Reports.createdAt))
      .limit(limit)
      .execute();
    return reports;
  } catch (error) {
    console.error("Error fetching recent reports:", error);
    return [];
  }
}

export async function getWasteCollectionTasks(limit: number = 20, userId?: number) {
  try {
    const query = db
      .select({
        id: Reports.id,
        userId: Reports.userId,
        location: Reports.location,
        wasteType: Reports.wasteType,
        amount: Reports.amount,
        status: Reports.status,
        date: Reports.createdAt,
        collectorId: Reports.collectorId,
      })
      .from(Reports)

    if (userId !== undefined) {
      query.where(or(eq(Reports.userId, userId), eq(Reports.collectorId, userId)))
    }

    const tasks = await query.limit(limit).execute();

    return tasks.map(task => ({
      ...task,
      date: task.date.toISOString().split('T')[0], // Format date as YYYY-MM-DD
    }));
  } catch (error) {
    console.error("Error fetching waste collection tasks:", error);
    return [];
  }
}

export async function saveReward(userId: number, amount: number) {
  try {
    await getOrCreateReward(userId)
    const updatedReward = await updateRewardPoints(userId, amount)

    // Create a transaction for this reward
    await createTransaction(userId, 'earned_collect', amount, 'Points earned for collecting waste')

    return updatedReward
  } catch (error) {
    console.error("Error saving reward:", error);
    throw error;
  }
}

export async function saveCollectedWaste(reportId: number, collectorId: number, verificationResult: any) {
  try {
    const [collectedWaste] = await db
      .insert(CollectedWastes)
      .values({
        reportId,
        collectorId,
        collectionDate: new Date(),
        status: 'verified',
      })
      .returning()
      .execute();
    return collectedWaste;
  } catch (error) {
    console.error("Error saving collected waste:", error);
    throw error;
  }
}

export async function updateTaskStatus(reportId: number, newStatus: string, collectorId?: number) {
  try {
    const updateData: any = { status: newStatus };
    if (collectorId !== undefined) {
      updateData.collectorId = collectorId;
    }
    const [updatedReport] = await db
      .update(Reports)
      .set(updateData)
      .where(eq(Reports.id, reportId))
      .returning()
      .execute();
    return updatedReport;
  } catch (error) {
    console.error("Error updating task status:", error);
    throw error;
  }
}

export async function getAllRewards() {
  try {
    const rewards = await db
      .select({
        id: Rewards.id,
        userId: Rewards.userId,
        points: Rewards.points,
        level: Rewards.level,
        createdAt: Rewards.createdAt,
        userName: Users.name,
        avatarUrl: Users.avatarUrl,
      })
      .from(Rewards)
      .leftJoin(Users, eq(Rewards.userId, Users.id))
      .execute();

    const uniqueRewardsByUser = rewards.reduce((map: Map<number, any>, reward) => {
      const existing = map.get(reward.userId)
      if (
        !existing ||
        reward.points > existing.points ||
        (reward.points === existing.points && reward.createdAt > existing.createdAt)
      ) {
        map.set(reward.userId, reward)
      }
      return map
    }, new Map<number, any>())

    return Array.from(uniqueRewardsByUser.values()).sort((a, b) => b.points - a.points)
  } catch (error) {
    console.error("Error fetching all rewards:", error);
    return [];
  }
}

export async function getRewardTransactions(userId: number) {
  try {
    console.log('Fetching transactions for user ID:', userId)
    const transactions = await db
      .select({
        id: Transactions.id,
        type: Transactions.type,
        amount: Transactions.amount,
        description: Transactions.description,
        date: Transactions.date,
      })
      .from(Transactions)
      .where(eq(Transactions.userId, userId))
      .orderBy(desc(Transactions.date))
      .limit(10)
      .execute();

    console.log('Raw transactions from database:', transactions)

    const formattedTransactions = transactions.map(t => ({
      ...t,
      date: t.date.toISOString().split('T')[0], // Format date as YYYY-MM-DD
    }));

    console.log('Formatted transactions:', formattedTransactions)
    return formattedTransactions;
  } catch (error) {
    console.error("Error fetching reward transactions:", error);
    return [];
  }
}

export async function getAvailableRewards(userId: number) {
  try {
    console.log('Fetching available rewards for user:', userId);
    
    // Get user's total points
    const userTransactions = await getRewardTransactions(userId);
    const userPoints = calculateRewardBalance(userTransactions);

    console.log('User total points:', userPoints);

    // Get available rewards from the database
    const dbRewards = await db
      .select({
        id: Rewards.id,
        name: Rewards.name,
        cost: Rewards.points,
        description: Rewards.description,
        collectionInfo: Rewards.collectionInfo,
      })
      .from(Rewards)
      .where(eq(Rewards.isAvailable, true))
      .execute();

    console.log('Rewards from database:', dbRewards);

    // Combine user points and database rewards
    const allRewards = [
      {
        id: 0, // Use a special ID for user's points
        name: "Your Points",
        cost: userPoints,
        description: "Redeem your earned points",
        collectionInfo: "Points earned from reporting and collecting waste"
      },
      ...dbRewards
    ];

    console.log('All available rewards:', allRewards);
    return allRewards;
  } catch (error) {
    console.error("Error fetching available rewards:", error);
    return [];
  }
}

export async function createTransaction(userId: number, type: 'earned_report' | 'earned_collect' | 'redeemed' | 'transferred_in' | 'transferred_out', amount: number, description: string) {
  try {
    const [transaction] = await db
      .insert(Transactions)
      .values({ userId, type, amount, description })
      .returning()
      .execute();
    return transaction;
  } catch (error) {
    console.error("Error creating transaction:", error);
    throw error;
  }
}

function isRewardCreditType(type: string) {
  return type.startsWith('earned') || type === 'transferred_in';
}

function calculateRewardBalance(transactions: Array<{ type: string; amount: number }>) {
  return transactions.reduce((acc, transaction) => {
    return isRewardCreditType(transaction.type) ? acc + transaction.amount : acc - transaction.amount;
  }, 0);
}

export async function redeemReward(userId: number, rewardId: number) {
  try {
    const userReward = await getOrCreateReward(userId) as any;
    
    if (rewardId === 0) {
      // Redeem all points
      const [updatedReward] = await db.update(Rewards)
        .set({ 
          points: 0,
          updatedAt: new Date(),
        })
        .where(eq(Rewards.userId, userId))
        .returning()
        .execute();

      // Create a transaction for this redemption
      await createTransaction(userId, 'redeemed', userReward.points, `Redeemed all points: ${userReward.points}`);

      return updatedReward;
    } else {
      // Existing logic for redeeming specific rewards
      const availableReward = await db.select().from(Rewards).where(eq(Rewards.id, rewardId)).execute();

      if (!userReward || !availableReward[0] || userReward.points < availableReward[0].points) {
        throw new Error("Insufficient points or invalid reward");
      }

      const [updatedReward] = await db.update(Rewards)
        .set({ 
          points: sql`${Rewards.points} - ${availableReward[0].points}`,
          updatedAt: new Date(),
        })
        .where(eq(Rewards.userId, userId))
        .returning()
        .execute();

      // Create a transaction for this redemption
      await createTransaction(userId, 'redeemed', availableReward[0].points, `Redeemed: ${availableReward[0].name}`);

      return updatedReward;
    }
  } catch (error) {
    console.error("Error redeeming reward:", error);
    throw error;
  }
}

export async function getUserBalance(userId: number): Promise<number> {
  const transactions = await getRewardTransactions(userId);
  const balance = calculateRewardBalance(transactions);
  return Math.max(balance, 0); // Ensure balance is never negative
}

export async function transferReward(senderEmail: string, recipientEmail: string, amount: string) {
  try {
    const normalizedSenderEmail = normalizeEmail(senderEmail);
    const normalizedRecipientEmail = normalizeEmail(recipientEmail);

    const sender = await getUserByEmail(normalizedSenderEmail);
    const recipient = await getUserByEmail(normalizedRecipientEmail);

    if (!sender) {
      throw new Error('Người gửi không tồn tại');
    }
    if (!recipient) {
      throw new Error('Người nhận không tồn tại');
    }
    if (!amount || Number(amount) <= 0) {
      throw new Error('Số lượng xu không hợp lệ');
    }

    const points = Number(amount);
    const senderBalance = await getUserBalance(sender.id);
    if (senderBalance < points) {
      throw new Error('Số dư xu không đủ để chuyển');
    }

    await createTransaction(sender.id, 'transferred_out', points, `Chuyển xu cho ${recipient.email}`);
    await createTransaction(recipient.id, 'transferred_in', points, `Nhận xu từ ${sender.email}`);

    await syncRewardFromTransactions(sender.id);
    await syncRewardFromTransactions(recipient.id);

    return {
      senderBalance: await getUserBalance(sender.id),
      recipientBalance: await getUserBalance(recipient.id),
    };
  } catch (error) {
    console.error('Error transferring reward points:', error);
    throw error;
  }
}

export async function syncRewardFromTransactions(userId: number) {
  try {
    const balance = await getUserBalance(userId)
    if (balance < 0) {
      throw new Error('Invalid balance from transactions')
    }

    const reward = await getOrCreateReward(userId)
    if (!reward) {
      throw new Error('Unable to create or fetch reward')
    }

    const newLevel = calculateRewardLevel(balance)

    const [updatedReward] = await db
      .update(Rewards)
      .set({
        points: balance,
        level: newLevel,
        updatedAt: new Date(),
      })
      .where(eq(Rewards.userId, userId))
      .returning()
      .execute();

    return updatedReward;
  } catch (error) {
    console.error('Error syncing reward from transactions:', error)
    return null;
  }
}

