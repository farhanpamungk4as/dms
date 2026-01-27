'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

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
}

interface ApiResponse {
  code: number;
  data: User[];
  message: string;
  status: string;
}

export default function RoleListPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const response = await apiClient.get<ApiResponse>('/api/v1/roles')
      if (response.data.status === 'success') {
        setUsers(response.data.data);
        setFilteredUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching roles:', error);
      message.error('Failed to fetch roles');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = users.filter(user =>
      (user.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply role filter
    if (roleFilter && roleFilter !== 'Role') {
      filtered = filtered.filter(user => 
        (user.role || 'user').toLowerCase() === roleFilter.toLowerCase()
      );
    }

    // Apply status filter
    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Active') {
        filtered = filtered.filter(user => user.enabled === true);
      } else if (statusFilter === 'Inactive') {
        filtered = filtered.filter(user => user.enabled === false);
      }
    }

    setFilteredUsers(filtered);
  }, [searchTerm, users, roleFilter, statusFilter]);

  const handleEditRole = (roleId: number) => {
    console.log('Edit role clicked, navigating to:', `/dashboard/user/role-and-privilege/edit-role/${roleId}`);
    router.push(`/dashboard/user/role-and-privilege/edit-role/${roleId}`);
  };

  const handleDeleteRole = (user: User) => {
    console.log('Delete button clicked for role:', user);
    setUserToDelete(user);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!userToDelete) return;
    
    console.log('Delete confirmed for role ID:', userToDelete.id);
    try {
      const response = await apiClient.delete(`/api/v1/roles/${userToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('Role deleted successfully');
        fetchRoles(); // Refresh the list
      } else {
        message.error(response.data.message || 'Failed to delete role');
      }
    } catch (error: any) {
      console.error('Error deleting role:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete role');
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

  // Get unique roles for filter options
  const uniqueRoles = Array.from(new Set(users.map(user => user.role || 'user')));

  const columns = [
    {
      title: 'Role',
      dataIndex: 'name',
      key: 'name',
      width: '25%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name}
        </span>
      ),
    },
    {
      title: 'Privilege',
      dataIndex: 'username',
      key: 'username',
      width: '20%',
      render: (username: string, record: User) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {username || record.full_name || record.name}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'enabled',
      key: 'enabled',
      width: '15%',
      render: (enabled: boolean) => (
        <span style={{ 
          color: enabled ? '#059669' : '#DC2626', 
          fontSize: '14px',
          fontWeight: '500'
        }}>
          {enabled ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '15%',
      render: (_: any, record: User) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for role:', record.id);
              handleEditRole(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Role"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for role:', record.id);
              handleDeleteRole(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Role"
          />
        </Space>
      ),
    },
  ];

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      {/* Container utama dengan margin left untuk sidebar */}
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
              onClick={()=> router.push('/dashboard/user/role-and-privilege/add-role')}
            >
              Add Role
            </Button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search roles..."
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

      {/* Delete Confirmation Modal */}
      <Modal
        title="Delete Role"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
      >
        <p>
          Are you sure you want to delete the role "<strong>{userToDelete?.name || userToDelete?.username}</strong>"? 
        </p>
        <p className="mt-2 text-red-600">
          <strong>Warning:</strong> This action cannot be undone and may affect users assigned to this role.
        </p>
      </Modal>
    </div>
  );
}