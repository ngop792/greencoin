// @ts-nocheck
import { useState } from 'react';
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { performDataAnalysis, proposeAndSignInitiative } from '@/utils/litProtocol';
import { useSessionSigs } from '@/hooks/useSessionSigs';

export default function ContractInteraction({ onWasteReport }) {
  const [location, setLocation] = useState('');
  const [quantity, setQuantity] = useState('');
  const [insights, setInsights] = useState(null);
  const [proposal, setProposal] = useState('');
  const [proposalResult, setProposalResult] = useState(null);
  const sessionSigs = useSessionSigs();

  const handleSubmit = (e) => {
    e.preventDefault();
    onWasteReport(location, quantity);
    setLocation('');
    setQuantity('');
  };

  const handleAnalyze = async () => {
    const results = await performDataAnalysis(sessionSigs);
    setInsights(results);
  };

  const handlePropose = async () => {
    const result = await proposeAndSignInitiative(sessionSigs, proposal);
    setProposalResult(result);
    setProposal('');
  };

  return (
    <div>
      <form onSubmit={handleSubmit}>
        <Input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Vị trí"
        />
        <Input
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          placeholder="Số lượng"
        />
        <Button type="submit">Báo cáo Rác</Button>
      </form>
      <Button onClick={handleAnalyze}>Phân tích Dữ liệu</Button>
      {insights && (
        <div>
          <h2>Thông tin chi tiết</h2>
          <p>Tổng lượng rác: {insights.totalWaste}</p>
          <p>Trung bình rác: {insights.averageWaste}</p>
          <p>Số lượng điểm nóng: {insights.hotspotCount}</p>
        </div>
      )}
      <div>
        <h2>Đề xuất Khuyến mãi</h2>
        <Input
          type="text"
          value={proposal}
          onChange={(e) => setProposal(e.target.value)}
          placeholder="Nhập đề xuất của bạn"
        />
        <Button onClick={handlePropose}>Gửi đề xuất</Button>
      </div>
      {proposalResult && (
        <div>
          <h3>Kết quả Đề xuất</h3>
          {proposalResult.success ? (
            <p>Đề xuất đã được gửi thành công. Mã giao dịch: {proposalResult.txHash}</p>
          ) : (
            <p>Đề xuất cần thêm chữ ký. Số chữ ký hiện tại: {proposalResult.sigCount}</p>
          )}
        </div>
      )}
    </div>
  );
}