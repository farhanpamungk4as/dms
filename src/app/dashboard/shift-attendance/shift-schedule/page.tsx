'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, DatePicker } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface User {
  id: number;
  code: string;
  username: string;
  full_name: string;
}

interface ShiftSchedule {
  id: number;
  user_id: number;
  work_date: string;
  shift_id: number;
  user: User;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: ShiftSchedule[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

interface FilterParams {
  user_id?: number;
  shift_id?: number;
  work_date_start?: string;
  work_date_end?: string;
}

export default function ShiftSchedulesPage() {
  const router = useRouter();
  const [shiftSchedules, setShiftSchedules] = useState<ShiftSchedule[]>([]);
  const [filteredShiftSchedules, setFilteredShiftSchedules] = useState<ShiftSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [userFilter, setUserFilter] = useState<number | undefined>();
  const [shiftFilter, setShiftFilter] = useState<number | undefined>();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  // Options for dropdowns
  const [userOptions, setUserOptions] = useState<User[]>([]);
  
  // Mock shift options - you might want to fetch these from an API
  const shiftOptions = [
    { value: 1, label: 'Morning Shift (07:00-15:00)' },
    { value: 2, label: 'Afternoon Shift (15:00-23:00)' },
    { value: 3, label: 'Night Shift (23:00-07:00)' }
  ];

  // Get unique users for filter options from loaded data
  const getUserOptions = () => {
    const users = [...new Map(shiftSchedules.map(item => [item.user.id, item.user])).values()];
    return users;
  };

  useEffect(() => {
    const fetchShiftSchedules = async () => {
      try {
        setLoading(true);
        
        // Build query parameters
        const params = new URLSearchParams();
        if (userFilter) params.append('user_id', userFilter.toString());
        if (shiftFilter) params.append('shift_id', shiftFilter.toString());
        if (dateRange && dateRange[0] && dateRange[1]) {
          params.append('work_date_start', dateRange[0].format('YYYY-MM-DD'));
          params.append('work_date_end', dateRange[1].format('YYYY-MM-DD'));
        }
        
        const queryString = params.toString();
        const url = `/api/v1/attendance/shift-schedules${queryString ? `?${queryString}` : ''}`;
        
        const response = await apiClient.get<ApiResponse>(url);
        
        if (response.data.data && response.data.data.length > 0) {
          setShiftSchedules(response.data.data);
          setFilteredShiftSchedules(response.data.data);
        } else {
          setShiftSchedules([]);
          setFilteredShiftSchedules([]);
        }
      } catch (error) {
        console.error('Error fetching Shift Schedules:', error);
        setShiftSchedules([]);
        setFilteredShiftSchedules([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchShiftSchedules();
  }, [userFilter, shiftFilter, dateRange]);

  useEffect(() => {
    // Update user options when data changes
    setUserOptions(getUserOptions());
  }, [shiftSchedules]);

  useEffect(() => {
    // Filter by search term
    let filtered = shiftSchedules.filter(item =>
      (item.user?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.user?.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.user?.code || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    setFilteredShiftSchedules(filtered);
  }, [searchTerm, shiftSchedules]);

  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    return dayjs(dateString).format('DD/MM/YYYY');
  };

  const getShiftLabel = (shiftId: number) => {
    const shift = shiftOptions.find(s => s.value === shiftId);
    return shift ? shift.label : `Shift ${shiftId}`;
  };

  const getShiftTag = (shiftId: number) => {
    let color = 'blue';
    if (shiftId === 1) color = 'green';      // Morning - Green
    else if (shiftId === 2) color = 'orange'; // Afternoon - Orange  
    else if (shiftId === 3) color = 'purple'; // Night - Purple
    
    return <Tag color={color}>{getShiftLabel(shiftId)}</Tag>;
  };

  const columns = [
    {
      title: 'User Code',
      key: 'user_code',
      width: '12%',
      render: (_: any, record: ShiftSchedule) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {record.user?.code || '-'}
        </span>
      ),
    },
    {
      title: 'User',
      key: 'user',
      width: '25%',
      render: (_: any, record: ShiftSchedule) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.user?.full_name || 'Unknown'}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            {record.user?.username || '-'}
          </div>
        </div>
      ),
    },
    {
      title: 'Work Date',
      dataIndex: 'work_date',
      key: 'work_date',
      width: '15%',
      render: (workDate: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatDate(workDate)}
        </span>
      ),
    },
    {
      title: 'Day',
      dataIndex: 'work_date',
      key: 'day',
      width: '12%',
      render: (workDate: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {dayjs(workDate).format('dddd')}
        </span>
      ),
    },
    {
      title: 'Shift',
      dataIndex: 'shift_id',
      key: 'shift_id',
      width: '20%',
      render: (shiftId: number) => getShiftTag(shiftId),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '10%',
      render: (_: any, record: ShiftSchedule) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              // Handle view action
              console.log('View Shift Schedule:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              router.push(`/dashboard/attendance/shift-schedules/edit/${record.id}`);
              console.log('Edit Shift Schedule:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setUserFilter(undefined);
    setShiftFilter(undefined);
    setDateRange(null);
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
              <h1 className="text-2xl font-semibold text-gray-800">Shift Schedules</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                router.push('/dashboard/shift-attendance/shift-schedule/add-shift-schedule');
                console.log('Add new Shift Schedule');
              }}
            >
              Add New Schedule
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-6">
              <Input
                placeholder="Search user..."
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
                placeholder="Select User"
                value={userFilter}
                onChange={setUserFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
                showSearch
                optionFilterProp="children"
              >
                {userOptions.map(user => (
                  <Option key={user.id} value={user.id}>
                    {user.full_name} ({user.code})
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Select Shift"
                value={shiftFilter}
                onChange={setShiftFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {shiftOptions.map(shift => (
                  <Option key={shift.value} value={shift.value}>
                    {shift.label}
                  </Option>
                ))}
              </Select>

              <RangePicker
                placeholder={['Start Date', 'End Date']}
                value={dateRange}
                onChange={(dates) => {
                  if (dates && dates[0] && dates[1]) {
                    setDateRange([dates[0], dates[1]]);
                  } else {
                    setDateRange(null);
                  }
                }}
                style={{ 
                  height: '36px'
                }}
                format="DD/MM/YYYY"
              />

              <Button
                type="default"
                onClick={handleClearFilters}
                style={{ height: '36px' }}
              >
                Clear Filters
              </Button>
            </div>

            <div className="flex justify-between items-center mb-4">
              <div className="text-sm text-gray-500">
                Showing {filteredShiftSchedules.length} of {shiftSchedules.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Schedules</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredShiftSchedules.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Morning Shifts</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredShiftSchedules.filter(item => item.shift_id === 1).length}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">Afternoon Shifts</div>
                <div className="text-orange-800 text-2xl font-bold">
                  {filteredShiftSchedules.filter(item => item.shift_id === 2).length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Night Shifts</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {filteredShiftSchedules.filter(item => item.shift_id === 3).length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredShiftSchedules}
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