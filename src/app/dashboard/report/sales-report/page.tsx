'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, DatePicker, message } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, DownloadOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import  apiClient2  from '@/lib/config/interceptor2';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface SalesReport {
  pk: string;
  source_data: string;
  sales_type: string;
  posting_date: string;
  year: number;
  month: string;
  month_year: string;
  week: string;
  region: string;
  branch: string;
  channel: string;
  customer_code: string;
  customer_name: string;
  segment: string;
  address: string;
  salesman_code: string;
  salesman_name: string;
  no_invoice: string;
  product_code: string;
  product_name: string;
  brand: string;
  subbrand_group: string;
  qty_krt: number;
  qty_pcs: number;
  bruttodpp: number;
  nettodpp: number;
  net_freegod: number;
  discitem: number;
  discnota: number;
  disc_total: number;
  modified: string;
}

interface ApiResponse {
  data: SalesReport[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  isAll: boolean;
  tableUsed: string;
  message: string;
}

export default function SalesReportPage() {
  const router = useRouter();
  const [salesData, setSalesData] = useState<SalesReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>('');
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [salesTypeFilter, setSalesTypeFilter] = useState<string>('All');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // Get unique values for filter options
  const [branches, setBranches] = useState<string[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [channels, setChannels] = useState<string[]>([]);
  const [salesTypes, setSalesTypes] = useState<string[]>([]);

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  });

  // Fetch unique regions, branches, channels, and sales types for filters
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const uniqueRegions = [...new Set(salesData.map(item => item.region))].filter(Boolean);
        const uniqueBranches = [...new Set(salesData.map(item => item.branch))].filter(Boolean);
        const uniqueChannels = [...new Set(salesData.map(item => item.channel))].filter(Boolean);
        const uniqueSalesTypes = [...new Set(salesData.map(item => item.sales_type))].filter(Boolean);
        
