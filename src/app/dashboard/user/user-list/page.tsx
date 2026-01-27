'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Modal, message, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface UserBranch {
  id: number;
  branch_id: number;
  branch_name: string;
  branch_code: string;
  territory: string;
  crm_sales_code?: string;
  crm_branch_code?: string;
}

interface User {
  id: number;
  username: string;
  email: string;
  name: string;
  first_name: string;
  full_name: string;
  role: string;
  user_type: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
  sales_code?: string;
  branch_name?: string;
  user_branches?: UserBranch[];
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

export default function CustomerListPage() {
  const router = useRouter();
  
  // State untuk data dan pagination
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
  });

  // State untuk filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  // State untuk unique roles (untuk dropdown filter)
  const [uniqueRoles, setUniqueRoles] = useState<string[]>([]);

  // Debounce search term
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500); // Delay 500ms sebelum search

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch users dari backend
  const fetchUsers = async (
    page: number = 1, 
    limit: number = 10,
    search: string = '',
    role: string = '',
    status: string = ''
  ) => {
    try {
      setLoading(true);
      
      // Build query params
      const params: any = {};
      
      // Jika ada search, disable pagination (ambil semua data)
      if (search) {
        params.search = search;
        params.limit = 0; // 0 berarti ambil semua data
      } else {
        // Jika tidak ada search, gunakan pagination normal
        params.page = page;
        params.limit = limit;
      }

      console.log('Fetching users with params:', params);

      const response = await apiClient.get('/api/v1/users', { params });

      if (response.data.status === 'success') {
        setUsers(response.data.data || []);
        
        // Update pagination info
        if (response.data.pagination) {
          setPagination({
            page: response.data.pagination.page || 1,
            limit: response.data.pagination.limit || limit,
            total: response.data.pagination.total || 0,
            total_pages: response.data.pagination.total_pages || 0,
          });
        }

        // Extract unique roles untuk filter dropdown
        if (response.data.data && response.data.data.length > 0) {
          const roles = Array.from(new Set(response.data.data.map((user: User) => user.role || 'user')));
          setUniqueRoles(roles as string[]);
        }
      }
    } catch (error: any) {
      console.error('Error fetching users:', error);
      message.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchUsers(1, 10);
  }, []);

  // Fetch ketika filter berubah
  useEffect(() => {
    // Reset ke page 1 ketika filter berubah
    fetchUsers(1, pagination.limit, debouncedSearchTerm, roleFilter, statusFilter);
  }, [debouncedSearchTerm, roleFilter, statusFilter]);

  // Handle table change (pagination, sorting, dll)
  const handleTableChange = (paginationConfig: any) => {
    const newPage = paginationConfig.current;
    const newLimit = paginationConfig.pageSize;
    
    fetchUsers(newPage, newLimit, debouncedSearchTerm, roleFilter, statusFilter);
  };

  const handleEditUser = (userId: number) => {
    console.log('Edit user clicked, navigating to:', `/dashboard/user-list/edit-user/${userId}`);
    router.push(`/dashboard/user/user-list/edit-user/${userId}`);
  };

  const handleDeleteUser = (user: User) => {
    console.log('Delete button clicked for user:', user);
    setUserToDelete(user);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    
    console.log('Delete confirmed for user ID:', userToDelete.id);
    try {
      const response = await apiClient.delete(`/api/v1/users/${userToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('User deleted successfully');
        // Refresh current page
        fetchUsers(pagination.page, pagination.limit, debouncedSearchTerm, roleFilter, statusFilter);
      } else {
        message.error(response.data.message || 'Failed to delete user');
      }
    } catch (error: any) {
      console.error('Error deleting user:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete user');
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

  const columns = [
    {
      title: 'ID',
      dataIndex: 'email',
      key: 'email',
      width: '20%',
      render: (email: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{email}</span>
      ),
    },
    {
      title: 'Full Name',
      dataIndex: 'username',
      key: 'username',
      width: '15%',
      render: (username: string, record: User) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {username || record.full_name || record.name}
        </span>
      ),
    },
    {
      title: 'Salesman Code',
      dataIndex: 'sales_code',
      key: 'sales_code',
      width: '12%',
    },
    {
      title: 'Branches',
      dataIndex: 'user_branches',
      key: 'user_branches',
      width: '20%',
      render: (user_branches: UserBranch[]) => {
        if (!user_branches || user_branches.length === 0) {
          return <span style={{ color: '#9CA3AF', fontSize: '14px' }}>-</span>;
        }
        
        // Jika hanya 1 branch
        if (user_branches.length === 1) {
          return (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {user_branches.map((branch, index) => (
              <Tag 
                key={branch.id || index}
                style={{ 
                  fontSize: '12px',
                  marginBottom: '4px'
                }}
              >
                {user_branches[0].branch_name}
              </Tag>
            ))}
          </div>
            
          );
        }
        
        // Jika lebih dari 1 branch, tampilkan dengan Tag
        return (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
            {user_branches.map((branch, index) => (
              <Tag 
                key={branch.id || index}
                style={{ 
                  fontSize: '12px',
                  marginBottom: '4px'
                }}
              >
                {branch.branch_name}
              </Tag>
            ))}
          </div>
        );
      },
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      width: '10%',
      render: (role: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {role || 'user'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '13%',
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
              onClick={() => router.push('/dashboard/user/user-list/add-user')}
            >
              Add User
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
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={users}
              loading={loading}
              rowKey="id"
              size="middle"
              onChange={handleTableChange}
              pagination={{
                current: pagination.page,
                pageSize: pagination.limit,
                total: pagination.total,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50'],
                className: "custom-pagination",
                // Disable pagination ketika searching
                disabled: debouncedSearchTerm !== '',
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

      {/* Custom Delete Modal */}
      <Modal
        title="Delete User"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
      >
        <p>
          Are you sure you want to delete "{userToDelete?.full_name || userToDelete?.username}"? 
          <br />
          <strong>This action cannot be undone.</strong>
        </p>
      </Modal>
    </div>
  );
}