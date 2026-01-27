'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface PermanentJourneyPlan {
  id: number;
  code: string;
  branch: string;
  salesman_id: number;
  posting_date: string;
  pjp_type: string;
}

interface PermanentJourneyPlanStop {
  id: number;
  permanent_journey_plan_id: number;
  pjp_stop_type: string;
  customer_id: number;
  sub_customer_id: number | null;
  customer_code: string;
  customer_name: string;
  sub_customer_code: string;
  sub_customer_name: string;
  address: string;
  territory: string;
  area: string;
}

interface Call {
  id: number;
  permanent_journey_plan_id: number;
  permanent_journey_plan_stop_id: number;
  last_visit: string;
  check_in_time: string;
  check_out_time: string;
  no_order_reason: string;
  remark: string;
  no_order: string | null;
  latitude: string;
  longitude: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  permanent_journey_plan: PermanentJourneyPlan;
  permanent_journey_plan_stop: PermanentJourneyPlanStop;
}

interface ApiResponseUser {
  code: number;
  status: string;
  message: string;
  data: User[]
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: Call[];
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
  full_name: string;
}

export default function PJPCallsPage() {
  const router = useRouter()
  const [calls, setCalls] = useState<Call[]>([]);
  const [filteredCalls, setFilteredCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [salesman, setSalesman] = useState<User[]>([]);

  const handleViewCall = (callId: number) => {
    console.log('View call clicked, ID:', callId);
    // Navigate to detail page or open modal
    // router.push(`/dashboard/pjp-calls/detail/${callId}`);
  };

  useEffect(() => {
    const fetchCalls = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/pjp-calls')
        if (response.data.data.length > 0) {
          setCalls(response.data.data);
          setFilteredCalls(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching calls:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCalls();
  }, []);

  useEffect(() => {
    const fetchSalesman = async () => {
      try {
        const response = await apiClient.get<ApiResponseUser>('/api/v1/users')
        if (response.data.data) {
          setSalesman(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching salesman:', error);
      }
    };

    fetchSalesman();
  }, []);

  useEffect(() => {
    let filtered = calls.filter(call =>
      (call.permanent_journey_plan?.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (call.permanent_journey_plan_stop?.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (call.permanent_journey_plan_stop?.customer_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (call.remark || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply status filter (based on check in/out)
    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Completed') {
        filtered = filtered.filter(call => call.check_in_time && call.check_out_time);
      } else if (statusFilter === 'In Progress') {
        filtered = filtered.filter(call => call.check_in_time && !call.check_out_time);
      } else if (statusFilter === 'Pending') {
        filtered = filtered.filter(call => !call.check_in_time);
      }
    }

    // Apply type filter
    if (typeFilter && typeFilter !== 'Type') {
      filtered = filtered.filter(call => call.permanent_journey_plan?.pjp_type === typeFilter);
    }

    setFilteredCalls(filtered);
  }, [searchTerm, calls, statusFilter, typeFilter]);

  const getCallStatus = (call: Call) => {
    if (call.check_in_time && call.check_out_time) {
      return { status: 'Completed', color: '#52c41a' };
    } else if (call.check_in_time && !call.check_out_time) {
      return { status: 'In Progress', color: '#1890ff' };
    } else {
      return { status: 'Pending', color: '#faad14' };
    }
  };

  const formatDateTime = (dateTime: string) => {
    if (!dateTime) return '-';
    return new Date(dateTime).toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (date: string) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('id-ID');
  };

  const columns = [
    {
      title: 'PJP Code',
      key: 'pjp_code',
      width: '12%',
      render: (_: any, record: Call) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {record.permanent_journey_plan?.code || '-'}
        </span>
      ),
    },
    {
      title: 'Customer',
      key: 'customer',
      width: '18%',
      render: (_: any, record: Call) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.permanent_journey_plan_stop?.customer_name || '-'}
          </div>
          <div style={{ color: '#6b7280', fontSize: '12px' }}>
            {record.permanent_journey_plan_stop?.customer_code || '-'}
          </div>
        </div>
      ),
    },
    {
      title: 'Salesman',
      key: 'salesman',
      width: '15%',
      render: (_: any, record: Call) => {
        const salesmanData = salesman.find(s => s.id === record.permanent_journey_plan?.salesman_id);
        return (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {salesmanData ? salesmanData.full_name : '-'}
          </span>
        );
      }
    },
    {
      title: 'Type',
      key: 'type',
      width: '8%',
      render: (_: any, record: Call) => (
        <Tag color={record.permanent_journey_plan?.pjp_type === 'Sales' ? 'blue' : 'green'}>
          {record.permanent_journey_plan?.pjp_type || '-'}
        </Tag>
      ),
    },
    {
      title: 'Check In',
      dataIndex: 'check_in_time',
      key: 'check_in_time',
      width: '12%',
      render: (check_in_time: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {formatDateTime(check_in_time)}
        </span>
      ),
    },
    {
      title: 'Check Out',
      dataIndex: 'check_out_time',
      key: 'check_out_time',
      width: '12%',
      render: (check_out_time: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {formatDateTime(check_out_time)}
        </span>
      ),
    },
    {
      title: 'Latitude',
      key: 'latitude',
      width: '8%',
      render: (_: any, record: Call) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {record.latitude || '-'}
        </span>
      ),
    },
    {
      title: 'Longitude',
      key: 'longitude',
      width: '8%',
      render: (_: any, record: Call) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {record.longitude || '-'}
        </span>
      ),
    },
    {
      title: 'No Order Reason',
      key: 'no_order_reason',
      width: '12%',
      render: (_: any, record: Call) => {
        return (
          <span style={{ color: '#374151', fontSize: '14px' }}>
            {record.no_order_reason || '-'}
          </span>
        );
      },
    },
    {
      title: 'Remark',
      dataIndex: 'remark',
      key: 'remark',
      width: '15%',
      render: (remark: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {remark || '-'}
        </span>
      ),
    },
  ];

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
              <h1 className="text-2xl font-semibold text-gray-800">PJP Calls</h1>
            </div>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search by PJP Code, Customer, Customer Code, or Remark"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '400px'
                }}
              />
              
              <Select
                value={statusFilter || 'Status'}
                onChange={setStatusFilter}
                style={{ 
                  width: 120,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Status">Status</Option>
                <Option value="Completed">Completed</Option>
                <Option value="In Progress">In Progress</Option>
                <Option value="Pending">Pending</Option>
              </Select>

              <Select
                value={typeFilter || 'Type'}
                onChange={setTypeFilter}
                style={{ 
                  width: 100,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Type">Type</Option>
                <Option value="Sales">Sales</Option>
                <Option value="Collection">Collection</Option>
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredCalls}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1400 }}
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