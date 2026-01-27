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
  territory: string;
  adress: string;
  name: string;
  disable: boolean;
}

interface ApiResponse {
  code: number;
  data: User[];
  message: string;
  status: string;
}

export default function SubCustomerListPage() {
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
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await apiClient.get<ApiResponse>('/api/v1/sub-customers')
      if (response.data.data.length > 0 ) {
        setUsers(response.data.data);
        setFilteredUsers(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching sub-customers:', error);
      message.error('Failed to fetch sub-customers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = users.filter(user =>
      (user.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply status filter
    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Active') {
        filtered = filtered.filter(user => user.disable === false);
      } else if (statusFilter === 'Inactive') {
        filtered = filtered.filter(user => user.disable === true);
      }
    }

    setFilteredUsers(filtered);
  }, [searchTerm, users, roleFilter, statusFilter]);

  const handleEditUser = (userId: number) => {
    console.log('Edit user clicked, navigating to:', `/dashboard/subcustomer/subcustomer-list/edit-subcustomer/${userId}`);
    router.push(`/dashboard/subcustomer/subcustomer-list/edit-subcustomer/${userId}`);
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
      const response = await apiClient.delete(`/api/v1/sub-customers/${userToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('Sub-customer deleted successfully');
        fetchUsers();
      } else {
        message.error(response.data.message || 'Failed to delete sub-customer');
      }
    } catch (error: any) {
      console.error('Error deleting sub-customer:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete sub-customer');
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
      dataIndex: 'id',
      key: 'id',
      width: '15%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{id}</span>
      ),
    },
    {
      title: 'Sub-Customer Name',
      dataIndex: 'name',
      key: 'name',
      width: '25%',
      render: (name: string, record: User) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name || record.id}
        </span>
      ),
    },
    {
      title: 'Territory',
      dataIndex: 'territory',
      key: 'territory',
      width: '20%',
      render: (territory: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {territory || '-'}
        </span>
      ),
    },
    {
      title: 'Address',
      dataIndex: 'address',
      key: 'adress',
      width: '20%',
      render: (address: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {address || '-'}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'disable',
      key: 'disable',
      width: '10%',
      render: (disable: boolean) => (
        <span style={{ 
          color: !disable ? '#059669' : '#DC2626', 
          fontSize: '14px',
          fontWeight: '500'
        }}>
          {!disable ? 'Active' : 'Inactive'}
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
            title="Edit Sub-Customer"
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
            title="Delete Sub-Customer"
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
              onClick={() => router.push('/dashboard/subcustomer/subcustomer-list/add-subcustomer')}
            >
              Add New Sub-Customer
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search Sub-Customer"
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
                value={statusFilter || 'Status'}
                onChange={setStatusFilter}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Status">All Status</Option>
                <Option value="Active">Active</Option>
                <Option value="Inactive">Inactive</Option>
              </Select>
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

      {/* Custom Delete Modal */}
      <Modal
        title="Delete Sub-Customer"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
      >
        <p>
          Are you sure you want to delete "{userToDelete?.name || userToDelete?.id}"? 
          <br />
          <strong>This action cannot be undone.</strong>
        </p>
      </Modal>
    </div>
  );
}