'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, DatePicker, message } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, DownloadOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient2 from '@/lib/config/interceptor2';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface SalesmanPerformanceReport {
  no_pjp: string;
  posting_date: string;
  region: string;
  branch: string | null;
  salesman: string;
  sales_person_name: string;
  no_cust: string;
  customer_name: string;
  channel: string;
  segment: string;
  no_order_reason: string;
  remark: string;
  latitude: string;
  longitude: string;
  order_id: string;
  external_id: string;
  total_amount: number;
  check_in: string | null;
  check_out: string | null;
}

interface ApiResponse {
  data: SalesmanPerformanceReport[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  message: string;
  filters: {
    from_date: string;
    to_date: string;
    region?: string;
    branch?: string;
  };
}

interface FilterOptionsResponse {
  success: boolean;
  data: {
    regions: string[];
    branches: string[];
  };
}

export default function SalesmanPerformanceReportPage() {
  const router = useRouter();
  const [reportData, setReportData] = useState<SalesmanPerformanceReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [regionFilter, setRegionFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // Filter options state - DIAMBIL DARI BACKEND
  const [regions, setRegions] = useState<string[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [loadingFilters, setLoadingFilters] = useState(false);

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  });

  // Fetch filter options dari backend - INDEPENDENT dari pagination
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        setLoadingFilters(true);
        
        const defaultEndDate = dayjs();
        const defaultStartDate = dayjs().subtract(30, 'days');
        
        const startDate = dateRange ? dateRange[0] : defaultStartDate;
        const endDate = dateRange ? dateRange[1] : defaultEndDate;
        
        const fromDate = startDate.format('YYYY-MM-DD');
        const toDate = endDate.format('YYYY-MM-DD');
        
        const params = new URLSearchParams({
          endpoint: 'filter-options',
          from_date: fromDate,
          to_date: toDate,
        });
        
        const response = await apiClient2.get<FilterOptionsResponse>(
          `/salesman_performance_report?${params.toString()}`
        );
        
        if (response.data.success) {
          setRegions(response.data.data.regions || []);
          setBranches(response.data.data.branches || []);
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
        message.error('Failed to fetch filter options');
      } finally {
        setLoadingFilters(false);
      }
    };

