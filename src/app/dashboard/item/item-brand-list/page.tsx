'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

interface ItemBrand {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  code?: number;
  data: ItemBrand[];
  message: string;
  status: string;
}

export default function ItemBrandListPage() {
  const router = useRouter();
  const [brands, setBrands] = useState<ItemBrand[]>([]);
  const [filteredBrands, setFilteredBrands] = useState<ItemBrand[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [brandToDelete, setBrandToDelete] = useState<ItemBrand | null>(null);

  useEffect(() => {
    fetchBrands();
  }, []);

  const fetchBrands = async () => {
    try {
      const response = await apiClient.get<ApiResponse>('/api/v1/item-brands');
      if (response.data.status === 'success') {
        setBrands(response.data.data);
        setFilteredBrands(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching item brands:', error);
      message.error('Failed to fetch item brands');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = brands.filter(brand =>
      (brand.id.toString()).includes(searchTerm) ||
      (brand.name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredBrands(filtered);
  }, [searchTerm, brands]);

  const handleEditBrand = (brandId: number) => {
    console.log('Edit brand clicked, navigating to:', `/dashboard/item-brands/edit/${brandId}`);
    router.push(`/dashboard/item/item-brand-list/edit-item/${brandId}`);
  };

  const handleDeleteBrand = (brand: ItemBrand) => {
    console.log('Delete button clicked for brand:', brand);
    setBrandToDelete(brand);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!brandToDelete) return;
    
    console.log('Delete confirmed for brand ID:', brandToDelete.id);
    try {
      const response = await apiClient.delete(`/api/v1/item-brands/${brandToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('Brand deleted successfully');
        fetchBrands();
      } else {
        message.error(response.data.message || 'Failed to delete brand');
      }
    } catch (error: any) {
      console.error('Error deleting brand:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete brand');
      }
    } finally {
      setDeleteModalVisible(false);
      setBrandToDelete(null);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setBrandToDelete(null);
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '20%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{id}</span>
      ),
    },
    {
      title: 'Name',
      dataIndex: 'name',
      key: 'name',
      width: '60%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '20%',
      render: (_: any, record: ItemBrand) => (
        <div className="flex gap-2">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for brand:', record.id);
              handleEditBrand(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Brand"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for brand:', record.id);
              handleDeleteBrand(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Brand"
          />
        </div>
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
              onClick={() => router.push('/dashboard/item/item-brand-list/add-brand-item')}
            >
              Add Brand
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search */}
            <div className="mb-6">
              <Input
                placeholder="Search by ID or Name"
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
              dataSource={filteredBrands}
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
        title="Delete Brand"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
      >
        <p>
          Are you sure you want to delete "{brandToDelete?.name}"? 
          <br />
          <strong>This action cannot be undone.</strong>
        </p>
      </Modal>
    </div>
  );
}