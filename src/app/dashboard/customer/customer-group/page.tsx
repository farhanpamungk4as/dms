'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Space, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

interface CustomerGroup {
  id: number;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: CustomerGroup[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export default function CustomerGroupsPage() {
  const router = useRouter()
  const [customerGroups, setCustomerGroups] = useState<CustomerGroup[]>([]);
  const [filteredGroups, setFilteredGroups] = useState<CustomerGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });

  const handleEditGroup = (groupId: number) => {
    console.log('Edit group clicked, navigating to:', `/dashboard/customer-groups/edit/${groupId}`);
    router.push(`/dashboard/customer/customer-group/edit-customer-group/${groupId}`);
  };

  const handleDeleteGroup = async (group: CustomerGroup) => {
    console.log('Delete button clicked for group:', group);
    try {
      await apiClient.delete(`/api/v1/customer-groups/${group.id}`);
      message.success('Customer group deleted successfully');
      fetchCustomerGroups(); // Refresh the data
    } catch (error) {
      console.error('Error deleting customer group:', error);
      message.error('Failed to delete customer group');
    }
  };

  const fetchCustomerGroups = async (page = 1, limit = 10) => {
    try {
      setLoading(true);
      const response = await apiClient.get<ApiResponse>(`/api/v1/customer-groups?page=${page}&limit=${limit}`);
      
      if (response.data.code === 200) {
        setCustomerGroups(response.data.data);
        setFilteredGroups(response.data.data);
        setPagination({
          current: response.data.page,
          pageSize: response.data.limit,
          total: response.data.total,
        });
      }
    } catch (error) {
      console.error('Error fetching customer groups:', error);
      message.error('Failed to fetch customer groups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomerGroups();
  }, []);

  useEffect(() => {
    const filtered = customerGroups.filter(group =>
      (group.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (group.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    setFilteredGroups(filtered);
  }, [searchTerm, customerGroups]);

  const handleTableChange = (paginationInfo: any) => {
    fetchCustomerGroups(paginationInfo.current, paginationInfo.pageSize);
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '10%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '12px', fontWeight: '500' }}>{id}</span>
      ),
    },
    {
      title: 'Group Name',
      dataIndex: 'name',
      key: 'name',
      width: '25%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{name}</span>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      width: '35%',
      render: (description: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{description}</span>
      ),
    },
    {
      title: 'Created Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '15%',
      render: (created_at: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(created_at).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Updated Date',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: '15%',
      render: (updated_at: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(updated_at).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: CustomerGroup) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for group:', record.id);
              handleEditGroup(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Group"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for group:', record.id);
              handleDeleteGroup(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Group"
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
              onClick={() => router.push('/dashboard/customer/customer-group/add-customer-group')}
            >
              Add Customer Group
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search Filter */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search by group name or description"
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
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredGroups}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1000 }}
              pagination={{
                ...pagination,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50'],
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
              onChange={handleTableChange}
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