    // Fetch filter options setiap kali date range berubah
    fetchFilterOptions();
  }, [dateRange]);

  // Fetch report data
  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        
        // Default date range (last 30 days if no date range selected)
        const defaultEndDate = dayjs();
        const defaultStartDate = dayjs().subtract(30, 'days');
        
        const startDate = dateRange ? dateRange[0] : defaultStartDate;
        const endDate = dateRange ? dateRange[1] : defaultEndDate;
        
        const fromDate = startDate.format('YYYY-MM-DD');
        const toDate = endDate.format('YYYY-MM-DD');
        
        // Build query params
        const params = new URLSearchParams({
          from_date: fromDate,
          to_date: toDate,
          page: currentPage.toString(),
          limit: pageSize.toString(),
        });

        // Add optional filters
        if (regionFilter && regionFilter !== 'All Regions') {
          params.append('region', regionFilter);
        }
        if (branchFilter && branchFilter !== 'All Branches') {
          params.append('branch', branchFilter);
        }
        
        const response = await apiClient2.get<ApiResponse>(
          `/salesman_performance_report?${params.toString()}`
        );
        
        if (response.data.data && response.data.data.length > 0) {
          setReportData(response.data.data);
          setTotal(response.data.total);
        } else {
          setReportData([]);
          setTotal(0);
        }
      } catch (error) {
        console.error('Error fetching salesman performance report:', error);
        message.error('Failed to fetch salesman performance report');
        setReportData([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };

    fetchReportData();
  }, [dateRange, currentPage, pageSize, regionFilter, branchFilter]);

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  // Filter data based on search term (client-side search)
  const filteredData = reportData.filter(item =>
    (item.sales_person_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.no_pjp || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.no_cust || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.salesman || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.external_id || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      title: 'No PJP',
      dataIndex: 'no_pjp',
      key: 'no_pjp',
      width: 150,
      render: (text: string) => (
        <span style={{ color: '#1890ff', fontSize: '14px', fontWeight: '500' }}>
          {text || '-'}
        </span>
      ),
    },
    {
      title: 'Posting Date',
      dataIndex: 'posting_date',
      key: 'posting_date',
      width: 120,
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatDate(date)}
        </span>
      ),
    },
    {
      title: 'Region',
      dataIndex: 'region',
      key: 'region',
      width: 120,
      render: (region: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {region || '-'}
        </span>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branch',
      key: 'branch',
      width: 120,
      render: (branch: string | null) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {branch || '-'}
        </span>
      ),
    },
    {
      title: 'Salesman Code',
      dataIndex: 'salesman',
      key: 'salesman',
      width: 150,
      render: (code: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {code || '-'}
        </span>
      ),
    },
    {
      title: 'Salesman Name',
      dataIndex: 'sales_person_name',
      key: 'sales_person_name',
      width: 180,
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name || '-'}
        </span>
      ),
    },
    {
      title: 'Customer Code',
      dataIndex: 'no_cust',
      key: 'no_cust',
      width: 150,
      render: (code: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {code || '-'}
        </span>
      ),
    },
    {
      title: 'Customer Name',
      dataIndex: 'customer_name',
      key: 'customer_name',
      width: 200,
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {name || '-'}
        </span>
      ),
    },
    {
      title: 'Channel',
      dataIndex: 'channel',
      key: 'channel',
      width: 120,
      render: (channel: string) => (
        <Tag color="cyan">{channel || '-'}</Tag>
      ),
    },
    {
      title: 'Segment',
      dataIndex: 'segment',
      key: 'segment',
      width: 150,
      render: (segment: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px' }}>
          {segment || '-'}
        </span>
      ),
    },
    {
      title: 'No Order Reason',
      dataIndex: 'no_order_reason',
      key: 'no_order_reason',
      width: 180,
      render: (reason: string) => (
        <span style={{ color: '#ef4444', fontSize: '13px' }}>
          {reason || '-'}
        </span>
      ),
    },
    {
      title: 'Remark',
      dataIndex: 'remark',
      key: 'remark',
      width: 250,
      render: (remark: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px' }}>
          {remark || '-'}
        </span>
      ),
    },
    {
      title: 'Order ID',
      dataIndex: 'order_id',
      key: 'order_id',
      width: 120,
      render: (id: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontFamily: 'monospace' }}>
          {id || '-'}
        </span>
      ),
    },
    {
      title: 'External ID',
      dataIndex: 'external_id',
      key: 'external_id',
      width: 150,
      render: (id: string) => (
        <span style={{ color: '#1890ff', fontSize: '14px', fontFamily: 'monospace' }}>
          {id || '-'}
        </span>
      ),
    },
    {
      title: 'Total Amount',
      dataIndex: 'total_amount',
      key: 'total_amount',
      width: 150,
      render: (amount: number) => (
        <span style={{ color: '#52c41a', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(amount || 0)}
        </span>
      ),
    },
    {
      title: 'Check In',
      dataIndex: 'check_in',
      key: 'check_in',
      width: 180,
      render: (date: string | null) => (
        <span style={{ color: '#10b981', fontSize: '13px' }}>
          {formatDateTime(date)}
        </span>
      ),
    },
    {
      title: 'Check Out',
      dataIndex: 'check_out',
      key: 'check_out',
      width: 180,
      render: (date: string | null) => (
        <span style={{ color: '#ef4444', fontSize: '13px' }}>
          {formatDateTime(date)}
        </span>
      ),
    },
    {
      title: 'Latitude',
      dataIndex: 'latitude',
      key: 'latitude',
      width: 120,
      render: (lat: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {lat || '-'}
        </span>
      ),
    },
    {
      title: 'Longitude',
      dataIndex: 'longitude',
      key: 'longitude',
      width: 120,
      render: (lng: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {lng || '-'}
        </span>
      ),
    },
  ];

  const handleDateRangeChange = (
    dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null,
    dateStrings: [string, string]
  ) => {
    if (dates && dates[0] && dates[1]) {
      setDateRange([dates[0], dates[1]]);
      setCurrentPage(1); // Reset to first page on filter change
    } else {
      setDateRange(null);
    }
  };

  const handleTableChange = (pagination: any) => {
    setCurrentPage(pagination.current);
    setPageSize(pagination.pageSize);
  };

  // Calculate summary statistics - GUNAKAN reportData (bukan filteredData)
  const totalAmount = reportData.reduce((sum, item) => sum + (item.total_amount || 0), 0);
  const totalVisits = total; // Gunakan total dari server
  const totalWithOrders = reportData.filter(item => item.order_id).length;
  const totalNoOrders = reportData.filter(item => item.no_order_reason).length;

  // Export to Excel function
  const handleExportExcel = async () => {
    try {
      message.loading({ content: 'Fetching all data for export...', key: 'export' });
      
      // Fetch ALL data without pagination for export
      const defaultEndDate = dayjs();
      const defaultStartDate = dayjs().subtract(30, 'days');
      const startDate = dateRange ? dateRange[0] : defaultStartDate;
      const endDate = dateRange ? dateRange[1] : defaultEndDate;
      
      const fromDate = startDate.format('YYYY-MM-DD');
      const toDate = endDate.format('YYYY-MM-DD');
      
      // Build query params for ALL data
      const params = new URLSearchParams({
        from_date: fromDate,
        to_date: toDate,
        page: '1',
        limit: '999999', // Get all records
      });

      // Add optional filters
      if (regionFilter && regionFilter !== 'All Regions') {
        params.append('region', regionFilter);
      }
      if (branchFilter && branchFilter !== 'All Branches') {
        params.append('branch', branchFilter);
      }
      
      const response = await apiClient2.get<ApiResponse>(
        `/salesman_performance_report?${params.toString()}`
      );
      
      const allData = response.data.data || [];
      
      // Apply client-side search filter
      const dataToExport = allData.filter(item =>
        (item.sales_person_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.no_pjp || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.no_cust || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.salesman || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.external_id || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      message.loading({ content: `Exporting ${dataToExport.length} records...`, key: 'export' });
      
      // Prepare data for export
      const exportData = dataToExport.map((item, index) => ({
        'No': index + 1,
        'No PJP': item.no_pjp || '-',
        'Posting Date': formatDate(item.posting_date),
        'Region': item.region || '-',
        'Branch': item.branch || '-',
        'Salesman Code': item.salesman || '-',
        'Salesman Name': item.sales_person_name || '-',
        'Customer Code': item.no_cust || '-',
        'Customer Name': item.customer_name || '-',
        'Channel': item.channel || '-',
        'Segment': item.segment || '-',
        'No Order Reason': item.no_order_reason || '-',
        'Remark': item.remark || '-',
        'Order ID': item.order_id || '-',
        'External ID': item.external_id || '-',
        'Total Amount': item.total_amount || 0,
        'Check In': formatDateTime(item.check_in),
        'Check Out': formatDateTime(item.check_out),
        'Latitude': item.latitude || '-',
        'Longitude': item.longitude || '-',
      }));

      // Calculate totals from exported data
      const exportTotalAmount = dataToExport.reduce((sum, item) => sum + (item.total_amount || 0), 0);

      // Add summary row
      exportData.push({
        'No': 0,
        'No PJP': '',
        'Posting Date': '',
        'Region': '',
        'Branch': '',
        'Salesman Code': '',
        'Salesman Name': '',
        'Customer Code': '',
        'Customer Name': '',
        'Channel': '',
        'Segment': '',
        'No Order Reason': '',
        'Remark': '',
        'Order ID': '',
        'External ID': 'TOTAL',
        'Total Amount': exportTotalAmount,
        'Check In': '',
        'Check Out': '',
        'Latitude': '',
        'Longitude': '',
      });

      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Salesman Performance');

      // Set column widths
      const colWidths = [
        { wch: 5 },  // No
        { wch: 15 }, // No PJP
        { wch: 12 }, // Posting Date
        { wch: 15 }, // Region
        { wch: 12 }, // Branch
        { wch: 15 }, // Salesman Code
        { wch: 25 }, // Salesman Name
        { wch: 15 }, // Customer Code
        { wch: 30 }, // Customer Name
        { wch: 15 }, // Channel
        { wch: 20 }, // Segment
        { wch: 25 }, // No Order Reason
        { wch: 40 }, // Remark
        { wch: 12 }, // Order ID
        { wch: 18 }, // External ID
        { wch: 15 }, // Total Amount
        { wch: 20 }, // Check In
        { wch: 20 }, // Check Out
        { wch: 15 }, // Latitude
        { wch: 15 }, // Longitude
      ];
      ws['!cols'] = colWidths;

      // Generate filename with date range
      const fileName = `Salesman_Performance_Report_${startDate.format('YYYYMMDD')}_to_${endDate.format('YYYYMMDD')}.xlsx`;

      // Save file
      XLSX.writeFile(wb, fileName);

      message.success({ content: `Successfully exported ${dataToExport.length} records!`, key: 'export', duration: 2 });
    } catch (error) {
      console.error('Error exporting to Excel:', error);
      message.error({ content: 'Failed to export Excel file', key: 'export', duration: 2 });
    }
  };

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button 
                type="text" 
                icon={<LeftOutlined />}
                className="flex items-center text-gray-600 hover:text-gray-800"
                style={{ fontSize: '14px' }}
                onClick={() => router.push('/dashboard')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Salesman Performance Report</h1>
            </div>
            
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleExportExcel}
              style={{
                backgroundColor: '#52c41a',
                borderColor: '#52c41a',
                height: '38px',
                fontSize: '14px',
                fontWeight: '500',
                borderRadius: '6px',
              }}
              className="flex items-center gap-2"
            >
              Export to Excel
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex flex-wrap gap-4 mb-6">
              <RangePicker
                value={dateRange}
                onChange={handleDateRangeChange}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '350px'
                }}
              />
              
              <Select
                value={regionFilter || 'All Regions'}
                onChange={(value) => {
                  setRegionFilter(value);
                  setCurrentPage(1);
                }}
                loading={loadingFilters}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Regions">All Regions</Option>
                {regions.map(region => (
                  <Option key={region} value={region}>{region}</Option>
                ))}
              </Select>

              <Select
                value={branchFilter || 'All Branches'}
                onChange={(value) => {
                  setBranchFilter(value);
                  setCurrentPage(1);
                }}
                loading={loadingFilters}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Branches">All Branches</Option>
                {branches.map(branch => (
                  <Option key={branch} value={branch}>{branch}</Option>
                ))}
              </Select>

              <Input
                placeholder="Search salesman, customer, PJP..."
                prefix={<SearchOutlined />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  width: 300,
                  height: '36px',
                  borderRadius: '6px'
                }}
              />
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Visits</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {totalVisits.toLocaleString()}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">With Orders</div>
                <div className="text-green-800 text-2xl font-bold">
                  {totalWithOrders.toLocaleString()}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">No Orders</div>
                <div className="text-orange-800 text-2xl font-bold">
                  {totalNoOrders.toLocaleString()}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Total Amount</div>
                <div className="text-purple-800 text-lg font-bold">
                  {rupiahFormatter.format(totalAmount)}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredData}
              loading={loading}
              rowKey={(record, index) => `${record.no_pjp}-${index}`}
              size="middle"
              scroll={{ x: 2800 }}
              onChange={handleTableChange}
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: total,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total} items`,
                pageSizeOptions: ['10', '25', '50', '100'],
                style: { marginTop: '16px' }
              }}
              className="ant-table-custom"
              style={{
                fontSize: '14px'
              }}
            />
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}