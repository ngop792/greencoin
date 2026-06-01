"use client";

import { useState, useEffect } from "react";
import { getRewardBalanceByEmail, getRewardTransactionHistory, getUserByEmail, transferXu } from "@/utils/apiClient";

export default function TokenTransfer() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<string>("0");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<any[]>([]);

  const fetchBalanceForUser = async (email: string) => {
    try {
      const rawBalance = await getRewardBalanceByEmail(email);
      setBalance(String(rawBalance ?? 0));
    } catch (error: any) {
      setMessage(`❌ Không thể lấy số dư xu. ${error?.message || 'Vui lòng thử lại.'}`);
    }
  };

  const fetchHistoryForUser = async (email: string) => {
    try {
      const transfers = await getRewardTransactionHistory(email);
      setHistory(transfers || []);
    } catch (error) {
      console.error('Không thể lấy lịch sử giao dịch xu:', error);
    }
  };

  const fetchUserWallet = async (email: string) => {
    try {
      const user = await getUserByEmail(email);
      if (user?.walletAddress) {
        setWalletAddress(user.walletAddress);
      }
    } catch (error) {
      console.error('Không thể lấy ví người dùng:', error);
    }
  };

  useEffect(() => {
    const email = localStorage.getItem("userEmail");
    if (email) {
      setUserEmail(email);
      fetchBalanceForUser(email);
      fetchHistoryForUser(email);
      fetchUserWallet(email);
    }
  }, []);

  const handleTransfer = async () => {
    if (!userEmail) {
      setMessage("❌ Bạn cần đăng nhập để chuyển xu.");
      return;
    }
    if (!recipientEmail || !amount) {
      setMessage("❌ Vui lòng nhập email người nhận và số lượng xu.");
      return;
    }

    setLoading(true);
    try {
      const result = await transferXu(userEmail, recipientEmail, amount);
      setMessage(`✅ Chuyển xu thành công.`);
      setRecipientEmail("");
      setAmount("");
      await fetchBalanceForUser(userEmail);
      await fetchHistoryForUser(userEmail);
    } catch (error: any) {
      setMessage(`❌ Lỗi chuyển xu: ${error?.message || error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 max-w-md mx-auto p-6 border rounded-lg shadow-lg">
      <h1 className="text-2xl font-bold">Chuyển xu</h1>

      {!userEmail ? (
        <p className="text-sm text-gray-600">
          Vui lòng đăng nhập để chuyển xu reward cho người khác.
        </p>
      ) : (
        <div>
          <p className="text-sm text-gray-600">Email: <span className="font-medium">{userEmail}</span></p>
          <p className="text-lg font-semibold">
            Số dư xu: <span className="text-green-600">{balance} xu</span>
          </p>
          <p className="text-xs text-gray-500 mt-2">
            Giao dịch này được ký bởi ví custodial do backend quản lý, không cần MetaMask.
          </p>
        </div>
      )}

      {userEmail && (
        <>
          <div className="rounded-2xl bg-gray-50 border border-gray-200 p-4 mb-4">
            <p className="text-sm text-gray-600">Địa chỉ ví của bạn:</p>
            <p className="font-mono break-all text-sm text-gray-900">{walletAddress || 'Đang tải...'}</p>
          </div>
          <div className="flex flex-col gap-3 mb-6">
            <input
              type="text"
              placeholder="Email người nhận"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              className="border px-3 py-2 rounded text-black"
            />
            <input
              type="number"
              placeholder="Số lượng xu"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="border px-3 py-2 rounded text-black"
            />
            <button
              onClick={handleTransfer}
              disabled={loading}
              className="bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600 disabled:opacity-50"
            >
              {loading ? "Đang xử lý..." : "Chuyển xu"}
            </button>
          </div>
        </>
      )}

      {message && (
        <p className={`text-sm font-semibold ${message.includes("❌") ? "text-red-600" : "text-green-600"}`}>
          {message}
        </p>
      )}

      {history.length > 0 ? (
        <div className="mt-6 rounded-3xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Lịch sử giao dịch xu</h2>
          <div className="space-y-3">
            {history.map((item) => {
              const isIncoming = item.type === 'transferred_in' || item.type.startsWith('earned');
              const label = isIncoming ? 'Nhận' : 'Gửi';
              return (
                <div key={item.id} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className={`text-sm font-semibold ${isIncoming ? 'text-green-600' : 'text-orange-600'}`}>
                      {label}
                    </span>
                    <span className="text-sm text-gray-500">{item.date || item.createdAt}</span>
                  </div>
                  <p className="text-sm text-gray-700">Số lượng: <span className="font-semibold">{item.amount} xu</span></p>
                  <p className="text-sm text-gray-700">Mô tả: <span className="font-medium">{item.description}</span></p>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-gray-200 bg-gray-50 p-4 text-sm text-gray-600">
          Chưa có lịch sử chuyển token nào.
        </div>
      )}
    </div>
  );
}
