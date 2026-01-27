'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Modal, message } from 'antd';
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

interface ApiResponse {
  code: number;
  data: PriceList[];
  message: string;
  status: string;
}

export default function PriceListPage() {
  const router = useRouter()
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [filteredPriceLists, setFilteredPriceLists] = useState<PriceList[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [priceListToDelete, setPriceListToDelete] = useState<PriceList | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleEditPriceList = (priceListId: number) => {
    console.log('Edit price list clicked, navigating to:', `/dashboard/price-list/price-list/edit-price-list/${priceListId}`);
    router.push(`/dashboard/price-list/price-list/edit-price-list/${priceListId}`);
  };

  const handleDeletePriceList = (priceList: PriceList) => {
    console.log('Delete button clicked for price list:', priceList);
    setPriceListToDelete(priceList);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!priceListToDelete) return;
    
    console.log('Delete confirmed for price list ID:', priceListToDelete.id);
    setDeleteLoading(true);
    
    try {
      const response = await apiClient.delete(`/api/v1/price-lists/${priceListToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success(`Price list "${priceListToDelete.name}" deleted successfully`);
        
        // Refresh the price lists
        fetchPriceLists();
        
        // Close modal
        setDeleteModalVisible(false);
        setPriceListToDelete(null);
      } else {
        message.error(response.data.message || 'Failed to delete price list');
      }
    } catch (error: any) {
      console.error('Error deleting price list:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else if (error.response?.data?.error) {
        message.error(`Delete failed: ${error.response.data.error}`);
      } else {
        message.error('Failed to delete price list');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setPriceListToDelete(null);
  };

  const fetchPriceLists = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get<ApiResponse>('/api/v1/price-lists')
      console.log('Fetch price lists response:', response.data);
      
      if (response.data.data && response.data.data.length > 0) {
        setPriceLists(response.data.data);
        setFilteredPriceLists(response.data.data);
      } else {
        setPriceLists([]);
        setFilteredPriceLists([]);
      }
    } catch (error) {
      console.error('Error fetching price lists:', error);
      message.error('Failed to fetch price lists');
      setPriceLists([]);
      setFilteredPriceLists([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPriceLists();
  }, []);

  useEffect(() => {
    let filtered = priceLists.filter(priceList =>
      (priceList.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (priceList.description || '').toLowerCase().includes(searchTerm.toLowerCase()) 
    );

    // Apply status filter
    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Active') {
        filtered = filtered.filter(priceList => priceList.deleted_at === null);
      } else if (statusFilter === 'Inactive') {
        filtered = filtered.filter(priceList => priceList.deleted_at !== null);
      }
    }

    setFilteredPriceLists(filtered);
  }, [searchTerm, priceLists, statusFilter]);

  const columns = [
    {
      title: 'Name',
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
      width: '30%',
      render: (description: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {description || '-'}
        </span>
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
      title: 'Status',
      key: 'status',
      width: '10%',
      render: (_: any, record: PriceList) => (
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
      width: '15%',
      render: (_: any, record: PriceList) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for price list:', record.id);
              handleEditPriceList(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Price List"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for price list:', record.id);
              handleDeletePriceList(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Price List"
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
              onClick={() => router.push('/dashboard/price-list/price-list/add-price-list')}
            >
              Add Price List
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search Price List"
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
              dataSource={filteredPriceLists}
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
        title={
          <div className="flex items-center">
            <DeleteOutlined style={{ color: '#ff4d4f', marginRight: '8px' }} />
            <span>Delete Price List</span>
          </div>
        }
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        confirmLoading={deleteLoading}
        centered
        width={480}
      >
        <div className="py-4">
          <p className="text-gray-700 mb-4">
            Are you sure you want to delete this price list?
          </p>
          {priceListToDelete && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Name:</span>
                  <span className="text-gray-900 font-semibold">{priceListToDelete.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Description:</span>
                  <span className="text-gray-900">{priceListToDelete.description || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Created:</span>
                  <span className="text-gray-900">
                    {new Date(priceListToDelete.created_at).toLocaleDateString('id-ID')}
                  </span>
                </div>
              </div>
            </div>
          )}
          <p className="text-red-600 font-medium mt-4">
            ⚠️ This action cannot be undone.
          </p>
        </div>
      </Modal>
    </div>
  );
}