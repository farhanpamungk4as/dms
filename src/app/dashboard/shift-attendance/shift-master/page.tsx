'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Switch } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface Shift {
  id: number;
  code: string;
  start_time: string;
  end_time: string;
  grace_in: string;
  grace_out: string;
  break_start: string;
  break_end: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: Shift[];
}

export default function ShiftsPage() {
  const router = useRouter();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [filteredShifts, setFilteredShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState<string | undefined>();

  const statusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'deleted', label: 'Deleted' }
  ];

  useEffect(() => {
    const fetchShifts = async () => {
      try {
        setLoading(true);
        
        const response = await apiClient.get<ApiResponse>('api/v1/shifts');
        
        if (response.data.data && response.data.data.length > 0) {
          setShifts(response.data.data);
          setFilteredShifts(response.data.data);
        } else {
          setShifts([]);
          setFilteredShifts([]);
        }
      } catch (error) {
        console.error('Error fetching Shifts:', error);
        setShifts([]);
        setFilteredShifts([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchShifts();
  }, []);

  useEffect(() => {
    // Filter by search term and status
    let filtered = shifts.filter(item => {
      const matchesSearch = 
        (item.code || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = !statusFilter || 
        (statusFilter === 'active' && !item.deleted_at) ||
        (statusFilter === 'deleted' && item.deleted_at);
      
      return matchesSearch && matchesStatus;
    });
    
    setFilteredShifts(filtered);
  }, [searchTerm, shifts, statusFilter]);

  const formatTime = (time: string) => {
    if (!time) return '-';
    return time.substring(0, 5); // Show only HH:MM
  };

  const getStatusTag = (deletedAt: string | null) => {
    return (
      <Tag color={!deletedAt ? 'green' : 'red'}>
        {!deletedAt ? 'Active' : 'Deleted'}
      </Tag>
    );
  };

  const calculateWorkDuration = (startTime: string, endTime: string, breakStart: string, breakEnd: string) => {
    if (!startTime || !endTime) return '-';
    
    const start = new Date(`1970-01-01T${startTime}`);
    const end = new Date(`1970-01-01T${endTime}`);
    const breakStartTime = new Date(`1970-01-01T${breakStart}`);
    const breakEndTime = new Date(`1970-01-01T${breakEnd}`);
    
    let totalMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
    
    if (breakStart && breakEnd) {
      const breakDuration = (breakEndTime.getTime() - breakStartTime.getTime()) / (1000 * 60);
      totalMinutes -= breakDuration;
    }
    
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    
    return `${hours}h ${minutes}m`;
  };

  const columns = [
    {
      title: 'Shift Code',
      dataIndex: 'code',
      key: 'code',
      width: '15%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {code}
        </span>
      ),
    },
    {
      title: 'Work Hours',
      key: 'work_hours',
      width: '20%',
      render: (_: any, record: Shift) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {formatTime(record.start_time)} - {formatTime(record.end_time)}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            Duration: {calculateWorkDuration(record.start_time, record.end_time, record.break_start, record.break_end)}
          </div>
        </div>
      ),
    },
    {
      title: 'Grace Period',
      key: 'grace_period',
      width: '20%',
      render: (_: any, record: Shift) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            In: {formatTime(record.grace_in)}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            Out: {formatTime(record.grace_out)}
          </div>
        </div>
      ),
    },
    {
      title: 'Break Time',
      key: 'break_time',
      width: '15%',
      render: (_: any, record: Shift) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.break_start ? `${formatTime(record.break_start)} - ${formatTime(record.break_end)}` : 'No Break'}
          </div>
          {record.break_start && record.break_end && (
            <div style={{ color: '#6B7280', fontSize: '12px' }}>
              {calculateWorkDuration('00:00:00', '00:00:00', record.break_start, record.break_end).replace('Duration: ', '')}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'deleted_at',
      key: 'status',
      width: '10%',
      render: (deletedAt: string | null) => getStatusTag(deletedAt),
    },
    {
      title: 'Created Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '12%',
      render: (createdAt: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '8%',
      render: (_: any, record: Shift) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View Shift:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              router.push(`/dashboard/shift-attendance/shift-master/edit-shift-master/${record.id}`);
              console.log('Edit Shift:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setStatusFilter(undefined);
    setSearchTerm('');
  };

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content */}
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
              <h1 className="text-2xl font-semibold text-gray-800">Shift Management</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                router.push('/dashboard/shift-attendance/shift-master/add-shift-master');
                console.log('Add new Shift');
              }}
            >
              Add New Shift
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
              <Input
                placeholder="Search shift code..."
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                }}
              />
              
              <Select
                placeholder="Filter by Status"
                value={statusFilter}
                onChange={setStatusFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {statusOptions.map(status => (
                  <Option key={status.value} value={status.value}>
                    {status.label}
                  </Option>
                ))}
              </Select>
            </div>

            <div className="flex justify-between items-center mb-4">
              <Button
                type="default"
                onClick={handleClearFilters}
                style={{ height: '36px' }}
              >
                Clear All Filters
              </Button>
              
              <div className="text-sm text-gray-500">
                Showing {filteredShifts.length} of {shifts.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Shifts</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredShifts.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Active Shifts</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredShifts.filter(item => !item.deleted_at).length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Deleted Shifts</div>
                <div className="text-red-800 text-2xl font-bold">
                  {filteredShifts.filter(item => item.deleted_at).length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredShifts}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1000 }}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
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