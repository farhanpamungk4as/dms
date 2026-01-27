'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, DatePicker } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs, { Dayjs } from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface User {
  id: number;
  code: string;
  username: string;
  full_name: string;
}

interface AttendanceLog {
  id: number;
  user_id: number;
  log_time: string;
  log_type: string;
  device: string;
  user: User;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: AttendanceLog[];
  pagination?: {
    limit: number;
    page: number;
    total: number;
    total_pages: number;
  };
}

interface FilterParams {
  start_date?: string;
  end_date?: string;
  user_id?: number;
  log_type?: string;
  device?: string;
}

export default function AttendanceLogsPage() {
  const router = useRouter();
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [filteredAttendanceLogs, setFilteredAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [userFilter, setUserFilter] = useState<number | undefined>();
  const [logTypeFilter, setLogTypeFilter] = useState<string | undefined>();
  const [deviceFilter, setDeviceFilter] = useState<string | undefined>();

  // Options for dropdowns
  const [userOptions, setUserOptions] = useState<User[]>([]);
  const [deviceOptions, setDeviceOptions] = useState<string[]>([]);

  const logTypeOptions = [
    { value: 'IN', label: 'Clock In' },
    { value: 'OUT', label: 'Clock Out' }
  ];

  // Get unique values for filter options from loaded data
  const getUserOptions = () => {
    const users = [...new Map(attendanceLogs.map(item => [item.user.id, item.user])).values()];
    return users;
  };

  const getDeviceOptions = () => {
    const devices = [...new Set(attendanceLogs.map(item => item.device))];
    return devices;
  };

  useEffect(() => {
    const fetchAttendanceLogs = async () => {
      try {
        setLoading(true);
        
        // Build query parameters
        const params = new URLSearchParams();
        
        // Set date range - default to last 30 days if no filter is set
        if (dateRange && dateRange[0] && dateRange[1]) {
          params.append('start_date', dateRange[0].format('YYYY-MM-DD'));
          params.append('end_date', dateRange[1].format('YYYY-MM-DD'));
        } else {
          // Default date range - last 30 days
          const endDate = dayjs().format('YYYY-MM-DD');
          const startDate = dayjs().subtract(30, 'days').format('YYYY-MM-DD');
          params.append('start_date', startDate);
          params.append('end_date', endDate);
        }
        
        if (userFilter) params.append('user_id', userFilter.toString());
        if (logTypeFilter) params.append('log_type', logTypeFilter);
        if (deviceFilter) params.append('device', deviceFilter);
        
        const queryString = params.toString();
        const url = `api/v1/attendance/logs?${queryString}`;
        
        const response = await apiClient.get<ApiResponse>(url);
        
        if (response.data.data && response.data.data.length > 0) {
          setAttendanceLogs(response.data.data);
          setFilteredAttendanceLogs(response.data.data);
        } else {
          setAttendanceLogs([]);
          setFilteredAttendanceLogs([]);
        }
      } catch (error) {
        console.error('Error fetching Attendance Logs:', error);
        setAttendanceLogs([]);
        setFilteredAttendanceLogs([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchAttendanceLogs();
  }, [dateRange, userFilter, logTypeFilter, deviceFilter]);

  useEffect(() => {
    // Update options when data changes
    setUserOptions(getUserOptions());
    setDeviceOptions(getDeviceOptions());
  }, [attendanceLogs]);

  useEffect(() => {
    // Filter by search term
    let filtered = attendanceLogs.filter(item =>
      (item.user?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.user?.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.user?.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.device || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    setFilteredAttendanceLogs(filtered);
  }, [searchTerm, attendanceLogs]);

  const formatDateTime = (dateTime: string) => {
    return dayjs(dateTime).format('DD/MM/YYYY HH:mm:ss');
  };

  const formatTime = (dateTime: string) => {
    return dayjs(dateTime).format('HH:mm');
  };

  const formatDate = (dateTime: string) => {
    return dayjs(dateTime).format('DD/MM/YYYY');
  };

  const getLogTypeTag = (logType: string) => {
    const color = logType === 'IN' ? 'green' : 'red';
    const text = logType === 'IN' ? 'Clock In' : 'Clock Out';
    return <Tag color={color}>{text}</Tag>;
  };

  const getDeviceTag = (device: string) => {
    const color = device === 'Mobile App' ? 'blue' : 'orange';
    return <Tag color={color}>{device}</Tag>;
  };

  const columns = [
    {
      title: 'Date',
      dataIndex: 'log_time',
      key: 'date',
      width: '12%',
      render: (logTime: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatDate(logTime)}
        </span>
      ),
    },
    {
      title: 'Time',
      dataIndex: 'log_time',
      key: 'time',
      width: '10%',
      render: (logTime: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {formatTime(logTime)}
        </span>
      ),
    },
    {
      title: 'Employee',
      key: 'user',
      width: '25%',
      render: (_: any, record: AttendanceLog) => (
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
      title: 'Log Type',
      dataIndex: 'log_type',
      key: 'log_type',
      width: '12%',
      render: (logType: string) => getLogTypeTag(logType),
    },
    {
      title: 'Device',
      dataIndex: 'device',
      key: 'device',
      width: '15%',
      render: (device: string) => getDeviceTag(device),
    },
    {
      title: 'Full DateTime',
      dataIndex: 'log_time',
      key: 'full_datetime',
      width: '16%',
      render: (logTime: string) => (
        <span style={{ color: '#6B7280', fontSize: '12px' }}>
          {formatDateTime(logTime)}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '10%',
      render: (_: any, record: AttendanceLog) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              // Handle view action
              console.log('View Attendance Log:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              // router.push(`/dashboard/attendance/edit/${record.id}`);
              console.log('Edit Attendance Log:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setDateRange(null);
    setUserFilter(undefined);
    setLogTypeFilter(undefined);
    setDeviceFilter(undefined);
    setSearchTerm('');
  };

  const handleDateRangeChange = (dates: any) => {
    setDateRange(dates);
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
              <h1 className="text-2xl font-semibold text-gray-800">Attendance Logs</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                // router.push('/dashboard/attendance/add');
                console.log('Add new Attendance Log');
              }}
            >
              Add New Log
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
              <Input
                placeholder="Search..."
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                }}
              />
              
              <RangePicker
                value={dateRange}
                onChange={handleDateRangeChange}
                format="DD/MM/YYYY"
                placeholder={['Start Date', 'End Date']}
                style={{ height: '36px' }}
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
                placeholder="Log Type"
                value={logTypeFilter}
                onChange={setLogTypeFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {logTypeOptions.map(type => (
                  <Option key={type.value} value={type.value}>
                    {type.label}
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Device"
                value={deviceFilter}
                onChange={setDeviceFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {deviceOptions.map(device => (
                  <Option key={device} value={device}>
                    {device}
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
                Showing {filteredAttendanceLogs.length} of {attendanceLogs.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Logs</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredAttendanceLogs.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Clock In</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredAttendanceLogs.filter(item => item.log_type === 'IN').length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Clock Out</div>
                <div className="text-red-800 text-2xl font-bold">
                  {filteredAttendanceLogs.filter(item => item.log_type === 'OUT').length}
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
              dataSource={filteredAttendanceLogs}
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