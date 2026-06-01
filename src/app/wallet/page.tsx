import TokenTransfer from '@/components/TokenTransfer'

export default function WalletPage() {
  return (
    <div className="px-4 py-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="rounded-3xl bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-green-600">Ví GreenCoin</p>
              <h1 className="mt-3 text-4xl font-bold text-gray-900">Dashboard Ví Blockchain</h1>
              <p className="mt-4 text-gray-600 max-w-2xl leading-7">
                Quản lý ví custodial của bạn, xem số dư xu tích lũy và lịch sử chuyển token. Tất cả giao dịch được xử lý bởi backend, bạn không cần mở ví MetaMask.
              </p>
            </div>
          </div>
        </div>

        <TokenTransfer />
      </div>
    </div>
  )
}
