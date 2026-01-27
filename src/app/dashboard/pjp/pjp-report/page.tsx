'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, DatePicker } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface Call {
  date: string;
  territory: string;
  branch: string;
  salesman: string;
  call: number;
  effective_call: number;
  selling: number;
  non_rute: number;
  non_rute_selling: number;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: Call[];
}

export default function PJPCallsPage() {
  const router = useRouter();
  const [calls, setCalls] = useState<Call[]>([]);
  const [filteredCalls, setFilteredCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [territoryFilter, setTerritoryFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  // Get unique values for filter options
  const getBranches = () => {
    const branches = [...new Set(calls.map(call => call.branch))];
    return branches.filter(branch => branch);
  };

  const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
});

  const getTerritories = () => {
    const territories = [...new Set(calls.map(call => call.territory))];
    return territories.filter(territory => territory);
  };

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  });

  useEffect(() => {
    const fetchCalls = async () => {
      try {
        setLoading(true);
        
        // Default date range (last 30 days if no date range selected)
        const defaultEndDate = dayjs();
        const defaultStartDate = dayjs().subtract(30, 'days');
        
        const startDate = dateRange ? dateRange[0] : defaultStartDate;
        const endDate = dateRange ? dateRange[1] : defaultEndDate;
        
        const dateFrom = startDate.format('YYYY-MM-DD');
        const dateTo = endDate.format('YYYY-MM-DD');
        
        const response = await apiClient.get<ApiResponse>(
          `api/v1/permanent-journey-plans/report?date_from=${dateFrom}&date_to=${dateTo}`
        );
        
        if (response.data.data && response.data.data.length > 0) {
          setCalls(response.data.data);
          setFilteredCalls(response.data.data);
        } else {
          setCalls([]);
          setFilteredCalls([]);
        }
      } catch (error) {
        console.error('Error fetching calls:', error);
        setCalls([]);
        setFilteredCalls([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCalls();
  }, [dateRange]);

  useEffect(() => {
    let filtered = calls.filter(call =>
      (call.salesman || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (call.territory || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (call.branch || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply branch filter
    if (branchFilter && branchFilter !== 'All Branches') {
      filtered = filtered.filter(call => call.branch === branchFilter);
    }

    // Apply territory filter
    if (territoryFilter && territoryFilter !== 'All Territories') {
      filtered = filtered.filter(call => call.territory === territoryFilter);
    }

    setFilteredCalls(filtered);
  }, [searchTerm, calls, branchFilter, territoryFilter]);

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const getCallStatusTag = (call: Call) => {
    if (call.call === 0) {
      return <Tag color="red">No Calls</Tag>;
    } else if (call.effective_call === 0) {
      return <Tag color="orange">No Effective Calls</Tag>;
    } else if (call.selling === 0) {
      return <Tag color="yellow">No Sales</Tag>;
    } else {
      return <Tag color="green">Active</Tag>;
    }
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      width: '10%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatDate(date)}
        </span>
      ),
    },
    {
      title: 'Territory',
      dataIndex: 'territory',
      key: 'territory',
      width: '12%',
      render: (territory: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {territory || 'Unknown'}
        </span>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branch',
      key: 'branch',
      width: '15%',
      render: (branch: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {branch || '-'}
        </span>
      ),
    },
    {
      title: 'Salesman',
      dataIndex: 'salesman',
      key: 'salesman',
      width: '12%',
      render: (salesman: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {salesman || '-'}
        </span>
      ),
    },
    {
      title: 'Total Calls',
      dataIndex: 'call',
      key: 'call',
      width: '8%',
      render: (call: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {call}
        </span>
      ),
    },
    {
      title: 'Effective Calls',
      dataIndex: 'effective_call',
      key: 'effective_call',
      width: '10%',
      render: (effective_call: number) => (
        <span style={{ color: '#1890ff', fontSize: '14px', fontWeight: '600' }}>
          {effective_call}
        </span>
      ),
    },
    {
      title: 'Selling',
      dataIndex: 'selling',
      key: 'selling',
      width: '12%',
      render: (selling: number) => (
        <span style={{ color: '#52c41a', fontSize: '14px', fontWeight: '600' }}>
           {rupiahFormatter.format(selling)}
        </span>
      ),
    },
    {
      title: 'Non Route',
      dataIndex: 'non_rute',
      key: 'non_rute',
      width: '8%',
      render: (non_rute: number) => (
        <span style={{ color: '#fa8c16', fontSize: '14px', fontWeight: '600' }}>
          {non_rute || 0}
        </span>
      ),
    },
    {
      title: 'Non Route Selling',
      dataIndex: 'non_rute_selling',
      key: 'non_rute_selling',
      width: '13%',
      render: (non_rute_selling: number) => (
        <span style={{ color: '#fa541c', fontSize: '14px', fontWeight: '600' }}>
          {rupiahFormatter.format(non_rute_selling || 0)}
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      width: '8%',
      render: (_: any, record: Call) => getCallStatusTag(record),
    },
  ];

  const handleDateRangeChange = (
    dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null,
    dateStrings: [string, string]
  ) => {
    if (dates && dates[0] && dates[1]) {
      setDateRange([dates[0], dates[1]]);
    } else {
      setDateRange(null);
    }
  };

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content dengan padding top untuk menghindari navbar */}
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
              <h1 className="text-2xl font-semibold text-gray-800">PJP Report</h1>
            </div>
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
                }}
                placeholder={['Start Date', 'End Date']}
                format="YYYY-MM-DD"
              />
              
              <Input
                placeholder="Search by Salesman, Territory, or Branch"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '300px'
                }}
              />
              
              <Select
                value={branchFilter || 'All Branches'}
                onChange={setBranchFilter}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Branches">All Branches</Option>
                {getBranches().map(branch => (
                  <Option key={branch} value={branch}>{branch}</Option>
                ))}
              </Select>

              <Select
                value={territoryFilter || 'All Territories'}
                onChange={setTerritoryFilter}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Territories">All Territories</Option>
                {getTerritories().map(territory => (
                  <Option key={territory} value={territory}>{territory}</Option>
                ))}
              </Select>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-6 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Calls</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredCalls.reduce((sum, call) => sum + call.call, 0)}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Effective Calls</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredCalls.reduce((sum, call) => sum + call.effective_call, 0)}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Selling</div>
                <div className="text-purple-800 text-xl font-bold">
                  {rupiahFormatter.format(filteredCalls.reduce((sum, call) => sum + call.selling, 0))}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">Non Route</div>
                <div className="text-orange-800 text-2xl font-bold">
                  {filteredCalls.reduce((sum, call) => sum + (call.non_rute || 0), 0)}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Non Route Selling</div>
                <div className="text-red-800 text-xl font-bold">
                  {rupiahFormatter.format(filteredCalls.reduce((sum, call) => sum + (call.non_rute_selling || 0), 0))}
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <div className="text-gray-600 text-sm font-medium">Total Records</div>
                <div className="text-gray-800 text-2xl font-bold">
                  {filteredCalls.length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredCalls}
              loading={loading}
              rowKey={(record, index) => `${record.date}-${record.salesman}-${index}`}
              size="middle"
              scroll={{ x: 1200 }}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50'],
                defaultPageSize: 10,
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