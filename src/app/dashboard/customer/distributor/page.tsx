'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Space } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

interface Distributor {
  id: number;
  code: string;
  name: string;
  address: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: {
    data: Distributor[];
    limit: number;
    offset: number;
    total: number;
  };
}

export default function DistributorListPage() {
  const router = useRouter()
  const [distributors, setDistributors] = useState<Distributor[]>([]);
  const [filteredDistributors, setFilteredDistributors] = useState<Distributor[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [distributorToDelete, setDistributorToDelete] = useState<Distributor | null>(null);

  const handleEditDistributor = (distributorId: number) => {
    console.log('Edit distributor clicked, navigating to:', `/dashboard/distributor/edit-distributor/${distributorId}`);
    router.push(`/dashboard/customer/distributor/edit-distributor/${distributorId}`);
  };

  const handleDeleteDistributor = (distributor: Distributor) => {
    console.log('Delete button clicked for distributor:', distributor);
    setDistributorToDelete(distributor);
    setDeleteModalVisible(true);
  };

  useEffect(() => {
    const fetchDistributors = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/distributors')
        if (response.data.data.data.length > 0) {
          setDistributors(response.data.data.data);
          setFilteredDistributors(response.data.data.data);
        }
      } catch (error) {
        console.error('Error fetching distributors:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDistributors();
  }, []);

  useEffect(() => {
    let filtered = distributors.filter(distributor =>
      (distributor.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (distributor.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (distributor.address || '').toLowerCase().includes(searchTerm.toLowerCase()) 
    );

    setFilteredDistributors(filtered);
  }, [searchTerm, distributors]);

  const columns = [
    {
      title: 'Code',
      dataIndex: 'code',
      key: 'code',
      width: '15%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{code}</span>
      ),
    },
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
      title: 'Address',
      dataIndex: 'address',
      key: 'address',
      width: '30%',
      render: (address: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {address}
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
      title: 'Action',
      key: 'action',
      width: '15%',
      render: (_: any, record: Distributor) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for distributor:', record.id);
              handleEditDistributor(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Distributor"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for distributor:', record.id);
              handleDeleteDistributor(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Distributor"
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
              onClick={() => router.push('/dashboard/customer/distributor/add-distributor')}
            >
              Add Distributor
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search Filter */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search Distributor (Name, Code, Address)"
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
              dataSource={filteredDistributors}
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