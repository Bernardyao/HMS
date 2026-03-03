'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ReportDateRange } from '@/features/admin/components/report-date-range';
import {
  ReportLineChart,
  ReportPieChart,
  ReportBarChart,
} from '@/features/admin/components/charts';
import {
  useRegistrationReport,
  useChargeReport,
  useVisitStatsByDepartment,
  useMedicineUsageReport,
  useOperationOverview,
} from '@/features/admin/hooks';
import {
  FileDown,
  TrendingUp,
  Users,
  CreditCard,
  Pill,
  Activity,
} from 'lucide-react';
import { formatCurrency } from '@/shared/lib/currency';

export default function ReportsPage() {
  const [startDate, setStartDate] = useState<Date | undefined>(() =>
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  );
  const [endDate, setEndDate] = useState<Date | undefined>(() => new Date());

  // 各报表数据
  const { data: registrationData } = useRegistrationReport();
  const { data: chargeData } = useChargeReport();
  const { data: departmentVisitData } = useVisitStatsByDepartment();
  const { data: medicineData } = useMedicineUsageReport();
  const { data: overviewData } = useOperationOverview();

  // 应用日期筛选
  const handleApplyDateRange = () => {
    // 触发重新查询
    window.location.reload();
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <TrendingUp className="h-8 w-8 text-primary" />
            数据统计报表
          </h1>
          <p className="text-muted-foreground mt-1">
            查看医院运营数据统计报表，支持多维度分析
          </p>
        </div>
        <Button variant="outline">
          <FileDown className="mr-2 h-4 w-4" />
          导出报表
        </Button>
      </div>

      {/* 日期筛选 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">查询条件</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <ReportDateRange
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
            />
            <Button onClick={handleApplyDateRange}>应用</Button>
          </div>
        </CardContent>
      </Card>

      {/* 报表内容 */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">运营总览</TabsTrigger>
          <TabsTrigger value="registration">挂号统计</TabsTrigger>
          <TabsTrigger value="charge">收费统计</TabsTrigger>
          <TabsTrigger value="visit">就诊分析</TabsTrigger>
          <TabsTrigger value="medicine">药品统计</TabsTrigger>
        </TabsList>

        {/* 运营总览 */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">总挂号数</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {overviewData?.totalRegistrations || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  {overviewData?.registrationGrowth && overviewData.registrationGrowth > 0 ? '+' : ''}
                  {overviewData?.registrationGrowth || 0}% 较上期
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">总就诊数</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {overviewData?.totalVisits || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  {overviewData?.visitGrowth && overviewData.visitGrowth > 0 ? '+' : ''}
                  {overviewData?.visitGrowth || 0}% 较上期
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">总收费金额</CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(overviewData?.totalCharges || 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  {overviewData?.chargeGrowth && overviewData.chargeGrowth > 0 ? '+' : ''}
                  {overviewData?.chargeGrowth || 0}% 较上期
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">新增患者</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {overviewData?.newPatients || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  本统计周期
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">科室就诊分布</CardTitle>
              </CardHeader>
              <CardContent>
                <ReportPieChart
                  data={
                    overviewData?.departmentDistribution?.map((d) => ({
                      name: d.departmentName,
                      value: d.count,
                    })) || []
                  }
                  height={300}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">就诊时段分布</CardTitle>
              </CardHeader>
              <CardContent>
                <ReportBarChart
                  data={
                    overviewData?.timeDistribution?.map((d) => ({
                      name: d.timeSlot,
                      value: d.count,
                    })) || []
                  }
                  height={300}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 挂号统计 */}
        <TabsContent value="registration" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">总挂号数</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {registrationData?.total || 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">平均每日</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {registrationData?.average || 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">数据天数</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {registrationData?.data?.length || 0}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">挂号趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportLineChart
                data={registrationData?.data || []}
                height={400}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 收费统计 */}
        <TabsContent value="charge" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">收费总金额</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(chargeData?.totalAmount || 0)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">平均每日</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(chargeData?.averageAmount || 0)}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">支付方式</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {chargeData?.paymentMethodDistribution?.length || 0} 种
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">收费趋势</CardTitle>
              </CardHeader>
              <CardContent>
                <ReportLineChart
                  data={chargeData?.data || []}
                  height={350}
                  valueFormatter={(v) => `¥${v.toLocaleString()}`}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-base">支付方式分布</CardTitle>
              </CardHeader>
              <CardContent>
                <ReportPieChart
                  data={
                    chargeData?.paymentMethodDistribution?.map((p) => ({
                      name: p.method,
                      value: p.amount,
                    })) || []
                  }
                  height={350}
                  valueFormatter={(v) => `¥${v.toLocaleString()}`}
                />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* 就诊分析 */}
        <TabsContent value="visit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">科室就诊排行</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportBarChart
                data={
                  departmentVisitData?.map((d) => ({
                    name: d.departmentName,
                    value: d.visitCount,
                  })) || []
                }
                height={400}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* 药品统计 */}
        <TabsContent value="medicine" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">药品使用总量</CardTitle>
                <Pill className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {medicineData?.totalQuantity || 0}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">药品总金额</CardTitle>
                <CreditCard className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(medicineData?.totalAmount || 0)}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">药品使用排行 Top10</CardTitle>
            </CardHeader>
            <CardContent>
              <ReportBarChart
                data={
                  medicineData?.topMedicines?.map((m) => ({
                    name: m.medicineName,
                    value: m.quantity,
                  })) || []
                }
                height={400}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