        setRegions(uniqueRegions);
        setBranches(uniqueBranches);
        setChannels(uniqueChannels);
        setSalesTypes(uniqueSalesTypes);
      } catch (error) {
        console.error('Error fetching filter options:', error);
      }
    };

    if (salesData.length > 0) {
      fetchFilterOptions();
    }
  }, [salesData]);

  useEffect(() => {
    const fetchSalesData = async () => {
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
        if (channelFilter && channelFilter !== 'All Channels') {
          params.append('channel', channelFilter);
        }
        if (salesTypeFilter && salesTypeFilter !== 'All') {
          params.append('sales_type', salesTypeFilter);
        }
        
        const response = await apiClient2.get<ApiResponse>(
          `/sales_report?${params.toString()}`
        );
        
        if (response.data.data && response.data.data.length > 0) {
          setSalesData(response.data.data);
          setTotal(response.data.total);
        } else {
          setSalesData([]);
          setTotal(0);
        }
      } catch (error) {
        console.error('Error fetching sales data:', error);
        setSalesData([]);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    };

    fetchSalesData();
  }, [dateRange, currentPage, pageSize, regionFilter, branchFilter, channelFilter, salesTypeFilter]);

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatDateTime = (date: string) => {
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
  const filteredData = salesData.filter(item =>
    (item.salesman_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.product_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.no_invoice || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.customer_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.product_code || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const columns = [
    {
      title: 'Source',
      dataIndex: 'source_data',
      key: 'source_data',
      width: '8%',
      render: (source: string) => (
        <Tag color={source === 'UDN' ? 'blue' : 'green'}>
          {source || '-'}
        </Tag>
      ),
    },
    {
      title: 'Sales Type',
      dataIndex: 'sales_type',
      key: 'sales_type',
      width: '9%',
      render: (type: string) => (
        <Tag color={type === 'Sell Out' ? 'purple' : 'orange'}>
          {type || '-'}
        </Tag>
      ),
    },
    {
      title: 'Posting Date',
      dataIndex: 'posting_date',
      key: 'posting_date',
      width: '10%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatDate(date)}
        </span>
      ),
    },
    {
      title: 'Week',
      dataIndex: 'week',
      key: 'week',
      width: '8%',
      render: (week: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px' }}>
          {week || '-'}
        </span>
      ),
    },
    {
      title: 'Invoice',
      dataIndex: 'no_invoice',
      key: 'no_invoice',
      width: '12%',
      render: (invoice: string) => (
        <span style={{ color: '#1890ff', fontSize: '14px', fontWeight: '500' }}>
          {invoice || '-'}
        </span>
      ),
    },
    {
      title: 'Region',
      dataIndex: 'region',
      key: 'region',
      width: '10%',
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
      width: '10%',
      render: (branch: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {branch || '-'}
        </span>
      ),
    },
    {
      title: 'Channel',
      dataIndex: 'channel',
      key: 'channel',
      width: '12%',
      render: (channel: string) => (
        <Tag color="cyan">{channel || '-'}</Tag>
      ),
    },
    {
      title: 'Customer Code',
      dataIndex: 'customer_code',
      key: 'customer_code',
      width: '12%',
      render: (code: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {code || '-'}
        </span>
      ),
    },
    {
      title: 'Customer',
      dataIndex: 'customer_name',
      key: 'customer_name',
      width: '15%',
      render: (customer: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {customer || '-'}
        </span>
      ),
    },
    {
      title: 'Segment',
      dataIndex: 'segment',
      key: 'segment',
      width: '15%',
      render: (segment: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px' }}>
          {segment || '-'}
        </span>
      ),
    },
    {
      title: 'Salesman Code',
      dataIndex: 'salesman_code',
      key: 'salesman_code',
      width: '12%',
      render: (code: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {code || '-'}
        </span>
      ),
    },
    {
      title: 'Salesman',
      dataIndex: 'salesman_name',
      key: 'salesman_name',
      width: '12%',
      render: (salesman: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {salesman || '-'}
        </span>
      ),
    },
    {
      title: 'Product Code',
      dataIndex: 'product_code',
      key: 'product_code',
      width: '10%',
      render: (code: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px', fontFamily: 'monospace' }}>
          {code || '-'}
        </span>
      ),
    },
    {
      title: 'Product',
      dataIndex: 'product_name',
      key: 'product_name',
      width: '20%',
      render: (product: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {product || '-'}
        </span>
      ),
    },
    {
      title: 'Brand',
      dataIndex: 'brand',
      key: 'brand',
      width: '15%',
      render: (brand: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {brand || '-'}
        </span>
      ),
    },
    {
      title: 'Subbrand',
      dataIndex: 'subbrand_group',
      key: 'subbrand_group',
      width: '12%',
      render: (subbrand: string) => (
        <span style={{ color: '#6b7280', fontSize: '13px' }}>
          {subbrand || '-'}
        </span>
      ),
    },
    {
      title: 'Qty (Krt)',
      dataIndex: 'qty_krt',
      key: 'qty_krt',
      width: '10%',
      render: (qty: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {qty ? qty.toFixed(2) : '0.00'}
        </span>
      ),
    },
    {
      title: 'Qty (Pcs)',
      dataIndex: 'qty_pcs',
      key: 'qty_pcs',
      width: '10%',
      render: (qty: number) => (
        <span style={{ color: '#1890ff', fontSize: '14px', fontWeight: '600' }}>
          {qty || 0}
        </span>
      ),
    },
    {
      title: 'Bruto DPP',
      dataIndex: 'bruttodpp',
      key: 'bruttodpp',
      width: '12%',
      render: (amount: number) => (
        <span style={{ color: '#52c41a', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(amount || 0)}
        </span>
      ),
    },
    {
      title: 'Netto DPP',
      dataIndex: 'nettodpp',
      key: 'nettodpp',
      width: '12%',
      render: (amount: number) => (
        <span style={{ color: '#52c41a', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(amount || 0)}
        </span>
      ),
    },
    {
      title: 'Net Freegod',
      dataIndex: 'net_freegod',
      key: 'net_freegod',
      width: '12%',
      render: (amount: number) => (
        <span style={{ color: '#722ed1', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(amount || 0)}
        </span>
      ),
    },
    {
      title: 'Disc Item',
      dataIndex: 'discitem',
      key: 'discitem',
      width: '12%',
      render: (discount: number) => (
        <span style={{ color: '#fa8c16', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(discount || 0)}
        </span>
      ),
    },
    {
      title: 'Disc Nota',
      dataIndex: 'discnota',
      key: 'discnota',
      width: '12%',
      render: (discount: number) => (
        <span style={{ color: '#fa8c16', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(discount || 0)}
        </span>
      ),
    },
    {
      title: 'Total Discount',
      dataIndex: 'disc_total',
      key: 'disc_total',
      width: '12%',
      render: (discount: number) => (
        <span style={{ color: '#fa541c', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(discount || 0)}
        </span>
      ),
    },
    {
      title: 'Last Modified',
      dataIndex: 'modified',
      key: 'modified',
      width: '15%',
      render: (date: string) => (
        <span style={{ color: '#9ca3af', fontSize: '12px' }}>
          {formatDateTime(date)}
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

  // Calculate summary statistics
  const totalQtyKrt = filteredData.reduce((sum, item) => sum + (item.qty_krt || 0), 0);
  const totalQtyPcs = filteredData.reduce((sum, item) => sum + (item.qty_pcs || 0), 0);
  const totalBrutto = filteredData.reduce((sum, item) => sum + (item.bruttodpp || 0), 0);
  const totalNetto = filteredData.reduce((sum, item) => sum + (item.nettodpp || 0), 0);
  const totalNetFreegod = filteredData.reduce((sum, item) => sum + (item.net_freegod || 0), 0);
  const totalDiscItem = filteredData.reduce((sum, item) => sum + (item.discitem || 0), 0);
  const totalDiscNota = filteredData.reduce((sum, item) => sum + (item.discnota || 0), 0);
  const totalDiscount = filteredData.reduce((sum, item) => sum + (item.disc_total || 0), 0);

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
      if (channelFilter && channelFilter !== 'All Channels') {
        params.append('channel', channelFilter);
      }
      if (salesTypeFilter && salesTypeFilter !== 'All') {
        params.append('sales_type', salesTypeFilter);
      }
      
      const response = await apiClient2.get<ApiResponse>(
        `/sales_report?${params.toString()}`
      );
      
      const allData = response.data.data || [];
      
      // Apply client-side search filter
      const dataToExport = allData.filter(item =>
        (item.salesman_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.product_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.no_invoice || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.customer_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.product_code || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      message.loading({ content: `Exporting ${dataToExport.length} records...`, key: 'export' });
      
      // Prepare data for export - SEMUA KOLOM
      const exportData = dataToExport.map((item, index) => ({
        'No': index + 1,
        'Source Data': item.source_data || '-',
        'Sales Type': item.sales_type || '-',
        'Posting Date': formatDate(item.posting_date),
        'Year': item.year || '-',
        'Month': item.month || '-',
        'Month-Year': item.month_year || '-',
        'Week': item.week || '-',
        'Region': item.region || '-',
        'Branch': item.branch || '-',
        'Channel': item.channel || '-',
        'Customer Code': item.customer_code || '-',
        'Customer Name': item.customer_name || '-',
        'Segment': item.segment || '-',
        'Address': item.address || '-',
        'Salesman Code': item.salesman_code || '-',
        'Salesman Name': item.salesman_name || '-',
        'Invoice': item.no_invoice || '-',
        'Product Code': item.product_code || '-',
        'Product Name': item.product_name || '-',
        'Brand': item.brand || '-',
        'Subbrand Group': item.subbrand_group || '-',
        'Qty (Krt)': item.qty_krt || 0,
        'Qty (Pcs)': item.qty_pcs || 0,
        'Bruto DPP': item.bruttodpp || 0,
        'Netto DPP': item.nettodpp || 0,
        'Net Freegod': item.net_freegod || 0,
        'Disc Item': item.discitem || 0,
        'Disc Nota': item.discnota || 0,
        'Total Discount': item.disc_total || 0,
        'Last Modified': formatDateTime(item.modified),
      }));

      // Calculate totals from exported data
      const exportTotalQtyKrt = dataToExport.reduce((sum, item) => sum + (item.qty_krt || 0), 0);
      const exportTotalQtyPcs = dataToExport.reduce((sum, item) => sum + (item.qty_pcs || 0), 0);
      const exportTotalBrutto = dataToExport.reduce((sum, item) => sum + (item.bruttodpp || 0), 0);
      const exportTotalNetto = dataToExport.reduce((sum, item) => sum + (item.nettodpp || 0), 0);
      const exportTotalNetFreegod = dataToExport.reduce((sum, item) => sum + (item.net_freegod || 0), 0);
      const exportTotalDiscItem = dataToExport.reduce((sum, item) => sum + (item.discitem || 0), 0);
      const exportTotalDiscNota = dataToExport.reduce((sum, item) => sum + (item.discnota || 0), 0);
      const exportTotalDiscount = dataToExport.reduce((sum, item) => sum + (item.disc_total || 0), 0);

      // Add summary row
      exportData.push({
        'No': 0,
        'Source Data': '',
        'Sales Type': '',
        'Posting Date': '',
        'Year': '',
        'Month': '',
        'Month-Year': '',
        'Week': '',
        'Region': '',
        'Branch': '',
        'Channel': '',
        'Customer Code': '',
        'Customer Name': '',
        'Segment': '',
        'Address': '',
        'Salesman Code': '',
        'Salesman Name': '',
        'Invoice': '',
        'Product Code': '',
        'Product Name': '',
        'Brand': '',
        'Subbrand Group': 'TOTAL',
        'Qty (Krt)': exportTotalQtyKrt,
        'Qty (Pcs)': exportTotalQtyPcs,
        'Bruto DPP': exportTotalBrutto,
        'Netto DPP': exportTotalNetto,
        'Net Freegod': exportTotalNetFreegod,
        'Disc Item': exportTotalDiscItem,
        'Disc Nota': exportTotalDiscNota,
        'Total Discount': exportTotalDiscount,
        'Last Modified': '',
      });

      // Create workbook and worksheet
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Sales Report');

      // Set column widths
      const colWidths = [
        { wch: 5 },  // No
        { wch: 12 }, // Source Data
        { wch: 12 }, // Sales Type
        { wch: 12 }, // Posting Date
        { wch: 8 },  // Year
        { wch: 8 },  // Month
        { wch: 12 }, // Month-Year
        { wch: 10 }, // Week
        { wch: 15 }, // Region
        { wch: 12 }, // Branch
        { wch: 15 }, // Channel
        { wch: 15 }, // Customer Code
        { wch: 30 }, // Customer Name
        { wch: 25 }, // Segment
        { wch: 50 }, // Address
        { wch: 15 }, // Salesman Code
        { wch: 25 }, // Salesman Name
        { wch: 18 }, // Invoice
        { wch: 15 }, // Product Code
        { wch: 40 }, // Product Name
        { wch: 20 }, // Brand
        { wch: 20 }, // Subbrand Group
        { wch: 12 }, // Qty (Krt)
        { wch: 12 }, // Qty (Pcs)
        { wch: 15 }, // Bruto DPP
        { wch: 15 }, // Netto DPP
        { wch: 15 }, // Net Freegod
        { wch: 12 }, // Disc Item
        { wch: 12 }, // Disc Nota
        { wch: 15 }, // Total Discount
        { wch: 20 }, // Last Modified
      ];
      ws['!cols'] = colWidths;

      // Generate filename with date range
      const fileName = `Sales_Report_${startDate.format('YYYYMMDD')}_to_${endDate.format('YYYYMMDD')}.xlsx`;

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
              <h1 className="text-2xl font-semibold text-gray-800">Sales Report</h1>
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
                value={salesTypeFilter}
                onChange={(value) => {
                  setSalesTypeFilter(value);
                  setCurrentPage(1);
                }}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All">All Types</Option>
                <Option value="Sell In">Sell In</Option>
                <Option value="Sell Out">Sell Out</Option>
              </Select>
              
              <Select
                value={regionFilter || 'All Regions'}
                onChange={(value) => {
                  setRegionFilter(value);
                  setCurrentPage(1);
                }}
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

              <Select
                value={channelFilter || 'All Channels'}
                onChange={(value) => {
                  setChannelFilter(value);
                  setCurrentPage(1);
                }}
                style={{ 
                  width: 160,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Channels">All Channels</Option>
                {channels.map(channel => (
                  <Option key={channel} value={channel}>{channel}</Option>
                ))}
              </Select>
            </div>

            {/* Summary Cards - Extended */}
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Qty (Krt)</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {totalQtyKrt.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Total Qty (Pcs)</div>
                <div className="text-green-800 text-2xl font-bold">
                  {totalQtyPcs.toLocaleString()}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Total Bruto DPP</div>
                <div className="text-purple-800 text-lg font-bold">
                  {rupiahFormatter.format(totalBrutto)}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">Total Netto DPP</div>
                <div className="text-orange-800 text-lg font-bold">
                  {rupiahFormatter.format(totalNetto)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                <div className="text-indigo-600 text-sm font-medium">Total Net Freegod</div>
                <div className="text-indigo-800 text-lg font-bold">
                  {rupiahFormatter.format(totalNetFreegod)}
                </div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="text-yellow-700 text-sm font-medium">Total Disc Item</div>
                <div className="text-yellow-800 text-lg font-bold">
                  {rupiahFormatter.format(totalDiscItem)}
                </div>
              </div>
              <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                <div className="text-amber-700 text-sm font-medium">Total Disc Nota</div>
                <div className="text-amber-800 text-lg font-bold">
                  {rupiahFormatter.format(totalDiscNota)}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Total Discount</div>
                <div className="text-red-800 text-lg font-bold">
                  {rupiahFormatter.format(totalDiscount)}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredData}
              loading={loading}
              rowKey="pk"
              size="middle"
              scroll={{ x: 3500 }}
              onChange={handleTableChange}
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: total,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                      >
                        {current}
                      </Button>
                    );
                  }
                  if (type === 'prev' || type === 'next') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                      >
                        {type === 'prev' ? '<' : '>'}
                      </Button>
                    );
                  }
                  return originalElement;
                },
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