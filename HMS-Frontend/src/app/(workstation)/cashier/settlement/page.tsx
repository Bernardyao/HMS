'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  Calendar,
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  Wallet,
  Receipt,
  ArrowLeft
} from 'lucide-react';
import { useDailySettlement } from '@/features/cashier/hooks';
import { formatCurrency, formatDate } from '@/shared/lib/utils';
import Link from 'next/link';

// 支付方式映射
const paymentMethodMap: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  CASH: { label: '现金', icon: <Wallet className="h-4 w-4" />, color: 'text-green-600' },
  MEDICARE: { label: '医保', icon: <Receipt className="h-4 w-4" />, color: 'text-blue-600' },
  BANK_CARD: { label: '银行卡', icon: <CreditCard className="h-4 w-4" />, color: 'text-purple-600' },
  WECHAT: { label: '微信支付', icon: <DollarSign className="h-4 w-4" />, color: 'text-emerald-600' },
  ALIPAY: { label: '支付宝', icon: <DollarSign className="h-4 w-4" />, color: 'text-sky-600' },
};

export default function DailySettlementPage() {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  
  const { data: settlement, isLoading } = useDailySettlement(selectedDate);

  // 处理日期变化
  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  // 导出报表
  const handleExport = () => {
    if (!settlement) return;
    
    const reportData = {
      日期: settlement.date,
      收费员: settlement.cashierName || '-',
      总收费笔数: settlement.totalCharges,
      总金额: settlement.totalAmount,
      退费笔数: settlement.refunds?.count || 0,
      退费金额: settlement.refunds?.amount || 0,
      实收净额: settlement.netCollection,
      支付方式明细: Object.entries(settlement.paymentBreakdown || {}).map(([method, data]) => ({
        方式: paymentMethodMap[method]?.label || method,
        笔数: data.count,
        金额: data.amount,
      })),
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `日结报表-${selectedDate}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/cashier">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-800">日结算报表</h2>
            <p className="text-slate-500">查看每日收费统计与明细</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            <Input
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              className="w-40"
            />
          </div>
          <Button variant="outline" onClick={handleExport} disabled={!settlement || isLoading}>
            <Download className="mr-2 h-4 w-4" />
            导出
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <div className="text-slate-500">加载中...</div>
        </div>
      ) : !settlement ? (
        <Card>
          <CardContent className="p-8">
            <div className="text-center text-slate-500">
              <Receipt className="mx-auto h-12 w-12 text-slate-300 mb-4" />
              <p>暂无数据</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* 统计概览 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">总收费笔数</CardTitle>
                <Receipt className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{settlement.totalCharges}</div>
                <p className="text-xs text-slate-500">笔</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">总金额</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(settlement.totalAmount)}
                </div>
                <p className="text-xs text-slate-500">应收</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">退费金额</CardTitle>
                <TrendingDown className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {formatCurrency(settlement.refunds?.amount || 0)}
                </div>
                <p className="text-xs text-slate-500">
                  {settlement.refunds?.count || 0} 笔退费
                </p>
              </CardContent>
            </Card>

            <Card className="bg-slate-50">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">实收净额</CardTitle>
                <DollarSign className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  {formatCurrency(settlement.netCollection)}
                </div>
                <p className="text-xs text-slate-500">实际收入</p>
              </CardContent>
            </Card>
          </div>

          {/* 支付方式明细 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">支付方式明细</CardTitle>
            </CardHeader>
            <CardContent>
              {Object.keys(settlement.paymentBreakdown || {}).length === 0 ? (
                <div className="text-center text-slate-500 py-8">
                  <p>暂无支付方式数据</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>支付方式</TableHead>
                      <TableHead className="text-right">笔数</TableHead>
                      <TableHead className="text-right">金额</TableHead>
                      <TableHead className="text-right">占比</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {Object.entries(settlement.paymentBreakdown || {}).map(([method, data]) => {
                      const methodInfo = paymentMethodMap[method] || { 
                        label: method, 
                        icon: <DollarSign className="h-4 w-4" />,
                        color: 'text-slate-600'
                      };
                      const percentage = settlement.totalAmount > 0 
                        ? ((data.amount / settlement.totalAmount) * 100).toFixed(1)
                        : '0.0';
                      
                      return (
                        <TableRow key={method}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className={methodInfo.color}>{methodInfo.icon}</span>
                              <span>{methodInfo.label}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">{data.count}</TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(data.amount)}
                          </TableCell>
                          <TableCell className="text-right text-slate-500">
                            {percentage}%
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* 收费员信息 */}
          {settlement.cashierName && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">结算信息</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-slate-500">收费员</p>
                    <p className="font-medium">{settlement.cashierName}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">结算日期</p>
                    <p className="font-medium">{formatDate(settlement.date)}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">生成时间</p>
                    <p className="font-medium">{new Date().toLocaleString('zh-CN')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">状态</p>
                    <p className="font-medium text-green-600">已结算</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
