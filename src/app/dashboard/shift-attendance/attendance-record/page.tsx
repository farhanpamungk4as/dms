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

interface AttendanceRecord {
  id: number;
  user_id: number;
  work_date: string;
  shift_id: number | null;
  late_minutes: number;
  early_leave_minutes: number;
  status: string;
  in_time: string | null;
  out_time: string | null;
  user: User;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: AttendanceRecord[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

interface FilterParams {
  user_id?: number;
  status?: string;
  start_date?: string;
  end_date?: string;
}

export default function AttendanceRecordsPage() {
  const router = useRouter();
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [userFilter, setUserFilter] = useState<number | undefined>();
  const [statusFilter, setStatusFilter] = useState<string | undefined>();
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);

  // Options for dropdowns
  const [userOptions, setUserOptions] = useState<User[]>([]);

  const statusOptions = [
    { value: 'Present', label: 'Present' },
    { value: 'Absent', label: 'Absent' },
    { value: 'Late', label: 'Late' },
    { value: 'Half Day', label: 'Half Day' },
    { value: 'On Leave', label: 'On Leave' }
  ];

  // Get unique users for filter options from loaded data
  const getUserOptions = () => {
    const users = [...new Map(attendanceRecords.map(item => [item.user.id, item.user])).values()];
    return users;
  };

  useEffect(() => {
    const fetchAttendanceRecords = async () => {
      try {
        setLoading(true);
        
        // Build query parameters
        const params = new URLSearchParams();
        
        // Set default date range to today if no date range is selected
        if (dateRange) {
          params.append('start_date', dateRange[0].format('YYYY-MM-DD'));
          params.append('end_date', dateRange[1].format('YYYY-MM-DD'));
        } else {
          // Default to today
          const today = dayjs().format('YYYY-MM-DD');
          params.append('start_date', today);
          params.append('end_date', today);
        }
        
        if (userFilter) params.append('user_id', userFilter.toString());
        if (statusFilter) params.append('status', statusFilter);
        
        const queryString = params.toString();
        const url = `api/v1/attendance/records?${queryString}`;
        
        const response = await apiClient.get<ApiResponse>(url);
        
        if (response.data.data && response.data.data.length > 0) {
          setAttendanceRecords(response.data.data);
          setFilteredRecords(response.data.data);
        } else {
          setAttendanceRecords([]);
          setFilteredRecords([]);
        }
      } catch (error) {
        console.error('Error fetching Attendance Records:', error);
        setAttendanceRecords([]);
        setFilteredRecords([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAttendanceRecords();
  }, [userFilter, statusFilter, dateRange]);

  useEffect(() => {
    // Update options when data changes
    setUserOptions(getUserOptions());
  }, [attendanceRecords]);

  useEffect(() => {
    // Filter by search term
    let filtered = attendanceRecords.filter(item =>
      (item.user?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.user?.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.user?.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.status || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    setFilteredRecords(filtered);
  }, [searchTerm, attendanceRecords]);

  const formatTime = (time: string | null) => {
    if (!time) return '-';
    return dayjs(time).format('HH:mm');
  };

  const formatDate = (date: string) => {
    return dayjs(date).format('DD MMM YYYY');
  };

  const getStatusTag = (status: string) => {
    let color = 'default';
    switch (status) {
      case 'Present':
        color = 'green';
        break;
      case 'Absent':
        color = 'red';
        break;
      case 'Late':
        color = 'orange';
        break;
      case 'Half Day':
        color = 'blue';
        break;
      case 'On Leave':
        color = 'purple';
        break;
    }
    return <Tag color={color}>{status}</Tag>;
  };

  const getLateMinutesTag = (minutes: number) => {
    if (minutes === 0) return <Tag color="green">On Time</Tag>;
    return <Tag color="red">{minutes} min late</Tag>;
  };

  const getEarlyLeaveTag = (minutes: number) => {
    if (minutes === 0) return <Tag color="green">Full Time</Tag>;
    return <Tag color="orange">{minutes} min early</Tag>;
  };

  const columns = [
    {
      title: 'Employee',
      key: 'employee',
      width: '20%',
      render: (_: any, record: AttendanceRecord) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.user?.full_name || 'Unknown'}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            {record.user?.code || '-'} • {record.user?.username || '-'}
          </div>
        </div>
      ),
    },
    {
      title: 'Work Date',
      dataIndex: 'work_date',
      key: 'work_date',
      width: '12%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatDate(date)}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => getStatusTag(status),
    },
    {
      title: 'Check In',
      dataIndex: 'in_time',
      key: 'in_time',
      width: '10%',
      render: (time: string | null) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatTime(time)}
        </span>
      ),
    },
    {
      title: 'Check Out',
      dataIndex: 'out_time',
      key: 'out_time',
      width: '10%',
      render: (time: string | null) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatTime(time)}
        </span>
      ),
    },
    {
      title: 'Late',
      dataIndex: 'late_minutes',
      key: 'late_minutes',
      width: '12%',
      render: (minutes: number) => getLateMinutesTag(minutes),
    },
    {
      title: 'Early Leave',
      dataIndex: 'early_leave_minutes',
      key: 'early_leave_minutes',
      width: '12%',
      render: (minutes: number) => getEarlyLeaveTag(minutes),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '10%',
      render: (_: any, record: AttendanceRecord) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View Attendance Record:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              router.push(`/dashboard/attendance/edit/${record.id}`);
              console.log('Edit Attendance Record:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setUserFilter(undefined);
    setStatusFilter(undefined);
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
              <h1 className="text-2xl font-semibold text-gray-800">Attendance Records</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                router.push('/dashboard/attendance/add');
                console.log('Add new Attendance Record');
              }}
            >
              Add New Record
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
              <Input
                placeholder="Search employees, status..."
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
                placeholder="Select Employee"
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
                placeholder="Select Status"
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
              
              <RangePicker
                value={dateRange}
                onChange={(dates) => {
                  if (dates && dates[0] && dates[1]) {
                    setDateRange([dates[0], dates[1]]);
                  } else {
                    setDateRange(null);
                  }
                }}
                style={{ 
                  height: '36px',
                  width: '100%'
                }}
                format="DD MMM YYYY"
                placeholder={['Start Date', 'End Date']}
              />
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
                Showing {filteredRecords.length} of {attendanceRecords.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Records</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredRecords.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Present</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredRecords.filter(item => item.status === 'Present').length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Absent</div>
                <div className="text-red-800 text-2xl font-bold">
                  {filteredRecords.filter(item => item.status === 'Absent').length}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">Late</div>
                <div className="text-orange-800 text-2xl font-bold">
                  {filteredRecords.filter(item => item.late_minutes > 0).length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Unique Employees</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {userOptions.length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredRecords}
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