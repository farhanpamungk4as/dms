'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface PriceList {
  id: number;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface CustomerCategory {
  id: number;
  segment: string;
  channel: string;
  sub_channel: string;
  price_list_id: number;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  price_list: PriceList;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: CustomerCategory[];
}

export default function CustomerCategoriesPage() {
  const router = useRouter()
  const [customerCategories, setCustomerCategories] = useState<CustomerCategory[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<CustomerCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState<CustomerCategory | null>(null);

  const handleEditCategory = (categoryId: number) => {
    console.log('Edit customer category clicked, navigating to:', `/dashboard/customer-categories/edit/${categoryId}`);
    router.push(`/dashboard/customer/customer-category-list/edit-customer-category/${categoryId}`);
  };

  const handleDeleteCategory = (category: CustomerCategory) => {
    console.log('Delete button clicked for customer category:', category);
    setCategoryToDelete(category);
    setDeleteModalVisible(true);
  };

  useEffect(() => {
    const fetchCustomerCategories = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/customer-categories')
        if (response.data.data.length > 0) {
          setCustomerCategories(response.data.data);
          setFilteredCategories(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching customer categories:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerCategories();
  }, []);

  useEffect(() => {
    let filtered = customerCategories.filter(category =>
      (category.segment || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (category.channel || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (category.sub_channel || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (category.price_list?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply status filter
    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Active') {
        filtered = filtered.filter(category => category.deleted_at === null);
      } else if (statusFilter === 'Inactive') {
        filtered = filtered.filter(category => category.deleted_at !== null);
      }
    }

    setFilteredCategories(filtered);
  }, [searchTerm, customerCategories, statusFilter]);

  const columns = [
    {
      title: 'Segment',
      dataIndex: 'segment',
      key: 'segment',
      width: '20%',
      render: (segment: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{segment}</span>
      ),
    },
    {
      title: 'Channel',
      dataIndex: 'channel',
      key: 'channel',
      width: '20%',
      render: (channel: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {channel}
        </span>
      ),
    },
    {
      title: 'Sub Channel',
      dataIndex: 'sub_channel',
      key: 'sub_channel',
      width: '15%',
      render: (sub_channel: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {sub_channel || '-'}
        </span>
      ),
    },
    {
      title: 'Price List',
      key: 'price_list',
      width: '20%',
      render: (_: any, record: CustomerCategory) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {record.price_list?.name || '-'}
        </span>
      ),
    },
    {
      title: 'Created Date',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '12%',
      render: (created_at: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(created_at).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      width: '8%',
      render: (_: any, record: CustomerCategory) => (
        <span 
          style={{ 
            color: record.deleted_at === null ? '#16a34a' : '#dc2626', 
            fontSize: '14px',
            fontWeight: '500'
          }}
        >
          {record.deleted_at === null ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: CustomerCategory) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for customer category:', record.id);
              handleEditCategory(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Customer Category"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for customer category:', record.id);
              handleDeleteCategory(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Customer Category"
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
              onClick={() => router.push('/dashboard/customer/customer-category-list/add-customer-category')}
            >
              Add Customer Category
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search Customer Categories"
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
                <Option value="Status">Status</Option>
                <Option value="Active">Active</Option>
                <Option value="Inactive">Inactive</Option>
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredCategories}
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