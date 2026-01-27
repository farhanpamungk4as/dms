'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, DatePicker } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface User {
  id: number;
  pjp_name: string;
  salesman_name: string;
  posting_date: string;
  salesman_id: number;
  pjp_type: string;
  branch: string;
}

interface ApiResponse {
  code: number;
  data: User[];
  message: string;
  status: string;
}

export default function CustomerListPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [salesmanFilter, setSalesmanFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // Get unique salesmen for filter options
  const uniqueSalesmen = users.reduce((acc: string[], user) => {
    if (user.salesman_name && !acc.includes(user.salesman_name)) {
      acc.push(user.salesman_name);
    }
    return acc;
  }, []).sort();

  const handleEditUser = (userId: number) => {
    console.log('Edit user clicked, navigating to:', `/dashboard/pjp/pjp-list/edit-pjp/${userId}`);
    router.push(`/dashboard/pjp/pjp-list/edit-pjp/${userId}`);
  };

  const handleDeleteUser = (user: User) => {
    console.log('Delete button clicked for user:', user);
    setUserToDelete(user);
    setDeleteModalVisible(true);
  };

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/permanent-journey-plans')
        if (response.data.data.length > 0) {
          setUsers(response.data.data);
          setFilteredUsers(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  useEffect(() => {
    let filtered = users.filter(user =>
      (user.pjp_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.pjp_type || '').toLowerCase().includes(searchTerm.toLowerCase()) 
    );

    // Apply salesman filter
    if (salesmanFilter && salesmanFilter !== 'Salesman') {
      filtered = filtered.filter(user => 
        user.salesman_name === salesmanFilter
      );
    }

    // Apply date range filter
    if (dateRange && dateRange[0] && dateRange[1]) {
      filtered = filtered.filter(user => {
        const userDate = dayjs(user.posting_date);
        return userDate.isAfter(dateRange[0]?.subtract(1, 'day')) && 
               userDate.isBefore(dateRange[1]?.add(1, 'day'));
      });
    }

    setFilteredUsers(filtered);
  }, [searchTerm, users, salesmanFilter, dateRange]);

  const columns = [
    {
      title: 'PJP',
      dataIndex: 'pjp_name',
      key: 'pjp_name',
      width: '25%',
      render: (pjp_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{pjp_name}</span>
      ),
    },
    {
      title: 'Salesman ID',
      dataIndex: 'salesman_id',
      key: 'salesman_id',
      width: '15%',
      render: (salesman_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {salesman_id}
        </span>
      ),
    },
    {
      title: 'Salesman Name',
      dataIndex: 'salesman_name',
      key: 'salesman_name',
      width: '20%',
      render: (salesman_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {salesman_name}
        </span>
      ),
    },
    {
      title: 'PJP Type',
      dataIndex:'pjp_type',
      key: 'pjp_type',
      width: '15%',
      render: (pjp_type: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {pjp_type || 'System User'}
        </span>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'posting_date',
      key: 'posting_date',
      width: '15%',
      render: (posting_date: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {posting_date ? dayjs(posting_date).format('DD/MM/YYYY') : '-'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: User) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for user:', record.id);
              handleEditUser(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit User"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for user:', record.id);
              handleDeleteUser(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete User"
          />
        </Space>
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
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
            >
              Back
            </Button>
            
            <Button 
              type="primary"
              style={{ 
                backgroundColor: '#F97316', 
                borderColor: '#F97316',
                fontSize: '14px',
                fontWeight: '500',
                height: '36px',
                borderRadius: '6px'
              }}
              className="hover:bg-orange-600"
              onClick={() => router.push('/dashboard/pjp/pjp-list/add-pjp')}
            >
              Add PJP
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search PJP"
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
                value={salesmanFilter || 'Salesman'}
                onChange={setSalesmanFilter}
                style={{ 
                  width: 180, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Salesman"
              >
                <Option value="Salesman">All Salesman</Option>
                {uniqueSalesmen.map(salesman => (
                  <Option key={salesman} value={salesman}>{salesman}</Option>
                ))}
              </Select>
              
              <RangePicker
                value={dateRange}
                onChange={setDateRange}
                style={{ 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder={['Start Date', 'End Date']}
                format="DD/MM/YYYY"
                allowClear
              />
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredUsers}
              loading={loading}
              rowKey="id"
              size="middle"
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