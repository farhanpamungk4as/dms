'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, DatePicker, message, Modal } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';
import Router from 'next/navigation';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface salesman {
  salesman_name : string;
  salesman_code : string;
  salesman_id : number;
}

interface salesmans {
  id : number;
  full_name: string;
  sales_code: string;
}

interface User {
  id: number;
  pjp_name: string;
  salesman_name: string;
  posting_date: string;
  salesman_id: number;
  pjp_type: string;
  branch: string;
  salesman: {
    salesman_name : string,
    salesman_code : string,
    salesman_id : number,
    salesman_full_name: string
  }
}

interface ApiResponse {
  code: number;
  data: User[];
  message: string;
  status: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

interface ApiResponses {
  code: number;
  data: salesmans[];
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
  const [salesmans, setSalesmans] = useState<salesmans[]>([])
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);

  // Get unique salesmen for filter options
  const uniqueSalesmen = users.reduce((acc: string[], user) => {
    if (user.salesman.salesman_name && !acc.includes(user.salesman.salesman_name)) {
      acc.push(user.salesman.salesman_name);
    }
    return acc;
  }, []).sort();
  console.log(`iniiii userrrr ${users.map(user => user.salesman.salesman_name)} dfdfgfg`)


  console.log(`iniiii sales ${uniqueSalesmen} dfdfgfg`)

  // Fetch users function - moved outside useEffect so it can be reused
  const fetchUsers = async () => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      params.append('limit', pageSize.toString());
      
      // Add search parameter for PJP name
      if (searchTerm) {
        params.append('search', searchTerm);
      }
      
      // Add date range parameters
      if (dateRange && dateRange[0] && dateRange[1]) {
        params.append('from_date', dateRange[0].format('YYYY-MM-DD'));
        params.append('to_date', dateRange[1].format('YYYY-MM-DD'));
      }
      
      const response = await apiClient.get<ApiResponse>(`/api/v1/permanent-journey-plans?${params.toString()}`);
      
      if (response.data.data != null) {
        setUsers(response.data.data);
        setFilteredUsers(response.data.data);
        setTotal(response.data.pagination?.total || 0);
      } else {
        setUsers([]);
        setFilteredUsers([]);
        setTotal(0);
      }
    } catch (error) {
      console.error('Error fetching PJP data:', error);
      message.error('Failed to fetch PJP data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [currentPage, pageSize, searchTerm, dateRange]);

  const handleEditUser = (userId: number) => {
    console.log('Edit user clicked, navigating to:', `/dashboard/pjp/pjp-list/edit-pjp/${userId}`);
    router.push(`/dashboard/pjp/pjp-list/edit-pjp/${userId}`);
  };

  const handleDeleteUser = (user: User) => {
    console.log('Delete button clicked for PJP:', user);
    setUserToDelete(user);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    
    console.log('Delete confirmed for PJP ID:', userToDelete.id);
    
    try {
      // Fixed: Use correct endpoint for PJP deletion
      const response = await apiClient.delete(`/api/v1/permanent-journey-plans/${userToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('PJP deleted successfully');
        // Refresh the list after successful deletion
        await fetchUsers();
      } else {
        message.error(response.data.message || 'Failed to delete PJP');
      }
    } catch (error: any) {
      console.error('Error deleting PJP:', error);
      if (error.response?.status === 404) {
        message.error('PJP not found');
      } else if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete PJP. Please try again.');
      }
    } finally {
      setDeleteModalVisible(false);
      setUserToDelete(null);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setUserToDelete(null);
  };

  useEffect(() => {
    // Filter only by salesman name (client-side filter)
    let filtered = users;

    if (salesmanFilter && salesmanFilter !== 'Salesman') {
      filtered = filtered.filter(user => 
        user.salesman.salesman_full_name === salesmanFilter
      );
    }

    setFilteredUsers(filtered);
  }, [users, salesmanFilter]);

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
      title: 'Salesman ID',
      dataIndex: ['salesman', 'sales_code'],
      key: 'salesman_id',
      width: '15%',
      render: (sales_code: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {sales_code}
        </span>
      ),
    },
    {
      title: 'Salesman Name',
      dataIndex: ['salesman', 'salesman_full_name'],
      key: 'salesman_id',
      width: '20%',
      render: (salesman_full_name: string, record: User) => {
        return (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {salesman_full_name}
        </span>
        )
      }


    },
    {
      title: 'Branch',
      dataIndex: 'branch_name',
      key: 'branch_name',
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
            title="Edit PJP"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for PJP:', record.id);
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
            title="Delete PJP"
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
              onClick={() => router.push('/dashboard')}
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
                placeholder="Search"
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
                current: currentPage,
                pageSize: pageSize,
                total: total,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50'],
                onChange: (page, newPageSize) => {
                  setCurrentPage(page);
                  if (newPageSize !== pageSize) {
                    setPageSize(newPageSize);
                    setCurrentPage(1); // Reset to first page when page size changes
                  }
                },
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

      {/* Delete Confirmation Modal */}
      <Modal
        title="Delete PJP"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
      >
        <p>
          Are you sure you want to delete PJP "<strong>{userToDelete?.pjp_name}</strong>"? 
        </p>
        <p className="mt-2 text-red-600">
          <strong>Warning:</strong> This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}